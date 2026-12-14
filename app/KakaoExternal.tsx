"use client";

import { useEffect } from "react";

/**
 * 카카오톡 인앱 브라우저는 이미지 저장(다운로드)을 막아 두어서,
 * 카톡에서 링크를 열면 한 번만 기본 브라우저(크롬·사파리)로 다시 엽니다.
 */
export default function KakaoExternal() {
  useEffect(() => {
    if (!/KAKAOTALK/i.test(navigator.userAgent)) return;
    if (sessionStorage.getItem("juri-kakao-out")) return; // 같은 탭에서 되풀이하지 않음
    sessionStorage.setItem("juri-kakao-out", "1");
    location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
  }, []);
  return null;
}
