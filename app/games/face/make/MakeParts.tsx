"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { extractFace, type Extracted } from "@/lib/face-extract";
import styles from "./make.module.css";

type ImgKey = "eyes" | "nose" | "mouth";
const LABELS: [ImgKey, string][] = [
  ["eyes", "눈"],
  ["nose", "코"],
  ["mouth", "입"],
];

export default function MakeParts() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parts, setParts] = useState<Extracted | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "detect" | "upload">("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [name, setName] = useState("");
  useEffect(() => setName(localStorage.getItem("juri-name") ?? ""), []);
  const [consent, setConsent] = useState(false);
  // 올릴 조각 고르기 (안경 쓴 사진이면 눈은 빼고 올리기 등)
  const [pick, setPick] = useState<Record<ImgKey, boolean>>({ eyes: true, nose: true, mouth: true });
  const picked = LABELS.filter(([k]) => pick[k]);

  useEffect(() => () => Object.values(urls).forEach(URL.revokeObjectURL), [urls]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy("detect");
    setError("");
    setDone("");
    try {
      const out = await extractFace(f);
      setParts(out);
      setPick({ eyes: !out.glasses, nose: true, mouth: true }); // 안경을 쓴 사진이면 눈은 못 올림
      setUrls(Object.fromEntries(LABELS.map(([k]) => [k, URL.createObjectURL(out[k])])));
    } catch (err) {
      setParts(null);
      const code = err instanceof Error ? err.message : "";
      setError(
        code === "NO_FACE"
          ? "얼굴을 찾지 못했어요. 정면이 잘 보이는 사진으로 다시 시도해 주세요."
          : code === "NOT_FRONTAL"
            ? "고개가 옆으로 돌아가 있어요. 카메라를 정면으로 본 사진으로 다시 시도해 주세요."
            : "얼굴 인식 도구를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    }
    setBusy("");
  }

  function download(key: ImgKey, label: string) {
    const a = document.createElement("a");
    a.href = urls[key];
    a.download = `${name || "얼굴"}-${label}.png`;
    a.click();
  }

  async function upload() {
    if (!parts) return;
    setBusy("upload");
    setError("");
    const fd = new FormData();
    fd.set("consent", consent ? "yes" : "no");
    fd.set("name", name.trim());
    picked.forEach(([k]) => fd.set(k, parts[k], `${k}.png`)); // 체크한 조각만 (얼굴형은 올리지 않음)
    const res = await fetch("/api/face-parts", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error ?? "등록하지 못했어요.");
    localStorage.setItem("juri-name", name.trim());
    setDone(`${picked.map(([, l]) => l).join("·")} 조각을 등록했어요! 룰렛에 바로 나와요.`);
  }

  return (
    <main>
      <div className="topbar">
        <Link href="/games/face">← 얼굴 게임</Link>
        <span>얼굴 조각 만들기</span>
      </div>
      <div className="page">
        <h1 className="display" style={{ fontSize: 28, margin: "4px 0 6px" }}>내 얼굴 조각 만들기</h1>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 16px" }}>
          정면 사진 한 장을 고르면 눈 · 코 · 입을 자동으로 잘라 드려요. 올릴 조각만 체크하세요. 안경을 썼다면 안경 벗은 사진을 쓰거나 눈은 빼고 올려 주세요. 얼굴 인식은 이 기기 안에서만 하고, 원본 사진은 서버로 보내지 않아요.
        </p>

        <button className="btn dark" onClick={() => fileRef.current?.click()} disabled={busy !== ""}>
          {busy === "detect" ? "얼굴 찾는 중…" : parts ? "다른 사진 고르기" : "정면 사진 고르기"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
        {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}

        {parts && (
          <>
            <div className={styles.grid}>
              {LABELS.map(([k, label]) => (
                <figure key={k} className={`card ${styles.cell} ${pick[k] ? "" : styles.off}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urls[k]} alt={label} />
                  <figcaption>
                    <label>
                      <input type="checkbox" checked={pick[k]} disabled={!!done || (k === "eyes" && parts.glasses)} onChange={(e) => setPick((p) => ({ ...p, [k]: e.target.checked }))} />{" "}
                      <b>{label}</b>
                    </label>
                    <button type="button" onClick={() => download(k, label)}>저장</button>
                  </figcaption>
                </figure>
              ))}
            </div>

            {parts.glasses && (
              <p className="error" style={{ marginTop: 0 }}>
                안경을 쓴 사진 같아요. 눈 조각은 올릴 수 없어요. 눈도 올리려면 안경을 벗은 사진으로 다시 골라 주세요.
              </p>
            )}
            <section className={`card ${styles.register}`}>
              <p className="eyebrow">룰렛에 등록하기</p>
              {(
                <>
                  <div className="field" style={{ marginTop: 10 }}>
                    <label htmlFor="pname">조각 이름 (룰렛에 표시)</label>
                    <input id="pname" className="input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
                    <span className="hint">누구 얼굴인지 바로 알 수 있게 실명이나 다들 아는 별명으로 적어 주세요.</span>
                  </div>
                  <label className={styles.check}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    제 얼굴이거나, 사진 속 본인에게 게임에 쓰는 것을 허락받았어요.
                  </label>
                  {done && <p style={{ color: "var(--red)", fontWeight: 900 }}>{done}</p>}
                  <button className="btn" onClick={upload} disabled={!consent || !name.trim() || !picked.length || busy !== "" || !!done}>
                    {busy === "upload" ? "등록 중…" : picked.length ? `${picked.map(([, l]) => l).join(" · ")} 등록` : "올릴 조각을 체크하세요"}
                  </button>
                  {done && <Link href="/games/face" className="btn ghost sm" style={{ marginTop: 12 }}>룰렛 돌리러 가기 →</Link>}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
