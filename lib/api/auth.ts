import { apiRequest } from "@/lib/api/client";
import type { LoginInput } from "@/lib/api/types";
import { normalizeAuthSession } from "@/lib/auth/session";

type BackendAuthResponse = {
  token: string;
  user: {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    role?: "admin" | "employee";
    businessId?: string;
    createdAt?: string;
  };
};

export async function login(payload: LoginInput) {
  const response = await apiRequest<BackendAuthResponse>("/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });

  return normalizeAuthSession(response);
}
