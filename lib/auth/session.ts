import type { AuthSession, AuthUser } from "@/lib/api/types";

export const AUTH_STORAGE_KEY = "amothi-auth-session";
export const AUTH_SESSION_EVENT = "amothi-auth-session-changed";

type BackendAuthUser = {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  role?: "admin" | "employee";
  businessId?: string;
  createdAt?: string;
};

type BackendAuthSession = {
  token: string;
  user: BackendAuthUser;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function emitAuthSessionChange() {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}

export function normalizeAuthUser(user: BackendAuthUser): AuthUser {
  return {
    id: user.id ?? user._id ?? "",
    name: user.name ?? "",
    email: user.email ?? "",
    role: user.role ?? "admin",
    businessId: user.businessId ?? "",
    createdAt: user.createdAt ?? new Date().toISOString(),
  };
}

export function normalizeAuthSession(session: BackendAuthSession): AuthSession {
  return {
    token: session.token,
    user: normalizeAuthUser(session.user),
  };
}

export function getStoredAuthSession() {
  if (!isBrowser()) {
    return null;
  }

  const rawSession = window.localStorage.getItem(AUTH_STORAGE_KEY);

  if (!rawSession) {
    return null;
  }

  try {
    return JSON.parse(rawSession) as AuthSession;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function setStoredAuthSession(session: AuthSession) {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  emitAuthSessionChange();
}

export function clearStoredAuthSession() {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  emitAuthSessionChange();
}

export function subscribeToAuthSession(callback: () => void) {
  if (!isBrowser()) {
    return () => undefined;
  }

  window.addEventListener(AUTH_SESSION_EVENT, callback);

  return () => {
    window.removeEventListener(AUTH_SESSION_EVENT, callback);
  };
}
