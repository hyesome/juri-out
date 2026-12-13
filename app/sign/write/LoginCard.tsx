"use client";

import Link from "next/link";
import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth-browser";

export default function LoginCard({ failed }: { failed: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <main>
      <div className="topbar">
        <Link href="/sign">← 서명부로</Link>
        <span>촉구문 작성</span>
      </div>
      <div className="page">
        <h1 className="display" style={{ fontSize: 32, margin: "6px 0 18px" }}>
          서주리의 회장 퇴임을
          <br />
          <span style={{ color: "var(--red)" }}>촉구합니다!</span>
        </h1>
        <div className="card" style={{ padding: 20 }}>
          <span className="stamp big">본인 확인</span>
          <p style={{ lineHeight: 1.7, margin: "16px 0 18px", fontWeight: 500 }}>
            누가 촉구했는지 확인할 수 있도록 구글 계정으로 로그인한 뒤 서명할 수 있어요.
            <br />
            <span className="muted" style={{ fontSize: 13 }}>서명부에는 직접 적은 서명인 이름만 보이고, 이메일은 공개되지 않아요.</span>
          </p>
          {failed && <p className="error">로그인하지 못했어요. 다시 시도해 주세요.</p>}
          <button
            className="btn dark"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              signInWithGoogle("/sign/write").catch(() => setBusy(false));
            }}
          >
            <span style={{ background: "#fff", color: "#111", width: 26, height: 26, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: 16 }}>G</span>
            {busy ? "이동 중…" : "구글로 로그인"}
          </button>
        </div>
      </div>
    </main>
  );
}
