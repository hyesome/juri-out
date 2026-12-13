"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PASSWORD_MAX } from "@/lib/limits";
import styles from "./detail.module.css";

/** 글 수정·삭제 버튼. 비밀번호가 있는 글은 삭제할 때 비밀번호를 물어요. */
export default function OwnerActions({ id, needsPassword }: { id: number; needsPassword: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/signatures/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "지우지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    router.push("/sign");
    router.refresh();
  }

  if (!asking) {
    return (
      <div className={styles.owner}>
        <Link href={`/sign/${id}/edit`} className="btn ghost sm">
          수정
        </Link>
        <button type="button" className="btn ghost sm" onClick={() => setAsking(true)}>
          삭제
        </button>
      </div>
    );
  }

  return (
    <form className={styles.ownerForm} onSubmit={remove}>
      <p className={styles.ownerAsk}>이 글과 사진을 지울까요?</p>
      {needsPassword && (
        <input
          type="password"
          className="input"
          value={password}
          maxLength={PASSWORD_MAX}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="글 쓸 때 정한 비밀번호"
          autoComplete="current-password"
          autoFocus
          required
        />
      )}
      {error && <p className="error">{error}</p>}
      <div className={styles.owner}>
        <button type="button" className="btn ghost sm" onClick={() => { setAsking(false); setError(""); }} disabled={busy}>
          취소
        </button>
        <button className="btn sm" disabled={busy || (needsPassword && !password)}>
          {busy ? "지우는 중…" : "삭제"}
        </button>
      </div>
    </form>
  );
}
