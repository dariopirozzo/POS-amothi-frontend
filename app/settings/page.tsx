"use client";

import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export default function SettingsPage() {
  const [businessName, setBusinessName] = useState("My Store");
  const [taxRate, setTaxRate] = useState(21);

  return (
    <AppShell title="Settings" subtitle="Business and platform configuration">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Business information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="business-name">Business name</Label>
              <Input
                id="business-name"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" placeholder="123 Main St" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="owner">Owner email</Label>
              <Input id="owner" type="email" placeholder="owner@store.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashier">Add cashier</Label>
              <Input id="cashier" type="email" placeholder="cashier@store.com" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Taxes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="tax-rate">Tax rate (%)</Label>
              <Input
                id="tax-rate"
                type="number"
                min="0"
                step="0.1"
                value={taxRate}
                onChange={(event) => setTaxRate(Number(event.target.value))}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment methods</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="default-payment">Default method</Label>
              <Select id="default-payment" defaultValue="cash">
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="transfer">Transfer</option>
                <option value="mercadopago">MercadoPago</option>
              </Select>
            </div>
            <Button onClick={() => toast.success("Settings saved")}>Save changes</Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
