/** 입장 코드 쿠키. ACCESS_CODE 가 비어 있으면 게이트가 꺼집니다. */
export const GATE_COOKIE = "juri_gate";

export async function gateToken(code: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`juri-out:${code}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
