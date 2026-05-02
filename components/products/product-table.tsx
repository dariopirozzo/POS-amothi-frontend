"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Product } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

type ProductTableProps = {
  products: Product[];
  onDelete: (id: string) => void;
};

export function ProductTable({ products, onDelete }: ProductTableProps) {
  const categoryLabel = (category?: string) => {
    switch (category) {
      case "beverages":
        return "Bebidas";
      case "snacks":
        return "Snacks";
      case "cleaning":
        return "Limpieza";
      case "services":
        return "Servicios";
      default:
        return "General";
    }
  };

  return (
    <Card className="bg-white/95">
      <CardHeader className="pb-3">
        <CardTitle>Lista de productos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Código</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Costo</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Margen</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length ? products.map((product) => {
                const margin =
                  product.price > 0 ? ((product.price - product.cost) / product.price) * 100 : 0;
                const lowStock = product.stock < (product.minimumStock ?? 10);

                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-[var(--foreground)]">{product.name}</p>
                        <p className="text-xs text-[var(--muted)]">
                          {categoryLabel(product.category)}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {product.barcode ? (
                        <Badge variant="outline">{product.barcode}</Badge>
                      ) : (
                        <Badge variant="secondary">Ítem manual</Badge>
                      )}
                    </TableCell>
                    <TableCell>{formatCurrency(product.price)}</TableCell>
                    <TableCell>{formatCurrency(product.cost)}</TableCell>
                    <TableCell>
                      {lowStock ? (
                        <Badge variant="warning">{product.stock}</Badge>
                      ) : (
                        <Badge variant="default">{product.stock}</Badge>
                      )}
                    </TableCell>
                    <TableCell>{margin.toFixed(1)}%</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button asChild variant="outline" size="icon" aria-label="Editar producto">
                          <Link href={`/products/${product.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon"
                          aria-label="Eliminar producto"
                          onClick={() => onDelete(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }) : (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-[var(--muted)]">
                    No hay productos que coincidan con los filtros.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
