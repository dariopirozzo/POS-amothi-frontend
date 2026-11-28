import type { CreateSaleInput, Product } from "@/lib/api";

const PRODUCTS_CACHE_KEY = "amothi.products.cache.v1";
const DB_NAME = "amothi-pos-operations";
const STORE = "sales";

export type QueuedSale = {
  id: string;
  userId: string;
  businessId: string;
  capturedAt: string;
  payload: CreateSaleInput;
  syncAttempts: number;
  lastError: string | null;
  acceptedAt: string | null;
  serverStatus: "pending" | "processing" | "confirmed" | "requires_review" | null;
  readyToSend: boolean;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB no está disponible"));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("userId", "userId");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir IndexedDB"));
    request.onblocked = () => reject(new Error("La base local está bloqueada por otra pestaña"));
  });
}

async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    let value: T;
    tx.oncomplete = () => { db.close(); resolve(value); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("No se pudo guardar la operación")); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("La operación local fue cancelada")); };
    action(tx.objectStore(STORE), result => { value = result; });
  });
}

export function cacheProductsLocally(products: Product[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify({ updatedAt: new Date().toISOString(), items: products }));
}

export function getCachedProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const payload = JSON.parse(window.localStorage.getItem(PRODUCTS_CACHE_KEY) ?? "{}");
    return Array.isArray(payload.items) ? payload.items : [];
  } catch { return []; }
}

export async function getQueuedSales(userId: string): Promise<QueuedSale[]> {
  if (!userId) return [];
  return transaction("readonly", (store, done) => {
    const request = store.index("userId").getAll(userId);
    request.onsuccess = () => done((request.result as QueuedSale[]).sort((a, b) => a.capturedAt.localeCompare(b.capturedAt)));
  });
}

export async function getPendingQueuedSalesCount(userId: string) {
  return (await getQueuedSales(userId)).filter(item => item.serverStatus !== "confirmed" && item.serverStatus !== "requires_review").length;
}

export async function queueOfflineSale(input: { payload: CreateSaleInput; userId: string; businessId: string }) {
  if (!input.userId || !input.businessId) throw new Error("Iniciá sesión antes de registrar una venta");
  const id = input.payload.clientReference;
  if (!id) throw new Error("La operación necesita un identificador único");
  const queued: QueuedSale = {
    id, userId: input.userId, businessId: input.businessId,
    capturedAt: new Date().toISOString(), payload: input.payload,
    syncAttempts: 0, lastError: null, acceptedAt: null, serverStatus: null,
    readyToSend: false,
  };
  await transaction<void>("readwrite", (store, done) => {
    const request = store.add(queued);
    request.onsuccess = () => done();
  });
  return queued;
}

export async function updateQueuedSale(id: string, userId: string, patch: Partial<QueuedSale>) {
  await transaction<void>("readwrite", (store, done) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const existing = request.result as QueuedSale | undefined;
      if (existing?.userId === userId) store.put({ ...existing, ...patch });
      done();
    };
  });
}

export async function removeQueuedSale(id: string, userId: string) {
  await transaction<void>("readwrite", (store, done) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const existing = request.result as QueuedSale | undefined;
      if (existing?.userId === userId && existing.acceptedAt) store.delete(id);
      done();
    };
  });
}
