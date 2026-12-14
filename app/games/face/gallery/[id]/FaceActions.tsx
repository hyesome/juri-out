"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "../gallery.module.css";

/** 웃겨요(♥) 버튼: 누르면 바로 반영하고, 실패하면 되돌려요 */
export function LikeButton({ id, liked: initLiked, likes: initLikes }: { id: number; liked: boolean; likes: number }) {
  const [liked, setLiked] = useState(initLiked);
  const [likes, setLikes] = useState(initLikes);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !liked;
    setBusy(true);
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    const res = await fetch(`/api/faces/${id}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ like: next }),
    }).catch(() => null);
    const json = res?.ok ? await res.json().catch(() => null) : null;
    if (json) {
      setLiked(json.liked);
      setLikes(json.likes);
    } else {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
    setBusy(false);
  }

  return (
    <button type="button" className={`${styles.like} ${liked ? styles.on : ""}`} onClick={toggle} aria-pressed={liked}>
      ♥ 웃겨요 {likes}
    </button>
  );
}

/** 내가 올린 얼굴 지우기 (한 번 더 눌러 확인) */
export default function FaceActions({ id, back }: { id: number; back: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 4000);
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/faces/${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.replace(back);
      router.refresh();
    } else {
      const json = await res?.json().catch(() => ({}));
      alert(json?.error ?? "지우지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <button type="button" className={styles.delBtn} onClick={remove} disabled={busy}>
      {busy ? "지우는 중…" : confirm ? "정말 지울까요?" : "삭제"}
    </button>
  );
}
