import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 서맨틀 정답 데이터는 서버에서만 읽습니다 (브라우저로 보내지 않음)
  outputFileTracingIncludes: { "/api/semantle": ["./data/semantle/**/*"] },
  async headers() {
    // 검색엔진에 노출되지 않도록 모든 페이지에 noindex 헤더를 붙입니다.
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
