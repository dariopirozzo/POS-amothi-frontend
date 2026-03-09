"use client";

import { ScanLine, Search, Upload } from "lucide-react";
import { type ChangeEvent, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { MobileCameraScanner } from "@/components/pos/mobile-camera-scanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type Product } from "@/lib/api";
import { useUsbBarcodeScanner } from "@/lib/hooks/use-usb-barcode-scanner";
import { useDetectBarcodeWithVision } from "@/lib/hooks/use-vision";
import { formatCurrency } from "@/lib/utils";
import { findBestBarcodeMatch } from "@/lib/vision/barcode-ai";

type ProductSearchProps = {
  products: Product[];
  onAddProduct: (product: Product) => void;
};

function normalizeBarcode(value: string) {
  return value.trim().replace(/\s+/g, "").toLowerCase();
}

export function ProductSearch({ products, onAddProduct }: ProductSearchProps) {
  const [search, setSearch] = useState("");
  const [barcode, setBarcode] = useState("");

  const barcodeUploadRef = useRef<HTMLInputElement | null>(null);
  const lastHandledRef = useRef<{ value: string; at: number } | null>(null);

  const detectBarcode = useDetectBarcodeWithVision();

  const handleBarcodeDetected = useCallback(
    (detectedValue: string, source: "usb" | "camera" | "vision" | "manual") => {
      const normalized = normalizeBarcode(detectedValue);

      if (!normalized) {
        return;
      }

      const now = Date.now();
      const last = lastHandledRef.current;

      if (last && last.value === normalized && now - last.at < 1200) {
        return;
      }

      lastHandledRef.current = { value: normalized, at: now };
      setBarcode(detectedValue);

      const knownBarcodes = products.map((product) => product.barcode);
      const bestMatch = findBestBarcodeMatch(detectedValue, knownBarcodes);
      const matched = bestMatch.matchedBarcode
        ? products.find(
            (product) =>
              normalizeBarcode(product.barcode) ===
              normalizeBarcode(bestMatch.matchedBarcode ?? ""),
          )
        : undefined;

      if (!matched) {
        toast.error(`Barcode not found: ${detectedValue}`);
        return;
      }

      onAddProduct(matched);

      if (bestMatch.method === "fuzzy") {
        toast.success(
          `AI corrected barcode and added ${matched.name} (${Math.round(bestMatch.confidence * 100)}%)`,
        );
        return;
      }

      toast.success(`Added ${matched.name} (${source})`);
    },
    [onAddProduct, products],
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
        toast.error("Google Vision did not detect a barcode");
        return;
      }

      handleBarcodeDetected(detected, "vision");
    } catch {
      toast.error("Google Vision barcode detection failed");
    } finally {
      event.target.value = "";
    }
  };

  return (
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

          <input
            ref={barcodeUploadRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleVisionBarcodeImage}
          />

          <MobileCameraScanner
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
  );
}
