const API_BASE = (process.env.NUITEE_BASE_URL || "https://api.liteapi.travel/v3.0").replace(/\/$/, "");

export class NuiteeError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function nuiteeRequest(path: string, init: RequestInit = {}) {
  const apiKey = process.env.NUITEE_API_KEY;
  if (!apiKey) throw new NuiteeError("NUITEE_API_KEY is not configured on the server.", 503);
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  });
  const text = await response.text();
  let data: unknown;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text.slice(0, 500) }; }
  if (!response.ok) {
    const message = typeof data === "object" && data && "message" in data && typeof data.message === "string"
      ? data.message : `Nuitee request failed (HTTP ${response.status}).`;
    throw new NuiteeError(message, response.status);
  }
  return data;
}

export function providerError(error: unknown) {
  if (error instanceof NuiteeError) {
    return { status: error.status === 503 ? "not_configured" : "error", httpStatus: error.status, message: error.message };
  }
  return { status: "error", httpStatus: 502, message: error instanceof Error ? error.message : "Supplier request failed." };
}
