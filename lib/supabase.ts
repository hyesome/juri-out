import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnv } from "./env";

let client: SupabaseClient | null = null;

/** 서버 전용 클라이언트. service_role 키를 쓰므로 클라이언트 컴포넌트에서 import 하면 안 됩니다. */
export function db(): SupabaseClient {
  if (!client) {
    client = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });
  }
  return client;
}

export const PHOTO_BUCKET = "photos";
export const FACE_BUCKET = "face-parts";
const SIGNED_URL_TTL = 60 * 60; // 1시간

export async function signUrls(bucket: string, paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await db().storage.from(bucket).createSignedUrls(paths, SIGNED_URL_TTL);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const d of data) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}
