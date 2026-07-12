"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useDeleteSale,
  useIssueSaleFiscalTicket,
  useRetrySaleBilling,
  useSaleDetail,
  useSales,
} from "@/lib/hooks/use-sales";
import { useSettings } from "@/lib/hooks/use-settings";
import { getSalesInsightsByRange } from "@/lib/api/analytics";
import { buildArcaQrUrl } from "@/lib/printing/arca-qr";
import {
  createSaleReceiptPreview,
  downloadSaleReceiptPdf,
  tryPrintSaleReceipt,
} from "@/lib/printing/sale-receipt";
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

function toDateInputValue(date: Date) {
  const tzOffsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 10);
}

const BILLING_BADGES = {
  billed: { label: "Facturado", variant: "success" as const },
  pending: { label: "Pendiente", variant: "warning" as const },
  not_applicable: { label: "No fiscal", variant: "outline" as const },
};

export default function PurchasesPage() {
  const { data: sales, isLoading, isError } = useSales();
  const { data: settings } = useSettings();
  const retryBilling = useRetrySaleBilling();
  const issueFiscalTicket = useIssueSaleFiscalTicket();
  const deleteSale = useDeleteSale();
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState(() => toDateInputValue(new Date()));
  const [toDate, setToDate] = useState(() => toDateInputValue(new Date()));
  const [isFilterActive, setIsFilterActive] = useState(false);
  const [saleToDeleteId, setSaleToDeleteId] = useState<string | null>(null);
  const [salePreview, setSalePreview] = useState<{ url: string; fileName: string } | null>(null);
  const salePreviewCleanupRef = useRef<(() => void) | null>(null);
  const salePreviewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const saleDetail = useSaleDetail(selectedSaleId);
  const isSaleDetailLoading = saleDetail.isLoading || (saleDetail.isFetching && !saleDetail.data);
  const salesInsights = useQuery({
    queryKey: ["sales-insights-range", { fromDate, toDate }],
    queryFn: () => getSalesInsightsByRange(fromDate, toDate),
    enabled: Boolean(fromDate && toDate && isFilterActive),
  });
  const visibleSales = (sales ?? []).filter((sale) => sale.status !== "cancelled");

  useEffect(
    () => () => {
      salePreviewCleanupRef.current?.();
      salePreviewCleanupRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!saleDetail.data) {
      return;
    }

    let cancelled = false;

    createSaleReceiptPreview(saleDetail.data)
      .then((preview) => {
        if (cancelled) {
          preview.cleanup?.();
          return;
        }
        salePreviewCleanupRef.current?.();
        salePreviewCleanupRef.current = preview.cleanup ?? null;
        setSalePreview({ url: preview.url, fileName: preview.fileName });
      })
      .catch(() => {
        if (!cancelled) {
          setSalePreview(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [saleDetail.data]);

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

  const handleDeleteSale = async () => {
    if (!saleToDeleteId) {
      return;
    }

    try {
      await deleteSale.mutateAsync(saleToDeleteId);
      if (selectedSaleId === saleToDeleteId) {
        closeSaleDetail();
      }
      setSaleToDeleteId(null);
      toast.success("Venta eliminada.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo eliminar la venta.";
      toast.error(message);
    }
  };

  const handleIssueFiscalTicket = async (saleId: string) => {
    try {
      const sale = await issueFiscalTicket.mutateAsync(saleId);

      if (sale.billingStatus === "billed") {
        toast.success("La venta se facturó y pasó a ticket fiscal.");
        return;
      }

      toast.warning(sale.billingError ?? "La venta cambió a fiscal, pero la autorización quedó pendiente.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "No se pudo facturar la venta como ticket fiscal.";
      toast.error(message);
    }
  };

  const handleApplyFilter = () => {
    if (!fromDate || !toDate) {
      toast.error("Completá ambas fechas.");
      return;
    }

    if (fromDate > toDate) {
      toast.error("La fecha desde no puede ser mayor a la fecha hasta.");
      return;
    }

    setIsFilterActive(true);
  };

  const handleClearFilter = () => {
    setIsFilterActive(false);
  };

  const closeSaleDetail = () => {
    setSelectedSaleId(null);
    setSalePreview(null);
    salePreviewCleanupRef.current?.();
    salePreviewCleanupRef.current = null;
  };

  const salePreviewSrc = saleDetail.data?.fiscalInvoice?.pdfUrl || salePreview?.url || null;
  const arcaInvoiceUrl = saleDetail.data
    ? buildArcaQrUrl({
        businessCuil: settings?.business.arcaCuil ?? null,
        createdAt: saleDetail.data.createdAt,
        fiscalInvoice: saleDetail.data.fiscalInvoice,
      })
    : null;

  return (
    <AppShell title="Historial de ventas" subtitle="Cada venta con tipo de comprobante, pagos y datos para impresión">
      <div className="space-y-4">
        <Card className="bg-white/95">
          <CardHeader className="pb-3">
            <CardTitle>Consultas de ventas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label htmlFor="sales-from" className="text-sm font-medium text-[var(--foreground)]">Desde</label>
                <Input id="sales-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label htmlFor="sales-to" className="text-sm font-medium text-[var(--foreground)]">Hasta</label>
                <Input id="sales-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={handleApplyFilter}>Filtrar</Button>
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={handleClearFilter}>Limpiar filtros</Button>
              </div>
            </div>

            {isFilterActive && salesInsights.data ? (
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-[18px] border border-[var(--border)] bg-white/95 p-3">
                  <p className="text-xs text-[var(--muted)]">Cantidad de ventas</p>
                  <p className="text-lg font-semibold">{salesInsights.data.salesCount}</p>
                </div>
                <div className="rounded-[18px] border border-[var(--border)] bg-white/95 p-3">
                  <p className="text-xs text-[var(--muted)]">Total vendido</p>
                  <p className="text-lg font-semibold">{formatCurrency(salesInsights.data.totalSales)}</p>
                </div>
                <div className="rounded-[18px] border border-[var(--border)] bg-white/95 p-3">
                  <p className="text-xs text-[var(--muted)]">Producto más vendido</p>
                  <p className="text-sm font-semibold">
                    {salesInsights.data.topProduct
                      ? `${salesInsights.data.topProduct.name} (${salesInsights.data.topProduct.quantitySold})`
                      : "Sin ventas en el período"}
                  </p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="bg-white/95">
          <CardHeader className="pb-3">
            <CardTitle>Ventas</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-[420px]" /> : null}

            {!isLoading && visibleSales ? (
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
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleSales.map((sale) => (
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
                            {sale.billingStatus === "not_applicable" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={issueFiscalTicket.isPending && issueFiscalTicket.variables === sale.id}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleIssueFiscalTicket(sale.id);
                                }}
                              >
                                {issueFiscalTicket.isPending && issueFiscalTicket.variables === sale.id
                                  ? "Facturando..."
                                  : "Facturar"}
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9"
                            disabled={deleteSale.isPending && deleteSale.variables === sale.id}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSaleToDeleteId(sale.id);
                            }}
                            aria-label={`Eliminar venta ${sale.id}`}
                            title="Eliminar venta"
                          >
                            <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}

            {!isLoading && visibleSales.length === 0 ? (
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

      {saleToDeleteId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(28,39,39,0.42)] p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] border border-[var(--border)] bg-[rgba(248,251,248,0.98)] p-6 shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              Confirmar eliminación
            </p>
            <h3 className="mt-2 text-lg font-semibold text-[var(--foreground)]">
              ¿Eliminar esta venta?
            </h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Esta acción no se puede deshacer.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSaleToDeleteId(null)}
                disabled={deleteSale.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                className="border border-[#d43d33] bg-[#d43d33] text-white hover:bg-[#b9342c]"
                onClick={() => {
                  void handleDeleteSale();
                }}
                disabled={deleteSale.isPending}
              >
                {deleteSale.isPending ? "Eliminando..." : "Eliminar"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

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
              <Button variant="outline" onClick={closeSaleDetail}>
                Cerrar
              </Button>
            </div>

            {isSaleDetailLoading ? (
              <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <Card className="bg-white/95">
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
                  <Card className="bg-white/95">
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

                  <Card className="bg-white/95">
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
              <Card className="mt-6 bg-white/95">
                <CardContent className="p-6 text-sm text-[var(--danger)]">
                  No se pudo cargar el detalle de la venta. Cerrá el modal e intentá abrirlo nuevamente.
                </CardContent>
              </Card>
            ) : null}

            {!isSaleDetailLoading && saleDetail.data ? (
              <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <Card className="bg-white/95">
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
                  <Card className="bg-white/95">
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
                          {saleDetail.data.billingStatus === "not_applicable" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                issueFiscalTicket.isPending &&
                                issueFiscalTicket.variables === saleDetail.data.id
                              }
                              onClick={() => {
                                void handleIssueFiscalTicket(saleDetail.data.id);
                              }}
                            >
                              {issueFiscalTicket.isPending &&
                              issueFiscalTicket.variables === saleDetail.data.id
                                ? "Facturando..."
                                : "Facturar"}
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

                  <Card className="bg-white/95">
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

                  <Card className="bg-white/95">
                    <CardHeader className="pb-3">
                      <CardTitle>Ticket</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="h-72 overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--background)]">
                        {salePreviewSrc ? (
                          <iframe
                            ref={salePreviewIframeRef}
                            title="Vista previa ticket"
                            src={salePreviewSrc}
                            className="h-full w-full border-0"
                          />
                        ) : (
                          <div className="p-3 text-xs text-[var(--secondary)]">
                            No se pudo generar la previsualización del ticket.
                          </div>
                        )}
                      </div>
                      <div className="grid gap-2">
                        <Button
                          className="w-full"
                          onClick={async () => {
                            if (salePreviewSrc) {
                              try {
                                salePreviewIframeRef.current?.contentWindow?.focus();
                                salePreviewIframeRef.current?.contentWindow?.print();
                                return;
                              } catch {
                                // fallback below
                              }
                            }
                            const printed = await tryPrintSaleReceipt(saleDetail.data);
                            if (!printed) await downloadSaleReceiptPdf(saleDetail.data);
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
                        {arcaInvoiceUrl ? (
                          <Button
                            variant="ghost"
                            className="w-full"
                            onClick={() => window.open(arcaInvoiceUrl, "_blank", "noopener,noreferrer")}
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
