// GET /api/house-ad — Cloudflare Pages Function. 캠페인 목록을 엣지 캐시에 5분 둔다(성공한 응답만).
import { loadCampaigns, type PlatformEnv } from "../../lib/house-ad-server";

type Context = { request: Request; env: PlatformEnv; waitUntil(promise: Promise<unknown>): void };

const CACHE_TTL_S = 300;

export async function onRequestGet(context: Context): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(new URL("/api/house-ad", context.request.url).toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const { ok, campaigns } = await loadCampaigns(context.env);
  const res = Response.json(
    { campaigns },
    { headers: { "Cache-Control": ok ? `public, s-maxage=${CACHE_TTL_S}` : "no-store" } },
  );
  if (ok) context.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
