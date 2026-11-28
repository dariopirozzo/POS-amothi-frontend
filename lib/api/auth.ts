import { apiRequest } from "@/lib/api/client";
import type { AuthBootstrapStatus, LoginInput, RegisterInput } from "@/lib/api/types";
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

export async function getBootstrapStatus() {
  return apiRequest<AuthBootstrapStatus>("/auth/bootstrap-status", {
    auth: false,
  });
}

export async function registerInitialUser(payload: RegisterInput) {
  const response = await apiRequest<BackendAuthResponse>("/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });

  return normalizeAuthSession(response);
}

export type TeamUser = { _id: string; name: string; email: string; role: "admin" | "employee"; active: boolean; createdAt: string };

export function listTeamUsers() {
  return apiRequest<TeamUser[]>("/auth/users");
}

export function createEmployee(payload: RegisterInput) {
  return apiRequest<TeamUser>("/auth/users", { method: "POST", body: payload });
}

export function updateEmployee(id: string, payload: { name?: string; active?: boolean; password?: string }) {
  return apiRequest<TeamUser>(`/auth/users/${id}`, { method: "PATCH", body: payload });
}
