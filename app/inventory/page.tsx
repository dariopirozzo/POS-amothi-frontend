"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useInventory } from "@/lib/hooks/use-inventory";

export default function InventoryPage() {
  const { data, isLoading, isError } = useInventory();

  return (
    <AppShell title="Inventory" subtitle="Current stock levels and alerts">
      {isLoading ? <Skeleton className="h-80" /> : null}

      {data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Minimum stock</TableHead>
                  <TableHead>Supplier</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((item) => {
                  const isLow = item.stock <= item.minimumStock;

                  return (
                    <TableRow
                      key={item.id}
                      className={isLow ? "bg-[#F2C94C]/10 hover:bg-[#F2C94C]/20" : undefined}
                    >
                      <TableCell className="font-medium">{item.product}</TableCell>
                      <TableCell>
                        {isLow ? (
                          <Badge variant="warning">{item.stock}</Badge>
                        ) : (
                          item.stock
                        )}
                      </TableCell>
                      <TableCell>{item.minimumStock}</TableCell>
                      <TableCell>{item.supplier}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      {isError ? (
        <Card>
          <CardContent className="p-4 text-sm text-red-600">
            Could not fetch inventory data.
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
