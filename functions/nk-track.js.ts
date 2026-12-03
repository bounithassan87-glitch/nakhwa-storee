// GET /nk-track.js — the shared tracker, with the pixel configuration in front.
//
// The file itself stays a static asset (dist/nk-track.js). This function serves
// it with one line prepended, `window.__NK_TRACKING = {...}`, built from
// Settings → Pixel, so pixel ids can change from the admin without editing or
// redeploying any landing page. nk-track.js falls back to the original store
// pixel when that line is absent — which is also what happens if anything here
// fails: the plain file is served and tracking carries on as before.
import type { AppFunction } from "./_lib/context";
import { resolveDatabaseUrl } from "./_lib/env";
import { getPrisma } from "./_lib/db";
import { loadTrackingConfig, publicTrackingConfig } from "./_lib/trackingConfig";

interface AssetsBinding {
  ASSETS?: { fetch: (input: Request | URL | string) => Promise<Response> };
}

const HEADERS: Record<string, string> = {
  "content-type": "application/javascript; charset=utf-8",
  // Included by storefronts on other domains — see the note in dist/_headers.
  "cross-origin-resource-policy": "cross-origin",
  "access-control-allow-origin": "*",
  "x-content-type-options": "nosniff",
  // Short: a pixel change in the admin should reach pages within minutes.
  "cache-control": "public, max-age=60",
};

export const onRequest: AppFunction = async (ctx) => {
  if (ctx.request.method !== "GET" && ctx.request.method !== "HEAD") {
    return new Response("method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }

  const assets = (ctx.env as unknown as AssetsBinding).ASSETS;
  if (!assets) return new Response("not found", { status: 404 });

  const url = new URL(ctx.request.url);
  const asset = await assets.fetch(new URL("/nk-track.js", url.origin));
  if (!asset.ok) return asset;
  const source = await asset.text();

  let prefix = "";
  try {
    const dbUrl = resolveDatabaseUrl(ctx.env);
    const config = await loadTrackingConfig(dbUrl ? getPrisma(dbUrl) : null);
    // JSON is valid JS; `<` is escaped so the value can never close a tag if the
    // file is ever inlined into HTML.
    const json = JSON.stringify(publicTrackingConfig(config)).replace(/</g, "\\u003c");
    prefix = `window.__NK_TRACKING=${json};\n`;
  } catch {
    // Serve the tracker as it is; it knows the default pixel.
  }

  return new Response(ctx.request.method === "HEAD" ? null : prefix + source, { status: 200, headers: HEADERS });
};
