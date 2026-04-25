"use client";

import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRetrySaleBilling, useSaleDetail, useSales } from "@/lib/hooks/use-sales";
import { downloadSaleReceiptPdf, tryPrintSaleReceipt } from "@/lib/printing/sale-receipt";
import { formatCurrency } from "@/lib/utils";

const PAYMENT_LABELS = {
  cash: "Efectivo",
  transfer: "Transferencia",
  credit_card: "Tarjeta de crédito",
  debit_card: "Tarjeta de débito",
  mixed: "Mixto",
} as const;

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

const BILLING_BADGES = {
  billed: { label: "Facturado", variant: "success" as const },
  pending: { label: "Pendiente", variant: "warning" as const },
  not_applicable: { label: "No fiscal", variant: "outline" as const },
};

export default function PurchasesPage() {
  const { data: sales, isLoading, isError } = useSales();
  const retryBilling = useRetrySaleBilling();
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const saleDetail = useSaleDetail(selectedSaleId);
  const isSaleDetailLoading = saleDetail.isLoading || (saleDetail.isFetching && !saleDetail.data);

  const handleRetryBilling = async (saleId: string) => {
    try {
      const sale = await retryBilling.mutateAsync(saleId);

      if (sale.billingStatus === "billed") {
        toast.success("La venta se facturó correctamente.");
        return;
      }

      toast.warning(sale.billingError ?? "La venta sigue pendiente de facturación.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo reintentar la facturación.";
      toast.error(message);
    }
  };

  return (
    <AppShell title="Historial de ventas" subtitle="Cada venta con tipo de comprobante, pagos y datos para impresión">
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Ventas</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-[420px]" /> : null}

            {!isLoading && sales ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Comprobante</TableHead>
                      <TableHead>Pago</TableHead>
                      <TableHead>Ítems</TableHead>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Facturación</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.map((sale) => (
                      <TableRow
                        key={sale.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedSaleId(sale.id)}
                      >
                        <TableCell>{formatDateTime(sale.createdAt)}</TableCell>
                        <TableCell>{formatCurrency(sale.total)}</TableCell>
                        <TableCell>
                          <Badge variant={sale.invoiceType === "fiscal_ticket" ? "warning" : "secondary"}>
                            {sale.invoiceType === "fiscal_ticket" ? "Ticket fiscal" : "Consumidor final"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-[var(--foreground)]">
                              {PAYMENT_LABELS[sale.paymentMethod]}
                            </p>
                            {sale.paymentMethod === "mixed" ? (
                              <p className="text-xs text-[var(--muted)]">
                                {sale.paymentBreakdown.length} asignaciones
                              </p>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>{sale.itemCount}</TableCell>
                        <TableCell>
                          {sale.soldBy ? (
                            <div className="space-y-1">
                              <p className="text-sm font-medium text-[var(--foreground)]">{sale.soldBy.name}</p>
                              <p className="text-xs text-[var(--muted)]">{sale.soldBy.email}</p>
                            </div>
                          ) : (
                            <span className="text-sm text-[var(--muted)]">Sin usuario</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge variant={BILLING_BADGES[sale.billingStatus].variant}>
                              {BILLING_BADGES[sale.billingStatus].label}
                            </Badge>
                            <p className="text-xs text-[var(--muted)]">
                              {sale.ticketStatus === "ready" ? "Ticket listo" : "Ticket no solicitado"}
                            </p>
                            {sale.billingStatus === "pending" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={retryBilling.isPending && retryBilling.variables === sale.id}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleRetryBilling(sale.id);
                                }}
                              >
                                {retryBilling.isPending && retryBilling.variables === sale.id
                                  ? "Reintentando..."
                                  : "Retry"}
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}

            {!isLoading && sales?.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-[var(--border)] bg-white/72 p-6 text-sm text-[var(--muted)]">
                Todavía no hay ventas registradas.
              </div>
            ) : null}

            {isError ? (
              <div className="rounded-[24px] border border-[rgba(212,61,51,0.16)] bg-[rgba(212,61,51,0.08)] p-4 text-sm text-[var(--danger)]">
                No se pudieron cargar las ventas desde la API.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {selectedSaleId ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(28,39,39,0.32)] p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[calc(100vh-2rem)] w-full max-w-4xl overflow-y-auto rounded-[32px] border border-[var(--border)] bg-[rgba(248,251,248,0.96)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Detalle de venta
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                  {selectedSaleId}
                </h3>
              </div>
              <Button variant="outline" onClick={() => setSelectedSaleId(null)}>
                Cerrar
              </Button>
            </div>

            {isSaleDetailLoading ? (
              <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Cargando detalle...</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-[var(--muted)]">
                      Estamos trayendo los ítems, pagos y datos fiscales de la venta.
                    </p>
                    <div className="space-y-3">
                      <Skeleton className="h-12" />
                      <Skeleton className="h-12" />
                      <Skeleton className="h-12" />
                      <Skeleton className="h-12" />
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Resumen</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Skeleton className="h-5" />
                      <Skeleton className="h-5" />
                      <Skeleton className="h-5" />
                      <Skeleton className="h-5" />
                      <Skeleton className="h-10" />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Acciones</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Skeleton className="h-11" />
                      <Skeleton className="h-11" />
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : null}

            {saleDetail.isError ? (
              <Card className="mt-6">
                <CardContent className="p-6 text-sm text-[var(--danger)]">
                  No se pudo cargar el detalle de la venta. Cerrá el modal e intentá abrirlo nuevamente.
                </CardContent>
              </Card>
            ) : null}

            {!isSaleDetailLoading && saleDetail.data ? (
              <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Ítems</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Producto</TableHead>
                            <TableHead>Cantidad</TableHead>
                            <TableHead>Precio</TableHead>
                            <TableHead>Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {saleDetail.data.items.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell>
                                <div>
                                  <p className="font-medium text-[var(--foreground)]">{item.name}</p>
                                  <p className="text-xs text-[var(--muted)]">
                                    {item.barcode || "Ítem manual"}
                                  </p>
                                </div>
                              </TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>{formatCurrency(item.price)}</TableCell>
                              <TableCell>{formatCurrency(item.total)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Resumen</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Fecha</span>
                        <span>{formatDateTime(saleDetail.data.createdAt)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Nro. ticket</span>
                        <span>{saleDetail.data.ticketNumber ?? "Sin asignar"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Comprobante</span>
                        <span>
                          {saleDetail.data.invoiceType === "fiscal_ticket"
                            ? "Ticket fiscal"
                            : "Consumidor final"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Pago</span>
                        <span>{PAYMENT_LABELS[saleDetail.data.paymentMethod]}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Usuario</span>
                        <span>{saleDetail.data.soldBy?.name || "Sin usuario"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Estado fiscal</span>
                        <div className="flex items-center gap-2">
                          <Badge variant={BILLING_BADGES[saleDetail.data.billingStatus].variant}>
                            {BILLING_BADGES[saleDetail.data.billingStatus].label}
                          </Badge>
                          {saleDetail.data.billingStatus === "pending" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                retryBilling.isPending && retryBilling.variables === saleDetail.data.id
                              }
                              onClick={() => {
                                void handleRetryBilling(saleDetail.data.id);
                              }}
                            >
                              {retryBilling.isPending && retryBilling.variables === saleDetail.data.id
                                ? "Reintentando..."
                                : "Retry"}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      {saleDetail.data.fiscalInvoice ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--muted)]">Comprobante</span>
                            <span>{saleDetail.data.fiscalInvoice.voucherNumber}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--muted)]">CAE</span>
                            <span>{saleDetail.data.fiscalInvoice.cae}</span>
                          </div>
                        </>
                      ) : null}
                      {saleDetail.data.billingError ? (
                        <div className="rounded-[18px] border border-[rgba(255,179,0,0.28)] bg-[rgba(255,179,0,0.12)] p-3 text-xs text-[var(--secondary-strong)]">
                          {saleDetail.data.billingError}
                        </div>
                      ) : null}
                      {saleDetail.data.discountAmount > 0 ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--muted)]">Subtotal</span>
                            <span>{formatCurrency(saleDetail.data.subtotal)}</span>
                          </div>
                          <div className="flex items-center justify-between text-[var(--primary-strong)]">
                            <span>Descuento ({saleDetail.data.discountPercentage}%)</span>
                            <span>-{formatCurrency(saleDetail.data.discountAmount)}</span>
                          </div>
                        </>
                      ) : null}
                      <div className="flex items-center justify-between font-semibold text-[var(--foreground)]">
                        <span>Total</span>
                        <span>{formatCurrency(saleDetail.data.total)}</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Desglose de pago</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {saleDetail.data.paymentBreakdown.map((entry) => (
                        <div key={`${entry.method}-${entry.amount}`} className="flex items-center justify-between text-sm">
                          <span className="text-[var(--muted)]">{PAYMENT_LABELS[entry.method]}</span>
                          <span>{formatCurrency(entry.amount)}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Payload imprimible</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <pre className="max-h-64 overflow-auto rounded-[20px] border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--secondary)]">
                        {JSON.stringify(saleDetail.data.ticketPayload, null, 2)}
                      </pre>
                      <div className="grid gap-2">
                        <Button
                          className="w-full"
                          onClick={async () => {
                            const printed = await tryPrintSaleReceipt(saleDetail.data);
                            if (!printed) {
                              await downloadSaleReceiptPdf(saleDetail.data);
                            }
                          }}
                        >
                          Imprimir ticket
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            void downloadSaleReceiptPdf(saleDetail.data);
                          }}
                        >
                          Descargar PDF
                        </Button>
                        {saleDetail.data.fiscalInvoice?.pdfUrl ? (
                          <Button
                            variant="ghost"
                            className="w-full"
                            onClick={() => window.open(saleDetail.data.fiscalInvoice?.pdfUrl ?? "", "_blank")}
                          >
                            Abrir PDF ARCA
                          </Button>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
