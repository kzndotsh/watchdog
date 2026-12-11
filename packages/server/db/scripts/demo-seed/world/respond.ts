import type { WorldResponse } from "./types";

/** A 200 whose body is JSON, as the provider API sends it. */
export function jsonOk(body: unknown, headers: Record<string, string> = {}) {
  return {
    status: 200,
    headers: { "content-type": "application/json", ...headers },
    body,
  } satisfies WorldResponse;
}

export function jsonStatus(status: number, body: unknown): WorldResponse {
  return {
    status,
    headers: { "content-type": "application/json" },
    body,
  };
}

export function redirectTo(status: number, location: string): WorldResponse {
  return { status, headers: { location } };
}
