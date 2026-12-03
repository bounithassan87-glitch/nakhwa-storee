// GET /api/admin/tracking — pixel configuration, Conversions API health and the
//                            last 14 days of server-side deliveries.
// PATCH /api/admin/tracking — save the pixel configuration (manage_settings).
// Auth + CSRF + audit log are handled by the admin _middleware.
import type { AppFunction } from "../../../_lib/context";
import { resolveDatabaseUrl } from "../../../_lib/env";
import { getPrisma } from "../../../_lib/db";
import { json, log } from "../../../_lib/http";
import { roleCan } from "../_lib/permissions";
import {
  clearTrackingConfigCache,
  parseTrackingConfig,
  TRACKING_SETTING_KEY,
  trackingConfigSchema,
} from "../../../_lib/trackingConfig";

const STATS_DAYS = 14;

export const onRequest: AppFunction = async (ctx) => {
  if (ctx.request.method === "GET") return getTracking(ctx);
  if (ctx.request.method === "PATCH") return putTracking(ctx);
  return json({ ok: false, error: "method_not_allowed" }, 405, { allow: "GET, PATCH" });
};

function parseJson(v: string | undefined): unknown {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

const getTracking: AppFunction = async ({ env, data }) => {
  const reqId = data.reqId;
  if (!roleCan(data.admin?.role, "manage_settings")) return json({ ok: false, error: "forbidden" }, 403);
  const dbUrl = resolveDatabaseUrl(env);
  if (!dbUrl) return json({ ok: false, error: "database_not_configured" }, 503);
  const prisma = getPrisma(dbUrl);

  try {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (STATS_DAYS - 1));

    const [settings, products, stats] = await Promise.all([
      prisma.setting.findMany({
        where: { key: { in: [TRACKING_SETTING_KEY, "capi_last_result", "capi_purchase_result"] } },
      }),
      prisma.product.findMany({
        where: { status: { not: "ARCHIVED" } },
        select: { slug: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.pixelStat.findMany({ where: { day: { gte: since } }, orderBy: { day: "asc" } }),
    ]);
    const byKey = Object.fromEntries(settings.map((s) => [s.key, s.value]));

    return json({
      ok: true,
      data: {
        config: parseTrackingConfig(byKey[TRACKING_SETTING_KEY]),
        products,
        capi: {
          // Whether the secret exists — never its value.
          tokenConfigured: Boolean(env.META_ACCESS_TOKEN),
          envTestEventCode: Boolean(env.META_TEST_EVENT_CODE),
          lastLead: parseJson(byKey.capi_last_result),
          lastPurchase: parseJson(byKey.capi_purchase_result),
        },
        stats: stats.map((s) => ({
          day: s.day.toISOString().slice(0, 10),
          platform: s.platform,
          pixelId: s.pixelId,
          event: s.event,
          sent: s.sent,
          failed: s.failed,
        })),
        statsDays: STATS_DAYS,
      },
    });
  } catch (err) {
    log("error", { reqId, msg: "tracking_get_failed", error: err instanceof Error ? err.message : String(err) });
    return json({ ok: false, error: "server_error" }, 500);
  }
};

const putTracking: AppFunction = async ({ request, env, data }) => {
  const reqId = data.reqId;
  if (!roleCan(data.admin?.role, "manage_settings")) return json({ ok: false, error: "forbidden" }, 403);
  const dbUrl = resolveDatabaseUrl(env);
  if (!dbUrl) return json({ ok: false, error: "database_not_configured" }, 503);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  const parsed = trackingConfigSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: "validation_error", details: parsed.error.flatten() }, 422);
  }

  // Drop product rows that override nothing, so the stored config stays small.
  const config = parsed.data;
  for (const [slug, p] of Object.entries(config.products)) {
    if (!p.metaPixelId && !p.tiktokPixelId) delete config.products[slug];
  }
  if (config.tiktok.enabled && !config.tiktok.pixelId) {
    return json({ ok: false, error: "tiktok_pixel_required" }, 422);
  }

  const value = JSON.stringify(config);
  try {
    await getPrisma(dbUrl).setting.upsert({
      where: { key: TRACKING_SETTING_KEY },
      update: { value },
      create: { key: TRACKING_SETTING_KEY, value },
    });
    clearTrackingConfigCache();
    log("info", { reqId, msg: "tracking_config_saved", actor: data.admin?.email });
    return json({ ok: true, data: { config } });
  } catch (err) {
    log("error", { reqId, msg: "tracking_put_failed", error: err instanceof Error ? err.message : String(err) });
    return json({ ok: false, error: "server_error" }, 500);
  }
};
