import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";

/** 로그인 쿠키를 읽는 서버용 클라이언트 (공개 키 사용, 권한은 RLS 로 막혀 있음) */
export async function authClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없음 → proxy.ts 가 세션을 새로 고칩니다
        }
      },
    },
  });
}

/** 구글 로그인한 사용자 (Auth 서버로 검증). 없으면 null */
export async function currentUser(): Promise<User | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const { data } = await (await authClient()).auth.getUser();
  return data.user ?? null;
}

export function displayName(user: User): string {
  const m = user.user_metadata ?? {};
  return String(m.full_name || m.name || user.email?.split("@")[0] || "").slice(0, 30);
}
