import type { NextConfig } from "next";

// 정적 export → out/ 를 Cloudflare Pages 로 올린다. 서버 라우트(/api/*)는 functions/ (Pages Functions).
const nextConfig: NextConfig = {
  output: "export",
};

export default nextConfig;
