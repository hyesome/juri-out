import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { GATE_COOKIE, gateToken } from "@/lib/gate";

export async function proxy(request: NextRequest) {
  // 1) 입장 코드 게이트 (ACCESS_CODE 가 비어 있으면 꺼짐)
  const code = process.env.ACCESS_CODE;
  const path = request.nextUrl.pathname;
  // 입장 코드 없이 열리는 곳: 입장 화면, 로그인 콜백, 개인정보처리방침(구글 OAuth 심사용)
  const open = path === "/enter" || path === "/privacy" || path.startsWith("/api/enter") || path.startsWith("/auth/");
  if (code && !open) {
    const cookie = request.cookies.get(GATE_COOKIE)?.value;
    if (!cookie || cookie !== (await gateToken(code))) {
      if (path.startsWith("/api/")) return NextResponse.json({ error: "입장 코드가 필요합니다." }, { status: 401 });
      const url = request.nextUrl.clone();
      url.pathname = "/enter";
      url.search = `?next=${encodeURIComponent(path)}`;
      return NextResponse.redirect(url);
    }
  }

  // 2) 구글 로그인 세션 쿠키 새로 고침 (@supabase/ssr 권장 방식)
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key && request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getClaims();
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
