import { apiGet, apiPatch } from "@/lib/api";
import type { TrackingConfig, TrackingData } from "./types";

export function fetchTracking(signal?: AbortSignal): Promise<{ ok: true; data: TrackingData }> {
  return apiGet("/api/admin/tracking", signal);
}

export function saveTracking(config: TrackingConfig): Promise<{ ok: true; data: { config: TrackingConfig } }> {
  return apiPatch("/api/admin/tracking", config);
}

export const META_PIXEL_RE = /^\d{10,20}$/;
export const TIKTOK_PIXEL_RE = /^[A-Z0-9]{10,30}$/;
