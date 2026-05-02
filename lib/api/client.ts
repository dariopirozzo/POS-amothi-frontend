import {
  clearStoredAuthSession,
  getStoredAuthSession,
  normalizeAuthSession,
  setStoredAuthSession,
} from "@/lib/auth/session";

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function getErrorMessage(path: string, status: number, errorBody: unknown) {
  if (typeof errorBody === "object" && errorBody !== null && "message" in errorBody) {
    const message = (errorBody as { message?: unknown }).message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (typeof errorBody === "string" && errorBody.trim()) {
    return errorBody;
  }

  return `API request failed (${status}) for ${path}`;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  auth?: boolean;
  headers?: HeadersInit;
  timeoutMs?: number;
};

type BackendRefreshResponse = {
  token?: string;
  accessToken?: string;
  user?: {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    role?: "admin" | "employee";
    businessId?: string;
    createdAt?: string;
  };
};

let refreshSessionPromise: Promise<boolean> | null = null;

export function getApiBaseUrl() {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL no está configurada");
  }

  return baseUrl;
}

function getErrorText(errorBody: unknown) {
  if (typeof errorBody === "string") {
    return errorBody.toLowerCase();
  }

  if (typeof errorBody === "object" && errorBody !== null && "message" in errorBody) {
    const message = (errorBody as { message?: unknown }).message;

    if (typeof message === "string") {
      return message.toLowerCase();
    }
  }

  return "";
}

function shouldTryTokenRefresh(status: number, errorBody: unknown) {
  if (status === 401) {
    return true;
  }

  if (status !== 400) {
    return false;
  }

  const errorText = getErrorText(errorBody);

  return (
    errorText.includes("token") ||
    errorText.includes("jwt") ||
    errorText.includes("expired") ||
    errorText.includes("expirad") ||
    errorText.includes("unauthorized") ||
    errorText.includes("sesion")
  );
}

async function tryRefreshSession(baseUrl: string) {
  if (refreshSessionPromise) {
    return refreshSessionPromise;
  }

  refreshSessionPromise = (async () => {
    try {
      const normalizedBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      const refreshCandidates = ["/auth/refresh", "/auth/refresh-token"];

      for (const path of refreshCandidates) {
        const response = await fetch(`${normalizedBase}${path}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          continue;
        }

        let payload: BackendRefreshResponse | null = null;

        try {
          payload = (await response.json()) as BackendRefreshResponse;
        } catch {
          payload = null;
        }

        const token = payload?.token ?? payload?.accessToken;
        const currentSession = getStoredAuthSession();

        if (!token || !currentSession) {
          continue;
        }

        const normalizedSession = normalizeAuthSession({
          token,
          user: payload?.user ?? currentSession.user,
        });
        setStoredAuthSession(normalizedSession);
        return true;
      }
    } catch {
      return false;
    } finally {
      refreshSessionPromise = null;
    }

    return false;
  })();

  return refreshSessionPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return apiRequestInternal<T>(path, options, false);
}

async function apiRequestInternal<T>(
  path: string,
  options: RequestOptions,
  hasRetriedAfterRefresh: boolean,
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${normalizedBase}${normalizedPath}`;

  const authSession = options.auth === false ? null : getStoredAuthSession();
  const timeoutMs = options.timeoutMs ?? 15000;
  const timeoutController = new AbortController();
  const externalSignal = options.signal;
  const signal = externalSignal ?? timeoutController.signal;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  if (!externalSignal && timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      timeoutController.abort();
    }, timeoutMs);
  }
  const isFormData = options.body instanceof FormData;
  const headers = new Headers(options.headers);
  const requestBody: BodyInit | undefined =
    options.body == null
      ? undefined
      : isFormData
        ? (options.body as FormData)
        : JSON.stringify(options.body);

  if (!isFormData) {
    headers.set("Content-Type", "application/json");
  }

  if (authSession?.token) {
    headers.set("Authorization", `Bearer ${authSession.token}`);
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: requestBody,
      signal,
      cache: "no-store",
      credentials: "include",
    });
  } catch (error) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Network timeout");
    }

    throw error;
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }

  if (!response.ok) {
    let errorBody: unknown;

    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text();
    }

    if (
      options.auth !== false &&
      !hasRetriedAfterRefresh &&
      shouldTryTokenRefresh(response.status, errorBody)
    ) {
      const refreshed = await tryRefreshSession(baseUrl);

      if (refreshed) {
        return apiRequestInternal<T>(path, options, true);
      }

      clearStoredAuthSession();
    }

    throw new ApiError(getErrorMessage(path, response.status, errorBody), response.status, errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    return (await response.text()) as T;
  }

  return response.json() as Promise<T>;
}
