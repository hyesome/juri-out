import { NextResponse, type NextRequest } from "next/server";
import { DEVICE_COOKIE, DEVICE_MAX_AGE, NICK_COOKIE } from "@/lib/device";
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

  // 2) 닉네임이 없으면 첫 화면으로 닉네임부터 받음 (페이지 요청만)
  const skipNick = open || path === "/nickname" || path.startsWith("/api/") || /\.[a-z0-9]+$/i.test(path);
  if (!skipNick && !request.cookies.get(NICK_COOKIE)?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/nickname";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return withDevice(request, NextResponse.redirect(url));
  }

  // 3) 기기별 익명 ID: 없으면 만들어 둠 (작성자 구분용, 개인 정보 아님)
  if (request.cookies.get(DEVICE_COOKIE)) return NextResponse.next();
  const id = crypto.randomUUID();
  request.cookies.set(DEVICE_COOKIE, id);
  return withDevice(request, NextResponse.next({ request }), id);
}

/** 기기 ID 쿠키가 없으면 응답에 붙여 줌 */
function withDevice(request: NextRequest, response: NextResponse, id?: string) {
  const value = id ?? (request.cookies.get(DEVICE_COOKIE) ? null : crypto.randomUUID());
  if (!value) return response;
  response.cookies.set(DEVICE_COOKIE, value, {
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
