"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/image";
import { MESSAGE_MAX, NAME_MAX, PASSWORD_MAX, PASSWORD_MIN, PHOTO_MAX } from "@/lib/limits";
import styles from "./write.module.css";

type Picked = { blob: Blob; url: string };

/** 수정 모드일 때 넘겨받는 기존 글 */
export type EditTarget = {
  id: number;
  name: string;
  message: string;
  photos: { id: number; url: string }[];
  needsPassword: boolean;
};

export default function WriteForm({ edit }: { edit?: EditTarget }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(edit?.name ?? "");
  const [message, setMessage] = useState(edit?.message ?? "");
  const [password, setPassword] = useState("");
  const [kept, setKept] = useState(edit?.photos ?? []);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);
  // 이 기기에서 마지막으로 쓴 서명인 이름 불러오기
  useEffect(() => {
    if (!edit) setName(localStorage.getItem("juri-name") ?? "");
  }, [edit]);
  const askPassword = !edit || edit.needsPassword;
  const passwordOk = !askPassword || (edit ? password.length > 0 : password.length >= PASSWORD_MIN);
  const room = PHOTO_MAX - kept.length - photos.length;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, room);
    e.target.value = "";
    if (!files.length) return;
    setError("");
    try {
      const out: Picked[] = [];
      for (const f of files) {
        const blob = await compressImage(f);
        out.push({ blob, url: URL.createObjectURL(blob) });
      }
      setPhotos((prev) => [...prev, ...out]);
    } catch {
      setError("사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.");
    }
  }

  function removePhoto(i: number) {
    setPhotos((prev) => prev.filter((_, j) => j !== i));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !message.trim() || !passwordOk) return;
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("message", message.trim());
    if (askPassword) fd.set("password", password);
    if (edit) edit.photos.filter((p) => !kept.some((k) => k.id === p.id)).forEach((p) => fd.append("removePhotos", String(p.id)));
    photos.forEach((p, i) => fd.append("photos", p.blob, `photo-${i}.${p.blob.type === "image/webp" ? "webp" : "jpg"}`));
    const res = await fetch(edit ? `/api/signatures/${edit.id}` : "/api/signatures", { method: edit ? "PATCH" : "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "제출하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    if (!edit) localStorage.setItem("juri-name", name.trim());
    router.push(`/sign/${json.id}`);
    router.refresh();
  }

  return (
    <main>
      <div className="topbar">
        <Link href={edit ? `/sign/${edit.id}` : "/sign"}>{edit ? "← 글로 돌아가기" : "← 서명부로"}</Link>
        <span>{edit ? "글 수정" : "촉구문 작성"}</span>
      </div>
      <form className="page" onSubmit={submit}>
        <h1 className="display" style={{ fontSize: 32, margin: "6px 0 24px" }}>
          서주리의 회장 퇴임을
          <br />
          <span style={{ color: "var(--red)" }}>촉구합니다!</span>
        </h1>


        <div className="field">
          <label htmlFor="name">서명인</label>
          <input id="name" className="input" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="이름 또는 별명" required />
        </div>

        <div className="field">
          <label htmlFor="message">촉구문</label>
          <textarea id="message" className="textarea" value={message} maxLength={MESSAGE_MAX} onChange={(e) => setMessage(e.target.value)} placeholder="퇴임을 촉구하는 이유, 그동안의 감사, 무엇이든 적어 주세요." required />
          <span className="hint" style={{ textAlign: "right" }}>{message.length} / {MESSAGE_MAX}자</span>
        </div>

        <div className="field">
          <label>사진 (선택 · 여러 장 가능)</label>
          <div className={styles.photos}>
            {kept.map((p) => (
              <div key={`kept-${p.id}`} className={styles.photo}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" />
                <button type="button" onClick={() => setKept((prev) => prev.filter((k) => k.id !== p.id))} aria-label="사진 빼기">×</button>
              </div>
            ))}
            {photos.map((p, i) => (
              <div key={p.url} className={styles.photo}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" />
                <button type="button" onClick={() => removePhoto(i)} aria-label="사진 빼기">×</button>
              </div>
            ))}
            {room > 0 && (
              <button type="button" className={styles.add} onClick={() => fileRef.current?.click()}>
                <span>＋</span>
                사진 첨부
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onPick} />
          <span className="hint">
            첨부한 사진은 ‘퇴임 촉구 근거 모음집’에도 모여요. 최대 {PHOTO_MAX}장, 위치 정보는 자동으로 지워져요.
          </span>
        </div>

        {askPassword && (
          <div className="field">
            <label htmlFor="password">비밀번호</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              maxLength={PASSWORD_MAX}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={edit ? "글 쓸 때 정한 비밀번호" : `${PASSWORD_MIN}자 이상`}
              autoComplete={edit ? "current-password" : "new-password"}
              required
            />
            {!edit && <span className="hint">나중에 글을 고치거나 지울 때 필요해요. 잊지 않게 적어 두세요.</span>}
          </div>
        )}

        {error && <p className="error">{error}</p>}
        <div className="cta-bar">
          <button className="btn" disabled={busy || !name.trim() || !message.trim() || !passwordOk}>
            {busy ? (edit ? "저장 중…" : "접수 중…") : edit ? "수정 저장하기" : "서명 제출하기"}
          </button>
        </div>
      </form>
    </main>
  );
}
