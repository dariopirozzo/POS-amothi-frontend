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

type JwtClaims = {
  exp?: number;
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

function readJwtClaims(token: string): JwtClaims | null {
  const payload = token.split(".")[1];

  if (!payload) {
    return null;
  }

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(window.atob(padded)) as JwtClaims;
  } catch {
    return null;
  }
}

export function isAuthTokenExpired(token: string, nowMs = Date.now()) {
  if (!isBrowser()) {
    return false;
  }

  const claims = readJwtClaims(token);
  return typeof claims?.exp === "number" && claims.exp * 1000 <= nowMs;
}

export function getAuthTokenExpirationMs(token: string) {
  if (!isBrowser()) {
    return null;
  }

  const expiration = readJwtClaims(token)?.exp;
  return typeof expiration === "number" ? expiration * 1000 : null;
}

export function normalizeAuthUser(user: BackendAuthUser): AuthUser {
  return {
    id: user.id ?? user._id ?? "",
    name: user.name ?? "",
    email: user.email ?? "",
    role: user.role ?? "employee",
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

  const legacy = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (legacy && !window.sessionStorage.getItem(AUTH_STORAGE_KEY)) {
    window.sessionStorage.setItem(AUTH_STORAGE_KEY, legacy);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }
  const rawSession = window.sessionStorage.getItem(AUTH_STORAGE_KEY);

  if (!rawSession) {
    return null;
  }

  try {
    const session = JSON.parse(rawSession) as AuthSession;

    if (!session?.token || isAuthTokenExpired(session.token)) {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
      emitAuthSessionChange();
      return null;
    }

    return session;
  } catch {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function setStoredAuthSession(session: AuthSession) {
  if (!isBrowser()) {
    return;
  }

  window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  emitAuthSessionChange();
}

export function clearStoredAuthSession() {
  if (!isBrowser()) {
    return;
  }

  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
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
