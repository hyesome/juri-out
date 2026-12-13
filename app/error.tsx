"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page" style={{ paddingTop: 80 }}>
      <span className="stamp big">접수 지연</span>
      <h1 className="display" style={{ fontSize: 32, margin: "18px 0 10px" }}>잠시 문제가 생겼어요</h1>
      <p className="muted" style={{ lineHeight: 1.6 }}>
        서명부를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
        <br />
        (관리자: Supabase 환경 변수와 schema.sql 실행 여부를 확인하세요.)
      </p>
      <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
        <button className="btn" onClick={reset}>다시 시도</button>
        <Link href="/" className="btn ghost">본부로</Link>
      </div>
    </main>
  );
}
