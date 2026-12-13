"use client";

import { useEffect, useState } from "react";
import { NICK_MAX } from "@/lib/device";

export default function NicknameForm({ next, initial }: { next: string; initial: string }) {
  const [nickname, setNickname] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initial) setNickname(localStorage.getItem("juri-name") ?? "");
  }, [initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/nickname", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nickname }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    localStorage.setItem("juri-name", json.nickname);
    window.location.href = next;
  }

  return (
    <form onSubmit={submit}>
      <div className="card" style={{ padding: "16px 18px", marginBottom: 22, position: "relative" }}>
        <span className="stamp" style={{ position: "absolute", top: -12, right: 12, background: "var(--paper)" }}>촉구인증</span>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700 }} className="muted">퇴임 촉구 본부 출입증</p>
        <p className="display" style={{ margin: "6px 0 0", fontSize: 28, color: nickname.trim() ? "var(--ink)" : "#bbb", wordBreak: "break-all" }}>
          {nickname.trim() || "닉네임"} <span style={{ fontSize: 16, color: "var(--red)" }}>촉구인</span>
        </p>
      </div>
      <div className="field">
        <label htmlFor="nick">닉네임</label>
        <input id="nick" className="input" value={nickname} maxLength={NICK_MAX} onChange={(e) => setNickname(e.target.value)} placeholder="예: 홍길동, 홍길동(3기)" autoFocus />
        <span className="hint">누가 썼는지 바로 알 수 있게 실명이나 다들 아는 별명으로 적어 주세요.</span>
        <span className="hint" style={{ textAlign: "right" }}>{nickname.trim().length} / {NICK_MAX}자</span>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy || !nickname.trim()}>{initial ? "닉네임 바꾸기" : "본부 입장하기"}</button>
    </form>
  );
}
