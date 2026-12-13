/**
 * 한글 이름 → 로마자 (국어의 로마자 표기법을 글자 단위로 단순 적용)
 * Supabase 저장소 파일 이름은 영문·숫자만 쓸 수 있어서, 대시보드에서 누구 조각인지 바로 알아보도록 씁니다.
 *   홍길동 → honggildong, 서주리 → seojuri
 */
const CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

export function romanize(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) {
      const jong = c % 28;
      out += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[jong];
    } else if (/[a-z0-9]/i.test(ch)) out += ch.toLowerCase();
    else if (/[\s_-]/.test(ch)) out += "-";
  }
  return out.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "piece";
}
