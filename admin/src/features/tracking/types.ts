export interface TrackingConfig {
  meta: { enabled: boolean; pixelId: string; testEventCode: string };
  tiktok: { enabled: boolean; pixelId: string };
  /** Per-product overrides, keyed by product slug. */
  products: Record<string, { metaPixelId: string; tiktokPixelId: string }>;
}

export interface CapiResultSnapshot {
  at: string;
  event: string;
  ok: boolean;
  status: number | null;
  skipped: string | null;
  detail: string | null;
}

export interface PixelStatRow {
  day: string;
  platform: string;
  pixelId: string;
  event: string;
  sent: number;
  failed: number;
}

export interface TrackingData {
  config: TrackingConfig;
  products: { slug: string; name: string }[];
  capi: {
    tokenConfigured: boolean;
    envTestEventCode: boolean;
    lastLead: CapiResultSnapshot | null;
    lastPurchase: CapiResultSnapshot | null;
  };
  stats: PixelStatRow[];
  statsDays: number;
}
