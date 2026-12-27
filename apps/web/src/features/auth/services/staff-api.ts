import { authApi } from "@/features/auth/services/auth-api";
import { AuthApiError, type HttpMethod } from "@/features/auth/services/auth-client";

/*
 * The one HTTP client for femxo-backend's admin routes. It rides on the auth
 * client, so every call carries the in-memory access token, refreshes once on
 * a 401, and fails with AuthApiError({ code, status }) taken from the API's
 * `{ error: { code, message } }` body.
 */

type Query = Record<string, string | number | boolean | undefined | null>;

export function withQuery(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

const call = <T>(method: HttpMethod, path: string, body?: unknown, headers?: Record<string, string>) =>
  authApi.request<T>(method, path, body, headers);

/** A fresh key per user action (the backend wants 8 to 100 letters, digits, - or _). */
export const idempotencyKey = () => `adm-${crypto.randomUUID()}`;

export const api = {
  get: <T>(path: string, query?: Query) => call<T>("GET", withQuery(path, query)),
  /** A text answer, such as a CSV export. */
  text: (path: string, query?: Query) => call<string>("GET", withQuery(path, query)),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => call<T>("POST", path, body ?? {}, headers),
  put: <T>(path: string, body?: unknown) => call<T>("PUT", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => call<T>("PATCH", path, body),
  delete: <T = void>(path: string) => call<T>("DELETE", path),
};

/** True when the write may have happened: no answer came back, or a server/gateway failure instead of a refusal. */
export const isUnanswered = (error: unknown) =>
  error instanceof AuthApiError && (error.status === undefined || error.status < 400 || error.status >= 500);

/** `message` plus what became of the write, without claiming "nothing was changed" when nobody knows. */
export const withOutcome = (message: string, error: unknown) =>
  `${message.replace(/\.$/, "")}. ${isUnanswered(error) ? "It may still have been saved, so check before trying again." : "Nothing was changed."}`;

const RETRY_WINDOW_MS = 5 * 60_000;
const unanswered = new Map<string, { key: string; at: number }>();

/**
 * Sends a write with an idempotency key that a retry reuses: after an unanswered attempt, the same `request` text within
 * the window gets the same key, so the backend replays its first answer instead of moving stock or money twice.
 * shortcut: a deliberate identical write within 5 minutes of an unanswered one is taken for its retry; key per form if that ever matters.
 */
export async function once<T>(request: string, send: (key: string) => Promise<T>): Promise<T> {
  const earlier = unanswered.get(request);
  const key = earlier && Date.now() - earlier.at < RETRY_WINDOW_MS ? earlier.key : idempotencyKey();
  try {
    const result = await send(key);
    unanswered.delete(request);
    return result;
  } catch (error) {
    if (isUnanswered(error)) unanswered.set(request, { key, at: Date.now() });
    else unanswered.delete(request);
    throw error;
  }
}

/** `api.post` through `once`, with the key in the Idempotency-Key header. */
export const postOnce = <T>(path: string, body: unknown) =>
  once(`${path} ${JSON.stringify(body)}`, (key) => api.post<T>(path, body, { "Idempotency-Key": key }));
