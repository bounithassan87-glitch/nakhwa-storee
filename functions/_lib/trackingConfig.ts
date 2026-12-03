// Pixel configuration, editable from the admin (Settings → Pixel).
//
// Stored as one JSON row in `Setting` under TRACKING_SETTING_KEY. When the row is
// missing or unreadable, the defaults below apply — and the default Meta pixel is
// the id that was hard-coded before this existed, so a fresh deploy tracks
// exactly as it always did until someone changes it on purpose.
//
// A product can have its own pixels. The browser (nk-track.js) and the server
// (Conversions API) resolve the pixel the same way, from the same config, by the
// landing page / product slug — which is what keeps the two copies of an event
// on the same pixel, so Meta can still deduplicate them by event_id.
import { z } from "zod";
import type { PrismaClient } from "@prisma/client";

export const TRACKING_SETTING_KEY = "tracking_config";

/** The pixel this store has always used. */
export const DEFAULT_META_PIXEL_ID = "2808695152828717";

export const META_PIXEL_RE = /^\d{10,20}$/;
export const TIKTOK_PIXEL_RE = /^[A-Z0-9]{10,30}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

const metaId = z.string().trim().regex(META_PIXEL_RE);
const tiktokId = z.string().trim().toUpperCase().regex(TIKTOK_PIXEL_RE);

export const trackingConfigSchema = z.object({
  meta: z.object({
    enabled: z.boolean(),
    pixelId: metaId,
    /** Events Manager → Test events. Empty in normal operation. */
    testEventCode: z.string().trim().max(40).regex(/^[A-Za-z0-9_-]*$/).default(""),
  }),
  tiktok: z.object({
    enabled: z.boolean(),
    pixelId: z.union([tiktokId, z.literal("")]).default(""),
  }),
  /** Per-product overrides, keyed by product / landing-page slug. */
  products: z
    .record(
      z.string().regex(SLUG_RE),
      z.object({
        metaPixelId: z.union([metaId, z.literal("")]).default(""),
        tiktokPixelId: z.union([tiktokId, z.literal("")]).default(""),
      }),
    )
    .default({}),
});

export type TrackingConfig = z.infer<typeof trackingConfigSchema>;

export function defaultTrackingConfig(): TrackingConfig {
  return {
    meta: { enabled: true, pixelId: DEFAULT_META_PIXEL_ID, testEventCode: "" },
    tiktok: { enabled: false, pixelId: "" },
    products: {},
  };
}

/** Parse a stored value. Anything unreadable falls back to the defaults. */
export function parseTrackingConfig(raw: string | null | undefined): TrackingConfig {
  if (!raw) return defaultTrackingConfig();
  try {
    const parsed = trackingConfigSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaultTrackingConfig();
  } catch {
    return defaultTrackingConfig();
  }
}

// One read per isolate per minute: every page view needs the config, and it
// changes a few times a year. An admin save clears the cache in that isolate;
// others pick the change up within CACHE_MS.
const CACHE_MS = 60_000;
let cache: { at: number; value: TrackingConfig } | null = null;

export function clearTrackingConfigCache(): void {
  cache = null;
}

/** Never throws: a database problem means "track with the defaults", not "break the page". */
export async function loadTrackingConfig(prisma: PrismaClient | null): Promise<TrackingConfig> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  if (!prisma) return defaultTrackingConfig();
  try {
    const row = await prisma.setting.findUnique({ where: { key: TRACKING_SETTING_KEY } });
    const value = parseTrackingConfig(row?.value);
    cache = { at: Date.now(), value };
    return value;
  } catch {
    return cache?.value ?? defaultTrackingConfig();
  }
}

export interface ResolvedPixels {
  /** Null when Meta tracking is switched off. */
  meta: string | null;
  tiktok: string | null;
}

/** Which pixels a page / product reports to. A product override wins over the store pixel. */
export function resolvePixels(cfg: TrackingConfig, slug: string | null | undefined): ResolvedPixels {
  const own = slug ? cfg.products[slug] : undefined;
  return {
    meta: cfg.meta.enabled ? own?.metaPixelId || cfg.meta.pixelId : null,
    tiktok: cfg.tiktok.enabled ? own?.tiktokPixelId || cfg.tiktok.pixelId || null : null,
  };
}

/**
 * What the browser is given. Pixel ids are public by nature (they are in every
 * page's network traffic); the test event code is not sent — it only ever
 * applies to the server copy.
 */
export function publicTrackingConfig(cfg: TrackingConfig) {
  const pages: Record<string, { meta?: string; tiktok?: string }> = {};
  for (const [slug, p] of Object.entries(cfg.products)) {
    const entry: { meta?: string; tiktok?: string } = {};
    if (p.metaPixelId) entry.meta = p.metaPixelId;
    if (p.tiktokPixelId) entry.tiktok = p.tiktokPixelId;
    if (entry.meta || entry.tiktok) pages[slug] = entry;
  }
  return {
    meta: cfg.meta.enabled ? cfg.meta.pixelId : null,
    tiktok: cfg.tiktok.enabled && cfg.tiktok.pixelId ? cfg.tiktok.pixelId : null,
    metaEnabled: cfg.meta.enabled,
    tiktokEnabled: cfg.tiktok.enabled,
    pages,
  };
}

/**
 * Count one server-side delivery for the Pixel page. Fire-and-forget: a failed
 * counter must never affect the event or the order it belongs to.
 */
export async function recordPixelStat(
  prisma: PrismaClient | null,
  platform: "meta",
  pixelId: string,
  event: string,
  ok: boolean,
): Promise<void> {
  if (!prisma) return;
  try {
    const day = new Date().toISOString().slice(0, 10);
    const sent = ok ? 1 : 0;
    const failed = ok ? 0 : 1;
    await prisma.$executeRaw`
      INSERT INTO "PixelStat" ("id", "day", "platform", "pixel_id", "event", "sent", "failed", "updated_at")
      VALUES (${crypto.randomUUID()}, ${day}::date, ${platform}, ${pixelId}, ${event}, ${sent}, ${failed}, now())
      ON CONFLICT ("day", "platform", "pixel_id", "event")
      DO UPDATE SET "sent" = "PixelStat"."sent" + EXCLUDED."sent",
                    "failed" = "PixelStat"."failed" + EXCLUDED."failed",
                    "updated_at" = now()`;
  } catch {
    /* counters are best-effort */
  }
}
