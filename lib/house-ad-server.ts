// 하우스 배너 서버 처리 — 표준 Request/Response 만 쓴다. Cloudflare Pages Functions(functions/api/*)가 감싼다.
// PLATFORM_KEY 는 서버에서만 쓰고 응답·로그에 넣지 않는다.

import { HOUSE_AD_SLOT, isSameOriginRequest, parseAdEvent, parseCampaigns, type HouseAd } from "./house-ad";

export type PlatformEnv = {
  PLATFORM_URL?: string;
  PLATFORM_KEY?: string;
};

const TIMEOUT_MS = 3000;

function platformBase(env: PlatformEnv): { base: string; key: string } | null {
  const base = env.PLATFORM_URL;
  const key = env.PLATFORM_KEY;
  if (!base || !key) return null;
  return { base: base.replace(/\/+$/, ""), key };
}

/** 플랫폼 광고 설정 조회. ok=false 는 실패(캐시하지 않음). fail-open: 실패해도 빈 목록. */
export async function loadCampaigns(env: PlatformEnv): Promise<{ ok: boolean; campaigns: HouseAd[] }> {
  const p = platformBase(env);
  if (!p) return { ok: true, campaigns: [] };
  try {
    const res = await fetch(`${p.base}/v1/ads/${HOUSE_AD_SLOT}`, {
      headers: { Authorization: `Bearer ${p.key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[house-ad] platform ads fetch failed: HTTP ${res.status}`);
      return { ok: false, campaigns: [] };
    }
    return { ok: true, campaigns: parseCampaigns(await res.json()) };
  } catch (err) {
    console.error(`[house-ad] platform ads fetch error: ${err instanceof Error ? err.name : "unknown"}`);
    return { ok: false, campaigns: [] };
  }
}

// 클라이언트 노출·클릭 → 플랫폼 /v1/events 중계. 타 출처 403, 입력 형식 오류 400, 플랫폼 실패는 204 로 숨긴다(서버 로그만).
export async function relayAdEvent(request: Request, env: PlatformEnv): Promise<Response> {
  const sameOrigin = isSameOriginRequest({
    secFetchSite: request.headers.get("sec-fetch-site"),
    origin: request.headers.get("origin"),
    host: request.headers.get("host") ?? new URL(request.url).host,
  });
  if (!sameOrigin) return new Response(null, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const ev = parseAdEvent(body);
  if (!ev) return new Response(null, { status: 400 });

  const p = platformBase(env);
  if (!p) return new Response(null, { status: 204 });

  try {
    const res = await fetch(`${p.base}/v1/events`, {
      method: "POST",
      headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: `${ev.type}:${ev.viewId}:${ev.campaignId}`,
        service: "yeokgeom",
        zone: "service",
        type: ev.type,
        occurred_at: new Date().toISOString(),
        payload: { slot: ev.slot, campaign_id: ev.campaignId },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error(`[ad-event] platform event relay failed: HTTP ${res.status}`);
  } catch (err) {
    console.error(`[ad-event] platform event relay error: ${err instanceof Error ? err.name : "unknown"}`);
  }
  return new Response(null, { status: 204 });
}
