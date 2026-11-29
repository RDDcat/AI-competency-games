import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCampaigns, relayAdEvent } from "@/lib/house-ad-server";

const ENV = { PLATFORM_URL: "https://platform.test/", PLATFORM_KEY: "k" };
const CAMPAIGN = { id: 1, title: "t", body: "b", cta: "c", target_url: "https://x.test", weight: 1 };
const EVENT = { type: "ad.click", slot: "yeokgeom-result", campaignId: 1, viewId: "abcdefgh" };

function eventRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://www.ai-interview-games.com/api/ad-event", {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": "same-origin", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("loadCampaigns", () => {
  it("환경변수가 없으면 플랫폼을 부르지 않고 빈 목록", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadCampaigns({})).toEqual({ ok: true, campaigns: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("슬롯 주소를 Bearer 로 부르고 캠페인을 추린다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ campaigns: [CAMPAIGN, { id: "bad" }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadCampaigns(ENV)).toEqual({ ok: true, campaigns: [CAMPAIGN] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://platform.test/v1/ads/yeokgeom-result");
    expect(init.headers.Authorization).toBe("Bearer k");
  });

  it("플랫폼 실패는 ok=false 빈 목록", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    expect(await loadCampaigns(ENV)).toEqual({ ok: false, campaigns: [] });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await loadCampaigns(ENV)).toEqual({ ok: false, campaigns: [] });
  });
});

describe("relayAdEvent", () => {
  it("타 출처는 403", async () => {
    const res = await relayAdEvent(eventRequest(EVENT, { "sec-fetch-site": "cross-site" }), ENV);
    expect(res.status).toBe(403);
  });

  it("형식 오류는 400", async () => {
    expect((await relayAdEvent(eventRequest("{"), ENV)).status).toBe(400);
    expect((await relayAdEvent(eventRequest({ ...EVENT, type: "x" }), ENV)).status).toBe(400);
  });

  it("정상 이벤트를 플랫폼으로 중계하고 204", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await relayAdEvent(eventRequest(EVENT), ENV);
    expect(res.status).toBe(204);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://platform.test/v1/events");
    expect(JSON.parse(init.body)).toMatchObject({
      event_id: "ad.click:abcdefgh:1",
      service: "yeokgeom",
      type: "ad.click",
      payload: { slot: "yeokgeom-result", campaign_id: 1 },
    });
  });

  it("환경변수가 없거나 플랫폼이 실패해도 204", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await relayAdEvent(eventRequest(EVENT), {})).status).toBe(204);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await relayAdEvent(eventRequest(EVENT), ENV)).status).toBe(204);
  });
});
