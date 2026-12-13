import { NextResponse } from "next/server";
import { authClient } from "@/lib/auth-server";

// 구글 로그인 후 돌아오는 주소. Supabase 가 준 code 를 세션 쿠키로 바꿉니다.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
  if (code) {
    const { error } = await (await authClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL(`/sign/write?login=failed`, url.origin));
}
