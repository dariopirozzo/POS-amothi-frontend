"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { flagSaleJob, listSaleJobs, reconcileSaleJob, recoverLegacySale, retrySaleBilling, retrySaleJob, type SaleJob } from "@/lib/api/sales";
import { getStoredAuthSession } from "@/lib/auth/session";
import { listTeamUsers } from "@/lib/api/auth";
import type { CreateSaleInput } from "@/lib/api/types";

type LegacySale = { id: string; createdAt: string; payload: CreateSaleInput; recoveryReference?: string };
const LEGACY_KEY = "amothi.sales.queue.v1";
function readLegacy(): LegacySale[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(LEGACY_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter(item => item && !item.syncedAt && item.payload) : [];
  } catch { return []; }
}
function readLegacyAll(): LegacySale[] {
  try { const value = JSON.parse(window.localStorage.getItem(LEGACY_KEY) ?? "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
async function stableLegacyReference(id: string) {
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) return id;
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`amothi-legacy:${id}`))).slice(0, 16);
  bytes[6] = (bytes[6] & 15) | 0x50;
  bytes[8] = (bytes[8] & 63) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function report(job: SaleJob) {
  return JSON.stringify({
    reference: job.clientReference, status: job.status, capturedAt: job.capturedAt,
    seller: job.seller?.name ?? job.createdByUserId,
    products: job.payload.items.map(item => ({ productId: item.productId, quantity: item.quantity })),
    attempts: job.attempts, reason: job.lastError,
    saleId: job.saleId, cashRegisterSessionId: job.cashRegisterSessionId,
  }, null, 2);
}

export default function OperationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [admin, setAdmin] = useState(false);
  const [legacy, setLegacy] = useState<LegacySale[]>([]);
  const [sellerById, setSellerById] = useState<Record<string, string>>({});
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAdmin(getStoredAuthSession()?.user.role === "admin");
      setLegacy(readLegacy());
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const team = useQuery({ queryKey: ["team-users"], queryFn: listTeamUsers, enabled: admin });
  const jobs = useQuery({ queryKey: ["sale-jobs", page, status], queryFn: () => listSaleJobs(100, page * 100, status), refetchInterval: 5_000, enabled: admin });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["sale-jobs"] });
  const recover = async (legacyId: string) => {
    const sellerId = sellerById[legacyId];
    if (!sellerId) { toast.error("Elegí el vendedor original antes de recuperar la operación"); return; }
    const items = readLegacy();
    const item = items.find(entry => entry.id === legacyId);
    if (!item) return;
    const recoveryReference = item.recoveryReference ?? await stableLegacyReference(item.id);
    window.localStorage.setItem(LEGACY_KEY, JSON.stringify(readLegacyAll().map(entry => entry.id === legacyId ? { ...entry, recoveryReference } : entry)));
    try {
      await recoverLegacySale({ ...item.payload, sellerId, clientReference: recoveryReference, capturedAt: item.createdAt });
      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(readLegacyAll().filter(entry => entry.id !== legacyId)));
      setLegacy(readLegacy());
      await refresh();
      toast.success("Operación anterior recibida por el servidor; comprobá su estado en el historial");
    } catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo recuperar la operación"); }
  };
  return <AppShell title="Operaciones" subtitle="Historial de trabajos, sincronización y conciliación">
    {!admin ? <p>No tenés permiso para revisar operaciones.</p> : <section className="space-y-4">
      {legacy.length > 0 ? <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
        <h2 className="font-semibold">{legacy.length} operación(es) anteriores sin identidad verificada</h2>
        <p className="mt-1 text-sm">La cola antigua no guardó el vendedor. Asigná cada operación solo después de verificar quién la capturó. Se conservará una auditoría de la recuperación.</p>
        {legacy.map(item => <div key={item.id} className="mt-3 rounded-xl border bg-white p-3 text-sm">
          <p>{item.createdAt} · {item.payload.items.length} producto(s) · referencia original {item.id}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <select className="rounded-lg border p-2" aria-label={`Vendedor original de ${item.id}`} value={sellerById[item.id] ?? ""} onChange={event => setSellerById(previous => ({ ...previous, [item.id]: event.target.value }))}>
              <option value="">Seleccionar vendedor original</option>
              {team.data?.map(user => <option key={user._id} value={user._id}>{user.name} · {user.email}</option>)}
            </select>
            <button className="rounded-lg border px-3 py-2" onClick={() => void recover(item.id)}>Atribuir y enviar</button>
          </div>
        </div>)}
      </div> : null}
      <label className="block text-sm">Estado <select className="ml-2 rounded-lg border bg-white p-2" value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}>
        <option value="">Todos</option><option value="pending">Pendientes</option><option value="processing">Procesando</option><option value="confirmed">Confirmados</option><option value="requires_review">Requieren revisión</option>
      </select></label>
      {jobs.isLoading ? <p>Cargando trabajos…</p> : null}
      {jobs.isError ? <p>No se pudieron cargar los trabajos.</p> : null}
      {jobs.data?.length === 0 ? <p>No hay trabajos registrados.</p> : null}
      {jobs.data?.map(job => <article key={job.id} className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{job.seller?.name ?? job.createdByUserId} · {job.status}</h2>
          <time className="text-sm text-[var(--muted)]" dateTime={job.capturedAt}>{new Date(job.capturedAt).toLocaleString("es-AR")}</time>
        </div>
        <p className="mt-2 text-sm">Referencia: {job.clientReference} · Intentos: {job.attempts}</p>
        {job.attributionSource === "admin_recovery" ? <p className="mt-1 text-xs text-amber-800">Operación heredada: vendedor asignado explícitamente por un admin.</p> : null}
        <ul className="mt-2 list-inside list-disc text-sm">{job.payload.items.map((item, index) => <li key={index}>{item.productId} · {item.quantity} unidad(es)</li>)}</ul>
        {job.lastError ? <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{job.lastError}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {job.status === "requires_review" && !job.saleId ? <>
            <button className="rounded-lg border px-3 py-1.5" onClick={async () => { try { await retrySaleJob(job.clientReference, "retry"); await refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Error al reintentar"); } }}>Reintentar</button>
            <button className="rounded-lg border px-3 py-1.5" onClick={async () => { try { await retrySaleJob(job.clientReference, "retry_on_current_cash"); await refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Error de conciliación"); } }}>Conciliar en caja actual</button>
          </> : null}
          {job.status === "requires_review" && job.saleId ? <>
            <button className="rounded-lg border px-3 py-1.5" onClick={async () => {
              try { await reconcileSaleJob(job.clientReference); await refresh(); toast.success("Trabajo conciliado con la venta confirmada"); }
              catch (error) { toast.error(error instanceof Error ? error.message : "La venta aún no está confirmada"); }
            }}>Verificar venta confirmada</button>
            <button className="rounded-lg border px-3 py-1.5" onClick={async () => {
              if (!window.confirm("¿Verificaste en ARCA que no se emitió este comprobante? Un nuevo intento podría duplicar la factura si ya existe.")) return;
              try {
                const sale = await retrySaleBilling(job.saleId!, true);
                if (sale.status === "completed" && sale.billingStatus === "billed") await reconcileSaleJob(job.clientReference);
                await refresh();
                toast.success("Estado fiscal actualizado; comprobá la venta y la caja");
              } catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo reintentar la facturación"); }
            }}>Reintentar factura tras verificar ARCA</button>
          </> : null}
          {!job.flaggedAt ? <button className="rounded-lg border px-3 py-1.5" onClick={async () => { try { await flagSaleJob(job.clientReference); await refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Error al marcar"); } }}>Marcar para seguimiento</button> : <span>En seguimiento</span>}
          <button className="rounded-lg border px-3 py-1.5" onClick={async () => {
            try { await navigator.clipboard.writeText(report(job)); toast.success("Resumen copiado. Revisalo antes de compartirlo con el desarrollador."); }
            catch { toast.error("No se pudo copiar el resumen"); }
          }}>Preparar reporte para desarrollador</button>
        </div>
      </article>)}
      <div className="flex gap-3">
        <button className="rounded-lg border bg-white px-3 py-2 disabled:opacity-50" disabled={page === 0} onClick={() => setPage(page - 1)}>Anteriores</button>
        <span className="py-2 text-sm">Página {page + 1}</span>
        <button className="rounded-lg border bg-white px-3 py-2 disabled:opacity-50" disabled={(jobs.data?.length ?? 0) < 100} onClick={() => setPage(page + 1)}>Siguientes</button>
      </div>
    </section>}
  </AppShell>;
}
