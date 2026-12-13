"use client";

import { useState } from "react";

export default function EnterForm({ next }: { next: string }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    if (res.ok) {
      window.location.href = next;
    } else {
      setError((await res.json().catch(() => ({}))).error ?? "다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="field">
        <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="입장 코드" autoFocus />
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy || !code.trim()}>입장하기</button>
    </form>
  );
}
