import { NextResponse, type NextRequest } from "next/server";
import { DEVICE_COOKIE, DEVICE_MAX_AGE } from "@/lib/device";
import { GATE_COOKIE, gateToken } from "@/lib/gate";

export async function proxy(request: NextRequest) {
  // 1) 입장 코드 게이트 (ACCESS_CODE 가 비어 있으면 꺼짐)
  const code = process.env.ACCESS_CODE;
  const path = request.nextUrl.pathname;
  // 입장 코드 없이 열리는 곳: 입장 화면, 개인정보처리방침
  const open = path === "/enter" || path === "/privacy" || path.startsWith("/api/enter");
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

  // 2) 기기별 익명 ID: 없으면 만들어 둠 (작성자 구분용, 개인 정보 아님)
  if (request.cookies.get(DEVICE_COOKIE)) return NextResponse.next();
  const id = crypto.randomUUID();
  request.cookies.set(DEVICE_COOKIE, id);
  const response = NextResponse.next({ request });
  response.cookies.set(DEVICE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEVICE_MAX_AGE,
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
