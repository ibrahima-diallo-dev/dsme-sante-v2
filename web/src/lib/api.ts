import type {
  HealthResponse,
  ModelsResponse,
  OverviewResponse,
  PredictRequest,
  PredictResponse,
} from "./types";

const BASE = "/api/backend";

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
      else if (body?.error) detail = String(body.error);
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>("/health");
}

export function getOverview(): Promise<OverviewResponse> {
  return fetchJson<OverviewResponse>("/overview");
}

export function getModels(): Promise<ModelsResponse> {
  return fetchJson<ModelsResponse>("/models");
}

export function postPredict(payload: PredictRequest): Promise<PredictResponse> {
  return fetchJson<PredictResponse>("/predict", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
