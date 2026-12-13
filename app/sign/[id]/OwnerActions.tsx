"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveEditPass } from "@/lib/edit-pass";
import { PASSWORD_MAX } from "@/lib/limits";
import styles from "./detail.module.css";

/** 수정 버튼. 비밀번호가 있는 글은 창을 띄워 비밀번호부터 확인해요. */
export default function OwnerActions({ id, needsPassword }: { id: number; needsPassword: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function start() {
    if (!needsPassword) return router.push(`/sign/${id}/edit`);
    setPassword("");
    setError("");
    setOpen(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/signatures/${id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    saveEditPass(id, password);
    router.push(`/sign/${id}/edit`);
  }

  return (
    <>
      <div className={styles.owner}>
        <button type="button" className="btn ghost sm" onClick={start}>
          수정·삭제
        </button>
      </div>
      {open && (
        <div className={styles.modalBack} onClick={() => !busy && setOpen(false)}>
          <form className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="pw-title" onSubmit={verify} onClick={(e) => e.stopPropagation()}>
            <h2 id="pw-title" className="display" style={{ fontSize: 22, margin: 0 }}>
              비밀번호 확인
            </h2>
            <p className="muted" style={{ fontSize: 14, margin: 0 }}>
              글 쓸 때 정한 비밀번호를 넣어 주세요.
            </p>
            <input
              type="password"
              className="input"
              value={password}
              maxLength={PASSWORD_MAX}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호"
              autoComplete="current-password"
              autoFocus
              required
            />
            {error && <p className="error" style={{ margin: 0 }}>{error}</p>}
            <div className={styles.modalBtns}>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)} disabled={busy}>
                취소
              </button>
              <button className="btn sm" disabled={busy || !password}>
                {busy ? "확인 중…" : "확인"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
