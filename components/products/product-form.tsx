"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { CreateProductInput } from "@/lib/api";

type ProductFormProps = {
  onSubmit: (payload: CreateProductInput) => Promise<void>;
  isLoading?: boolean;
};

const INITIAL_VALUES: CreateProductInput = {
  name: "",
  barcode: "",
  price: 0,
  cost: 0,
  stock: 0,
  category: "general",
  supplier: "",
  minimumStock: 10,
  soldCount: 0,
};

export function ProductForm({ onSubmit, isLoading }: ProductFormProps) {
  const [values, setValues] = useState<CreateProductInput>(INITIAL_VALUES);

  const handleChange = <K extends keyof CreateProductInput>(
    key: K,
    value: CreateProductInput[K],
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(values);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Product</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              required
              value={values.name}
              onChange={(event) => handleChange("name", event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              required
              value={values.barcode}
              onChange={(event) => handleChange("barcode", event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              id="category"
              value={values.category}
              onChange={(event) => handleChange("category", event.target.value)}
            >
              <option value="general">General</option>
              <option value="beverages">Beverages</option>
              <option value="snacks">Snacks</option>
              <option value="cleaning">Cleaning</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input
              id="price"
              type="number"
              min="0"
              step="0.01"
              required
              value={values.price}
              onChange={(event) => handleChange("price", Number(event.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost">Cost</Label>
            <Input
              id="cost"
              type="number"
              min="0"
              step="0.01"
              required
              value={values.cost}
              onChange={(event) => handleChange("cost", Number(event.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">Stock</Label>
            <Input
              id="stock"
              type="number"
              min="0"
              required
              value={values.stock}
              onChange={(event) => handleChange("stock", Number(event.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="minimum-stock">Minimum stock</Label>
            <Input
              id="minimum-stock"
              type="number"
              min="0"
              value={values.minimumStock}
              onChange={(event) =>
                handleChange("minimumStock", Number(event.target.value))
              }
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="supplier">Supplier</Label>
            <Input
              id="supplier"
              value={values.supplier}
              onChange={(event) => handleChange("supplier", event.target.value)}
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
