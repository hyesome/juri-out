/** 기기별 익명 ID 쿠키. 로그인 없이 "같은 기기에서 쓴 글"을 구분하는 데 씁니다. */
export const DEVICE_COOKIE = "juri_device";
export const DEVICE_MAX_AGE = 60 * 60 * 24 * 365;

/** 첫 방문 때 정하는 닉네임 쿠키 (서명인·조각 이름 기본값) */
export const NICK_COOKIE = "juri_nick";
export const NICK_MAX = 12;
