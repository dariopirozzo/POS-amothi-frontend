"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreatePurchase } from "@/lib/hooks/use-purchases";
import { useExtractInvoiceWithVision } from "@/lib/hooks/use-vision";

export default function PurchasesPage() {
  const [supplier, setSupplier] = useState("");
  const [products, setProducts] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState(0);
  const [invoiceImageUrl, setInvoiceImageUrl] = useState("");
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [ocrTextPreview, setOcrTextPreview] = useState("");
  const [detectedBarcodes, setDetectedBarcodes] = useState<string[]>([]);

  const createPurchase = useCreatePurchase();
  const extractInvoice = useExtractInvoiceWithVision();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await createPurchase.mutateAsync({
        supplier,
        products,
        quantity,
        price,
        invoiceImageUrl,
      });
      toast.success("Purchase registered");
      setSupplier("");
      setProducts("");
      setQuantity(1);
      setPrice(0);
      setInvoiceImageUrl("");
      setInvoiceFile(null);
      setOcrTextPreview("");
      setDetectedBarcodes([]);
    } catch {
      toast.error("Could not register purchase");
    }
  };

  const handleRunInvoiceOcr = async () => {
    if (!invoiceFile) {
      toast.error("Select an invoice image first");
      return;
    }

    try {
      const result = await extractInvoice.mutateAsync(invoiceFile);

      if (result.supplier) {
        setSupplier(result.supplier);
      }

      if (result.total && result.total > 0) {
        setPrice(result.total);
      }

      if (result.items?.length) {
        const combinedItems = result.items
          .map((item) => item.description)
          .filter(Boolean)
          .join(", ");

        if (combinedItems) {
          setProducts(combinedItems);
        }

        const totalQty = result.items
          .map((item) => item.quantity ?? 0)
          .reduce((acc, value) => acc + value, 0);

        if (totalQty > 0) {
          setQuantity(totalQty);
        }
      }

      setDetectedBarcodes(result.detectedBarcodes ?? []);
      setOcrTextPreview(result.rawText?.slice(0, 500) ?? "");
      toast.success("Invoice parsed with Google Vision");
    } catch {
      toast.error("OCR failed. Check Google Vision backend integration.");
    }
  };

  return (
    <AppShell title="Purchases" subtitle="Register supplier purchases with Google Vision OCR">
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>New supplier purchase</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="products">Products</Label>
              <Input
                id="products"
                value={products}
                onChange={(event) => setProducts(event.target.value)}
                placeholder="Example: Sparkling Water x20"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(event) => setPrice(Number(event.target.value))}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="invoice">Upload invoice image</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="invoice"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file) {
                      setInvoiceFile(file);
                      setInvoiceImageUrl(file.name);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0"
                  disabled={extractInvoice.isPending}
                  onClick={handleRunInvoiceOcr}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {extractInvoice.isPending ? "Running OCR..." : "OCR + Barcode"}
                </Button>
              </div>
              {invoiceImageUrl ? (
                <p className="text-xs text-slate-500">Selected: {invoiceImageUrl}</p>
              ) : null}
            </div>

            {detectedBarcodes.length > 0 ? (
              <div className="space-y-2 md:col-span-2">
                <p className="text-xs font-medium text-slate-600">Detected barcodes</p>
                <div className="flex flex-wrap gap-2">
                  {detectedBarcodes.map((value) => (
                    <Badge key={value} variant="secondary">
                      {value}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {ocrTextPreview ? (
              <div className="space-y-2 md:col-span-2">
                <p className="text-xs font-medium text-slate-600">OCR text preview</p>
                <p className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  {ocrTextPreview}
                </p>
              </div>
            ) : null}

            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" disabled={createPurchase.isPending}>
                {createPurchase.isPending ? "Saving..." : "Save purchase"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
