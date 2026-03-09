"use client";

import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCashStatus,
  useCloseCashRegister,
  useOpenCashRegister,
} from "@/lib/hooks/use-cash-register";
import { formatCurrency } from "@/lib/utils";

export default function CashRegisterPage() {
  const { data, isLoading } = useCashStatus();
  const openCash = useOpenCashRegister();
  const closeCash = useCloseCashRegister();
  const [actualCash, setActualCash] = useState(0);

  const handleOpen = async () => {
    try {
      await openCash.mutateAsync();
      toast.success("Cash register opened");
    } catch {
      toast.error("Could not open cash register");
    }
  };

  const handleClose = async () => {
    try {
      await closeCash.mutateAsync(actualCash);
      toast.success("Cash register closed");
    } catch {
      toast.error("Could not close cash register");
    }
  };

  return (
    <AppShell title="Cash Register" subtitle="Open and close control">
      {isLoading ? (
        <Skeleton className="h-60 max-w-xl" />
      ) : (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Daily cash balance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-slate-500">Expected cash</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatCurrency(data?.expectedCash ?? 0)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-slate-500">Actual cash</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatCurrency(data?.actualCash ?? 0)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-slate-500">Difference</p>
                <p
                  className={`mt-2 font-semibold ${
                    (data?.difference ?? 0) >= 0 ? "text-[#27AE60]" : "text-red-600"
                  }`}
                >
                  {formatCurrency(data?.difference ?? 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleOpen} disabled={openCash.isPending || data?.isOpen}>
                Open cash
              </Button>
              <Button
                variant="secondary"
                onClick={handleClose}
                disabled={closeCash.isPending || !data?.isOpen}
              >
                Close cash
              </Button>
            </div>

            <div className="space-y-2">
              <label htmlFor="actual-cash" className="text-sm font-medium text-slate-700">
                Actual cash
              </label>
              <Input
                id="actual-cash"
                type="number"
                min="0"
                step="0.01"
                value={actualCash}
                onChange={(event) => setActualCash(Number(event.target.value))}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
