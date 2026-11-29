import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 정적 export(output: "export") — 빌드 시 파일로 만든다.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
