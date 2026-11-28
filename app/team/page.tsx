"use client";

import { FormEvent, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { createEmployee, listTeamUsers, updateEmployee } from "@/lib/api/auth";
import { getStoredAuthSession } from "@/lib/auth/session";

export default function TeamPage() {
  const queryClient = useQueryClient();
  const [admin, setAdmin] = useState(false);
  useEffect(() => { setAdmin(getStoredAuthSession()?.user.role === "admin"); }, []);
  const users = useQuery({ queryKey: ["team-users"], queryFn: listTeamUsers, enabled: admin });
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await createEmployee({ name, email, password });
      setName(""); setEmail(""); setPassword("");
      await queryClient.invalidateQueries({ queryKey: ["team-users"] });
      toast.success("Cuenta de vendedor creada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear la cuenta");
    } finally { setBusy(false); }
  };

  return <AppShell title="Vendedores" subtitle="Cuentas individuales y acceso al POS">
    {!admin ? <p>No tenés permiso para administrar cuentas.</p> : <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={submit} className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Crear vendedor</h2>
        <div className="grid gap-3">
          <label>Nombre<input className="mt-1 w-full rounded-lg border p-2" value={name} onChange={event => setName(event.target.value)} required minLength={2} /></label>
          <label>Correo electrónico<input className="mt-1 w-full rounded-lg border p-2" type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label>
          <label>Contraseña inicial<input className="mt-1 w-full rounded-lg border p-2" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} /></label>
          <button className="rounded-lg bg-[var(--primary-strong)] px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={busy}>Crear cuenta</button>
        </div>
      </form>
      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Cuentas del negocio</h2>
        {users.isLoading ? <p>Cargando…</p> : null}
        {users.isError ? <p>No se pudieron cargar las cuentas.</p> : null}
        <ul className="space-y-3">
          {users.data?.map(user => <li key={user._id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <div><p className="font-semibold">{user.name} · {user.role === "admin" ? "Admin" : "Vendedor"}</p><p className="text-sm text-[var(--muted)]">{user.email}</p></div>
            {user.role === "employee" ? <button className="rounded-lg border px-3 py-1.5 text-sm" onClick={async () => {
              try { await updateEmployee(user._id, { active: !user.active }); await queryClient.invalidateQueries({ queryKey: ["team-users"] }); }
              catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo actualizar"); }
            }}>{user.active ? "Desactivar" : "Activar"}</button> : null}
          </li>)}
        </ul>
      </section>
    </div>}
  </AppShell>;
}
