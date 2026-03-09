"use client";

import { ScanLine, Search, Upload } from "lucide-react";
import { type ChangeEvent, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { MobileCameraScanner } from "@/components/pos/mobile-camera-scanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { type CreateProductInput, type Product } from "@/lib/api";
import { useCreateProduct } from "@/lib/hooks/use-products";
import { useUsbBarcodeScanner } from "@/lib/hooks/use-usb-barcode-scanner";
import { useDetectBarcodeWithVision } from "@/lib/hooks/use-vision";
import { formatCurrency } from "@/lib/utils";
import { extractBarcodeCandidates, findBestBarcodeMatch } from "@/lib/vision/barcode-ai";

type ProductSearchProps = {
  products: Product[];
  onAddProduct: (product: Product) => void;
};

type ScanSource = "usb" | "camera" | "vision" | "manual";

type ScanCandidate = {
  code: string;
  hits: number;
  lastAt: number;
};

function normalizeBarcode(value: string) {
  return value.trim().replace(/\s+/g, "").toLowerCase();
}

function resolveCanonicalBarcode(value: string) {
  const firstCandidate = extractBarcodeCandidates(value)[0];
  return normalizeBarcode(firstCandidate ?? value);
}

function buildScannedProductTemplate(barcodeValue: string): CreateProductInput {
  return {
    name: "",
    barcode: barcodeValue,
    price: 0,
    cost: 0,
    stock: 0,
    category: "general",
    supplier: "",
    minimumStock: 10,
    soldCount: 0,
  };
}

export function ProductSearch({ products, onAddProduct }: ProductSearchProps) {
  const [search, setSearch] = useState("");
  const [barcode, setBarcode] = useState("");
  const [scanStopSignal, setScanStopSignal] = useState(0);
  const [scanCandidate, setScanCandidate] = useState<{ code: string; hits: number } | null>(
    null,
  );

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateProductInput>(() =>
    buildScannedProductTemplate(""),
  );

  const barcodeUploadRef = useRef<HTMLInputElement | null>(null);
  const lastHandledRef = useRef<{ value: string; at: number } | null>(null);
  const scanCandidateRef = useRef<ScanCandidate | null>(null);

  const detectBarcode = useDetectBarcodeWithVision();
  const createProduct = useCreateProduct();

  const openCreateFromScanModal = useCallback((barcodeValue: string) => {
    setCreateForm(buildScannedProductTemplate(barcodeValue));
    setShowCreateModal(true);
  }, []);

  const processConfirmedBarcode = useCallback(
    (detectedValue: string, source: ScanSource) => {
      const normalized = resolveCanonicalBarcode(detectedValue);

      if (!normalized) {
        return;
      }

      const now = Date.now();
      const last = lastHandledRef.current;

      if (last && last.value === normalized && now - last.at < 1200) {
        return;
      }

      lastHandledRef.current = { value: normalized, at: now };
      setBarcode(normalized);

      const knownBarcodes = products.map((product) => product.barcode);
      const bestMatch = findBestBarcodeMatch(normalized, knownBarcodes);

      const matched = bestMatch.matchedBarcode
        ? products.find(
            (product) =>
              normalizeBarcode(product.barcode) ===
              normalizeBarcode(bestMatch.matchedBarcode ?? ""),
          )
        : undefined;

      if (!matched) {
        openCreateFromScanModal(normalized);
        toast.error(`No existe producto para ${normalized}. Crealo en el modal.`);
        return;
      }

      onAddProduct(matched);

      if (bestMatch.method === "fuzzy") {
        toast.success(
          `Codigo corregido por IA y agregado: ${matched.name} (${Math.round(bestMatch.confidence * 100)}%)`,
        );
        return;
      }

      toast.success(`Agregado al carrito: ${matched.name} (${source})`);
    },
    [onAddProduct, openCreateFromScanModal, products],
  );

  const handleBarcodeDetected = useCallback(
    (detectedValue: string, source: ScanSource) => {
      const canonical = resolveCanonicalBarcode(detectedValue);

      if (!canonical) {
        return;
      }

      if (source !== "camera") {
        processConfirmedBarcode(canonical, source);
        return;
      }

      const now = Date.now();
      const previous = scanCandidateRef.current;

      if (previous && previous.code === canonical && now - previous.lastAt <= 5000) {
        const next: ScanCandidate = {
          code: canonical,
          hits: previous.hits + 1,
          lastAt: now,
        };

        if (next.hits >= 2) {
          scanCandidateRef.current = null;
          setScanCandidate(null);
          setScanStopSignal((value) => value + 1);
          processConfirmedBarcode(canonical, source);
          toast.success(`Codigo confirmado 2/2: ${canonical}`);
          return;
        }

        scanCandidateRef.current = next;
        setScanCandidate({ code: next.code, hits: next.hits });
        toast.message(`Lectura ${next.hits}/2 para ${canonical}`);
        return;
      }

      const firstRead: ScanCandidate = {
        code: canonical,
        hits: 1,
        lastAt: now,
      };

      scanCandidateRef.current = firstRead;
      setScanCandidate({ code: firstRead.code, hits: firstRead.hits });
      toast.message(`Lectura 1/2 para ${canonical}`);
    },
    [processConfirmedBarcode],
  );

  useUsbBarcodeScanner({
    onScan: (detectedValue) => handleBarcodeDetected(detectedValue, "usb"),
  });

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase();

    return products.filter((product) => {
      const matchName = product.name.toLowerCase().includes(query);
      const matchBarcode = product.barcode.toLowerCase().includes(query);

      const barcodeMatch = barcode
        ? product.barcode.toLowerCase().includes(barcode.toLowerCase())
        : true;

      return (matchName || matchBarcode) && barcodeMatch;
    });
  }, [products, search, barcode]);

  const handleVisionBarcodeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const result = await detectBarcode.mutateAsync(file);
      const detected = result.barcode ?? result.barcodes?.[0];

      if (!detected) {
        toast.error("No se detecto codigo de barras en la imagen.");
        return;
      }

      handleBarcodeDetected(detected, "vision");
    } catch {
      toast.error("Fallo la deteccion de codigo por OCR/IA.");
    } finally {
      event.target.value = "";
    }
  };

  const handleCreateFromScan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      const created = await createProduct.mutateAsync(createForm);
      setShowCreateModal(false);
      onAddProduct(created);
      toast.success(`Producto creado y agregado: ${created.name}`);
    } catch {
      toast.error("No se pudo crear el producto");
    }
  };

  return (
    <>
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Products</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search product"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="relative">
              <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="USB/manual barcode input + Enter"
                className="pl-9"
                value={barcode}
                onChange={(event) => setBarcode(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") {
                    return;
                  }

                  event.preventDefault();
                  handleBarcodeDetected(barcode, "manual");
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={detectBarcode.isPending}
                onClick={() => barcodeUploadRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {detectBarcode.isPending ? "Detecting..." : "Detect barcode (Google Vision)"}
              </Button>
              <p className="text-xs text-slate-500">USB scanner listener active on desktop</p>
            </div>

            {scanCandidate ? (
              <p className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                Verificacion de escaneo: {scanCandidate.code} ({scanCandidate.hits}/2)
              </p>
            ) : null}

            <input
              ref={barcodeUploadRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleVisionBarcodeImage}
            />

            <MobileCameraScanner
              forceStopSignal={scanStopSignal}
              onDetected={(detectedValue) => handleBarcodeDetected(detectedValue, "camera")}
            />
          </div>

          <div className="max-h-[40vh] space-y-2 overflow-y-auto pr-1 md:max-h-[45vh]">
            {filteredProducts.map((product) => (
              <button
                type="button"
                key={product.id}
                onClick={() => onAddProduct(product)}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-[#2F80ED]/40 hover:bg-[#2F80ED]/5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
                  <span className="text-sm font-semibold text-[#2F80ED]">
                    {formatCurrency(product.price)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Barcode: {product.barcode}</p>
                <p className="mt-1 text-xs text-slate-500">Stock: {product.stock}</p>
              </button>
            ))}

            {filteredProducts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No products found
              </div>
            ) : null}
          </div>

          <Button variant="secondary" className="w-full">
            Add custom item
          </Button>
        </CardContent>
      </Card>

      {showCreateModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6">
            <h3 className="text-lg font-semibold text-slate-900">Producto no encontrado</h3>
            <p className="mt-1 text-sm text-slate-500">
              Crea el producto para este codigo y lo agregamos al carrito.
            </p>

            <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={handleCreateFromScan}>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="modal-name">Nombre</Label>
                <Input
                  id="modal-name"
                  required
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, name: event.target.value }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-barcode">Barcode</Label>
                <Input
                  id="modal-barcode"
                  required
                  value={createForm.barcode}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, barcode: event.target.value }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-category">Category</Label>
                <Select
                  id="modal-category"
                  value={createForm.category}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, category: event.target.value }))
                  }
                >
                  <option value="general">General</option>
                  <option value="beverages">Beverages</option>
                  <option value="snacks">Snacks</option>
                  <option value="cleaning">Cleaning</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-price">Price</Label>
                <Input
                  id="modal-price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={createForm.price}
                  onChange={(event) =>
                    setCreateForm((previous) => ({
                      ...previous,
                      price: Number(event.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-cost">Cost</Label>
                <Input
                  id="modal-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={createForm.cost}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, cost: Number(event.target.value) }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-stock">Stock</Label>
                <Input
                  id="modal-stock"
                  type="number"
                  min="0"
                  required
                  value={createForm.stock}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, stock: Number(event.target.value) }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="modal-supplier">Supplier</Label>
                <Input
                  id="modal-supplier"
                  value={createForm.supplier}
                  onChange={(event) =>
                    setCreateForm((previous) => ({ ...previous, supplier: event.target.value }))
                  }
                />
              </div>

              <div className="mt-2 flex justify-end gap-2 md:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={createProduct.isPending}>
                  {createProduct.isPending ? "Guardando..." : "Crear y agregar"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
