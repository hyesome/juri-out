"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { extractFace, type Extracted } from "@/lib/face-extract";
import styles from "./make.module.css";

type ImgKey = "base" | "eyes" | "nose" | "mouth";
const LABELS: [ImgKey, string][] = [
  ["base", "얼굴형"],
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
  const [adminCode, setAdminCode] = useState("");
  useEffect(() => setName(localStorage.getItem("juri-name") ?? ""), []);
  const [consent, setConsent] = useState(false);
  const [asBase, setAsBase] = useState(false);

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
    if (asBase) {
      fd.set("base", parts.base, "base.png");
      fd.set("layout", JSON.stringify(parts.layout)); // 이 얼굴에서 잰 눈·코·입 칸
      fd.set("adminCode", adminCode);
    }
    else {
      fd.set("face", parts.base, "face.png"); // 지운 얼굴형은 저장만 (게임 바탕은 관리자가 정한 것만)
      (["eyes", "nose", "mouth"] as const).forEach((k) => fd.set(k, parts[k], `${k}.png`));
    }
    const res = await fetch("/api/face-parts", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error ?? "등록하지 못했어요.");
    if (!asBase) localStorage.setItem("juri-name", name.trim());
    setDone(asBase ? "바탕 얼굴을 바꿨어요!" : "얼굴형과 눈·코·입 조각을 등록했어요! 눈·코·입은 룰렛에 바로 나와요.");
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
          정면 사진 한 장을 고르면 얼굴형 · 눈 · 코 · 입을 자동으로 잘라 드려요. 얼굴 인식은 이 기기 안에서만 하고, 원본 사진은 서버로 보내지 않아요.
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
                <figure key={k} className={`card ${styles.cell} ${k === "base" ? styles.baseCell : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urls[k]} alt={label} />
                  <figcaption>
                    <b>{label}</b>
                    <button type="button" onClick={() => download(k, label)}>저장</button>
                  </figcaption>
                </figure>
              ))}
            </div>

            <section className={`card ${styles.register}`}>
              <p className="eyebrow">룰렛에 등록하기</p>
              {(
                <>
                  <div className="field" style={{ marginTop: 10 }}>
                    <label htmlFor="pname">조각 이름 (룰렛에 표시)</label>
                    <input id="pname" className="input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <label className={styles.check}>
                    <input type="checkbox" checked={asBase} onChange={(e) => setAsBase(e.target.checked)} />
                    관리자: 이 얼굴형을 게임 바탕(회장님 얼굴)으로 쓰기
                  </label>
                  {asBase && (
                    <div className="field">
                      <label htmlFor="acode">관리자 코드</label>
                      <input id="acode" className="input" type="password" value={adminCode} onChange={(e) => setAdminCode(e.target.value)} />
                    </div>
                  )}
                  <label className={styles.check}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    제 얼굴이거나, 사진 속 본인에게 게임에 쓰는 것을 허락받았어요.
                  </label>
                  {done && <p style={{ color: "var(--red)", fontWeight: 900 }}>{done}</p>}
                  <button className="btn" onClick={upload} disabled={!consent || !name.trim() || (asBase && !adminCode) || busy !== "" || !!done}>
                    {busy === "upload" ? "등록 중…" : asBase ? "바탕 얼굴로 등록" : "얼굴형 · 눈 · 코 · 입 등록"}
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
