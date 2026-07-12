"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getBootstrapStatus, login, registerInitialUser } from "@/lib/api";
import { getProducts } from "@/lib/api/products";
import { getStoredAuthSession, setStoredAuthSession } from "@/lib/auth/session";

export default function LoginPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [isCheckingSetup, setIsCheckingSetup] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => searchParams.get("next") || "/dashboard", [searchParams]);

  useEffect(() => {
    if (getStoredAuthSession()?.token) {
      router.replace(nextPath);
    }
  }, [nextPath, router]);

  useEffect(() => {
    const reason = searchParams.get("reason");

    if (reason !== "session-expired") {
      return;
    }

    toast.error("Tu sesión venció. Volvé a ingresar para continuar.");
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;

    const loadBootstrapStatus = async () => {
      try {
        const status = await getBootstrapStatus();

        if (isMounted) {
          setRequiresSetup(status.requiresSetup);
        }
      } catch (error) {
        if (isMounted) {
          const message =
            error instanceof Error ? error.message : "No se pudo verificar la configuración inicial";
          toast.error(message);
        }
      } finally {
        if (isMounted) {
          setIsCheckingSetup(false);
        }
      }
    };

    void loadBootstrapStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email || !password || (requiresSetup && !name.trim())) {
      toast.error(
        requiresSetup
          ? "Nombre, email y contraseña son obligatorios"
          : "Email y contraseña son obligatorios",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const session = requiresSetup
        ? await registerInitialUser({ name: name.trim(), email, password })
        : await login({ email, password });

      setStoredAuthSession(session);

      // Warm product cache right after login so POS and product search can work offline.
      try {
        await getProducts();
      } catch {
        // Non-blocking by design: login should continue even if warmup fails.
      }

      toast.success(requiresSetup ? "Cuenta inicial creada" : "Bienvenido nuevamente");
      router.replace(nextPath);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo iniciar sesión";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-[520px]">
        <CardHeader className="items-center text-center">
          <div className="mb-2 w-full max-w-[300px]">
            <Image
              src="/amothi-logo-clean.jpeg"
              alt="Amothi Perfumería y Artículos de Limpieza"
              width={610}
              height={466}
              priority
              className="h-auto w-full rounded-[20px]"
            />
          </div>
          <CardDescription>
            {isCheckingSetup
              ? "Verificando estado"
              : requiresSetup
                ? "Configuración inicial"
                : "Acceso"}
          </CardDescription>
          <CardTitle className="text-3xl">
            {requiresSetup ? "Creá la cuenta administradora" : "Ingresá a Amothi"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            {requiresSetup ? (
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  placeholder="Tu nombre"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="vos@negocio.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting || isCheckingSetup}>
              {isCheckingSetup
                ? "Verificando..."
                : isSubmitting
                  ? requiresSetup
                    ? "Creando cuenta..."
                    : "Conectando..."
                  : requiresSetup
                    ? "Crear cuenta inicial"
                    : "Ingresar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
