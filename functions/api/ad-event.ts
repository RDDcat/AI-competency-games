// POST /api/ad-event — Cloudflare Pages Function. 노출·클릭을 플랫폼 /v1/events 로 중계한다.
import { relayAdEvent, type PlatformEnv } from "../../lib/house-ad-server";

type Context = { request: Request; env: PlatformEnv };

export async function onRequestPost(context: Context): Promise<Response> {
  return relayAdEvent(context.request, context.env);
}
