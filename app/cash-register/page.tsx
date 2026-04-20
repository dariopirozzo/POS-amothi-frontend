"use client";

import { useMemo, useState } from "react";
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
  useCashRegisterClosureDetail,
  useCashRegisterClosures,
  useCashRegisterOverview,
  useCloseCashRegister,
  useOpenCashRegister,
} from "@/lib/hooks/use-cash-register";
import { deliverCashRegisterClosureReceipt } from "@/lib/printing/cash-register-closure-receipt";
import { formatCurrency } from "@/lib/utils";

const PAYMENT_LABELS = {
  cash: "Efectivo",
  transfer: "Transferencia",
  credit_card: "Tarjeta de crédito",
  debit_card: "Tarjeta de débito",
} as const;

function formatDateTime(value: string | null) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function CashRegisterPage() {
  const { data, isLoading, isError } = useCashRegisterOverview();
  const { data: closures, isLoading: isLoadingClosures } = useCashRegisterClosures();
  const openCash = useOpenCashRegister();
  const closeCash = useCloseCashRegister();
  const [openingCash, setOpeningCash] = useState("0");
  const [actualCash, setActualCash] = useState("0");
  const [selectedClosureId, setSelectedClosureId] = useState<string | null>(null);
  const [isPrintingClosure, setIsPrintingClosure] = useState(false);
  const closureDetail = useCashRegisterClosureDetail(selectedClosureId);

  const paymentRows = useMemo(
    () =>
      data?.currentSessionSummary
        ? Object.entries(data.currentSessionSummary.paymentTotals).map(([method, amount]) => ({
            method,
            amount,
          }))
        : [],
    [data],
  );

  const handleOpen = async () => {
    try {
      await openCash.mutateAsync({ openingCash: Number(openingCash || 0) });
      setOpeningCash("0");
      toast.success("Caja abierta");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo abrir la caja";
      toast.error(message);
    }
  };

  const handleClose = async () => {
    if (!data?.currentSession) {
      toast.error("No hay una sesión de caja abierta");
      return;
    }

    try {
      const closed = await closeCash.mutateAsync({
        sessionId: data.currentSession.id,
        payload: { actualCash: Number(actualCash || 0) },
      });
      setActualCash("0");
      setSelectedClosureId(closed.id);
      toast.success("Caja cerrada y ticket preparado");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cerrar la caja";
      toast.error(message);
    }
  };

  const handlePrintClosure = async () => {
    if (!closureDetail.data) {
      toast.error("Todavía no se pudo cargar el cierre para imprimir.");
      return;
    }

    try {
      setIsPrintingClosure(true);
      const result = await deliverCashRegisterClosureReceipt(closureDetail.data);

      if (result.mode === "pdf") {
        toast.success("No se pudo abrir la impresión directa. Se descargó el cierre en PDF.");
        return;
      }

      toast.success("Se abrió el ticket de cierre para imprimir.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo preparar el cierre para imprimir.";
      toast.error(message);
    } finally {
      setIsPrintingClosure(false);
    }
  };

  return (
    <AppShell title="Caja" subtitle="Abrí, conciliá y cerrá el día con cierres imprimibles">
      <div className="space-y-4">
        {isLoading ? (
          <>
            <Skeleton className="h-64" />
            <Skeleton className="h-80" />
          </>
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Sesión actual</CardTitle>
                </CardHeader>
                <CardContent>
                  {data?.currentSession ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                          Total vendido
                        </p>
                        <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                          {formatCurrency(data.currentSession.salesTotal)}
                        </p>
                      </div>
                      <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                          Caja esperada
                        </p>
                        <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                          {formatCurrency(data.currentSession.expectedCash)}
                        </p>
                      </div>
                      <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                          Fondo inicial
                        </p>
                        <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                          {formatCurrency(data.currentSession.openingCash)}
                        </p>
                      </div>
                      <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                          Iniciada a las
                        </p>
                        <p className="mt-3 text-base font-semibold text-[var(--foreground)]">
                          {formatDateTime(data.currentSession.openedAt)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[22px] border border-dashed border-[var(--border)] bg-white/72 p-6 text-sm text-[var(--muted)]">
                      La caja se encuentra cerrada en este momento.
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Resumen de la sesión</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                        Ventas de la sesión
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                        {formatCurrency(data?.currentSessionSummary.salesTotal ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                        Transacciones
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                        {data?.currentSessionSummary.salesCount ?? 0}
                      </p>
                    </div>
                    <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                        Balance de caja
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                        {formatCurrency(data?.currentSessionSummary.expectedCash ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-[22px] border border-[var(--border)] bg-white/82 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                        Fondo inicial
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                        {formatCurrency(data?.currentSessionSummary.openingCash ?? 0)}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-[var(--muted)]">
                    Estas métricas se acumulan solo mientras la caja está abierta y se reinician al
                    cerrar la sesión.
                  </p>

                  <div className="rounded-[22px] border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold text-[var(--foreground)]">Totales por medio de pago</p>
                    <div className="mt-3 space-y-2 text-sm">
                      {paymentRows.map((entry) => (
                        <div key={entry.method} className="flex items-center justify-between">
                          <span className="text-[var(--muted)]">{PAYMENT_LABELS[entry.method as keyof typeof PAYMENT_LABELS]}</span>
                          <span>{formatCurrency(Number(entry.amount))}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>{data?.currentSession ? "Cerrar sesión actual" : "Abrir caja"}</CardTitle>
              </CardHeader>
              <CardContent>
                {data?.currentSession ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-2">
                      <label htmlFor="actual-cash" className="text-sm font-medium text-[var(--foreground)]">
                        Efectivo contado
                      </label>
                      <Input
                        id="actual-cash"
                        type="number"
                        min="0"
                        step="0.01"
                        value={actualCash}
                        onChange={(event) => setActualCash(event.target.value)}
                      />
                    </div>
                    <Button onClick={handleClose} disabled={closeCash.isPending}>
                      {closeCash.isPending ? "Cerrando..." : "Cerrar caja"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-2">
                      <label htmlFor="opening-cash" className="text-sm font-medium text-[var(--foreground)]">
                        Fondo inicial
                      </label>
                      <Input
                        id="opening-cash"
                        type="number"
                        min="0"
                        step="0.01"
                        value={openingCash}
                        onChange={(event) => setOpeningCash(event.target.value)}
                      />
                    </div>
                    <Button onClick={handleOpen} disabled={openCash.isPending}>
                      {openCash.isPending ? "Abriendo..." : "Abrir caja"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Cierres</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingClosures ? <Skeleton className="h-[320px]" /> : null}

                {!isLoadingClosures && closures?.length ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Sesión</TableHead>
                          <TableHead>Abierta</TableHead>
                          <TableHead>Cerrada</TableHead>
                          <TableHead>Total vendido</TableHead>
                          <TableHead>Caja esperada</TableHead>
                          <TableHead>Diferencia</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {closures.map((closure) => (
                          <TableRow
                            key={closure.id}
                            className="cursor-pointer"
                            onClick={() => setSelectedClosureId(closure.id)}
                          >
                            <TableCell>
                              <Badge variant="outline">#{closure.id.slice(0, 8)}</Badge>
                            </TableCell>
                            <TableCell>{formatDateTime(closure.openedAt)}</TableCell>
                            <TableCell>{formatDateTime(closure.closedAt)}</TableCell>
                            <TableCell>{formatCurrency(closure.salesTotal)}</TableCell>
                            <TableCell>{formatCurrency(closure.expectedCash)}</TableCell>
                            <TableCell>
                              <Badge variant={(closure.difference ?? 0) >= 0 ? "success" : "destructive"}>
                                {formatCurrency(closure.difference ?? 0)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : null}

                {!isLoadingClosures && !closures?.length ? (
                  <div className="rounded-[22px] border border-dashed border-[var(--border)] bg-white/72 p-6 text-sm text-[var(--muted)]">
                    Todavía no hay cierres de caja.
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {isError ? (
              <Card>
                <CardContent className="p-4 text-sm text-[var(--danger)]">
                  No se pudieron cargar los datos de caja.
                </CardContent>
              </Card>
            ) : null}
          </>
        )}
      </div>

      {selectedClosureId ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(28,39,39,0.32)] p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-[32px] border border-[var(--border)] bg-[rgba(248,251,248,0.96)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Detalle del cierre
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                  {selectedClosureId}
                </h3>
              </div>
              <Button variant="outline" onClick={() => setSelectedClosureId(null)}>
                Cerrar
              </Button>
            </div>

            {closureDetail.isLoading ? <Skeleton className="mt-6 h-[320px]" /> : null}

            {closureDetail.data ? (
              <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Resumen</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Abierta</span>
                      <span>{formatDateTime(closureDetail.data.openedAt)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Cerrada</span>
                      <span>{formatDateTime(closureDetail.data.closedAt)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Abierta por</span>
                      <span>{closureDetail.data.openedBy?.name || "-"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Cerrada por</span>
                      <span>{closureDetail.data.closedBy?.name || "-"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Total vendido</span>
                      <span>{formatCurrency(closureDetail.data.salesTotal)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Caja esperada</span>
                      <span>{formatCurrency(closureDetail.data.expectedCash)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted)]">Caja real</span>
                      <span>{formatCurrency(closureDetail.data.actualCash ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between font-semibold text-[var(--foreground)]">
                      <span>Diferencia</span>
                      <span>{formatCurrency(closureDetail.data.difference ?? 0)}</span>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Totales por medio de pago</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      {Object.entries(closureDetail.data.paymentTotals).map(([method, amount]) => (
                        <div key={method} className="flex items-center justify-between">
                          <span className="text-[var(--muted)]">{PAYMENT_LABELS[method as keyof typeof PAYMENT_LABELS]}</span>
                          <span>{formatCurrency(Number(amount))}</span>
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
                        {JSON.stringify(closureDetail.data.closureTicketPayload, null, 2)}
                      </pre>
                      <Button
                        className="w-full"
                        onClick={() => void handlePrintClosure()}
                        disabled={isPrintingClosure}
                      >
                        {isPrintingClosure ? "Preparando..." : "Imprimir cierre"}
                      </Button>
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
