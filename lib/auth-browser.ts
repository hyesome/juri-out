"use client";

import { createBrowserClient } from "@supabase/ssr";

export function browserAuth() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}

export async function signInWithGoogle(next: string) {
  await browserAuth().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
}

export async function signOut() {
  await browserAuth().auth.signOut();
  window.location.reload();
}
