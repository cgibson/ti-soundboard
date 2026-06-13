import type { ConfigResponse } from "./types";

export async function fetchConfig(): Promise<ConfigResponse> {
  const response = await fetch("/api/config");
  if (!response.ok) {
    throw new Error(`Failed to load config: ${response.status}`);
  }
  return response.json() as Promise<ConfigResponse>;
}

export async function reloadConfig(): Promise<ConfigResponse> {
  const response = await fetch("/api/reload", { method: "POST" });
  if (!response.ok) {
    const body = (await response.json()) as { detail?: string };
    throw new Error(body.detail ?? `Reload failed: ${response.status}`);
  }
  return response.json() as Promise<ConfigResponse>;
}
