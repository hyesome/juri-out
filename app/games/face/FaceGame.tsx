"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FACE_LAYOUT, PART_LABEL, SAMPLE_PARTS, type FaceParts, type Part, type PartKind } from "@/lib/face";
import { labToRgb, matchTone, regionStats, type SkinStats } from "@/lib/tone";
import styles from "./face.module.css";

const KINDS: PartKind[] = ["eyes", "nose", "mouth"];
// 그리는 순서: 눈이 코 칸 위에 겹칠 수 있어 눈을 맨 나중에 (눈 조각은 콧대만 투명)
const DRAW_ORDER = [1, 2, 0];
const SPEED = [0.45, 0.55, 0.65]; // 릴마다 속도를 조금씩 다르게 (칸/초 × 10), 조각이 보이도록 천천히

type Reel = { offset: number; stopping: null | { from: number; to: number; t0: number }; result: number | null };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export default function FaceGame() {
  const [parts, setParts] = useState<FaceParts | null>(null);
  const [results, setResults] = useState<(number | null)[]>([null, null, null]);
  const [phase, setPhase] = useState<"play" | "result">("play");
  const [png, setPng] = useState<{ blob: Blob; url: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [skinStats, setSkinStats] = useState<SkinStats | null>(null);
  const skin = skinStats ? `rgb(${labToRgb(...skinStats.mean).join(", ")})` : "#f1d2bd";
  const [toned, setToned] = useState<Record<string, string>>({});
  const reels = useRef<Reel[]>(KINDS.map(() => ({ offset: Math.random() * 10, stopping: null, result: null })));
  const strips = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    fetch("/api/face-parts")
      .then((r) => r.json())
      .then((d: FaceParts) =>
        setParts({
          base: d.base,
          layout: d.layout ?? null,
          eyes: d.eyes.length ? d.eyes : SAMPLE_PARTS.eyes,
          nose: d.nose.length ? d.nose : SAMPLE_PARTS.nose,
          mouth: d.mouth.length ? d.mouth : SAMPLE_PARTS.mouth,
        }),
      )
      .catch(() => setParts({ base: null, ...SAMPLE_PARTS }));
  }, []);

  // 바탕 구멍 뒤에 깔 피부색: 바탕 사진의 볼 부분에서 뽑음
  useEffect(() => {
    if (!parts?.base) return;
    loadImage(parts.base)
      .then((img) => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        // 구멍 밖 양 볼(눈 칸 아래, 코 칸 옆)의 피부 통계
        const L = parts.layout ?? FACE_LAYOUT;
        const y0 = L.eyes.top + L.eyes.height + 0.015;
        const y1 = L.mouth.top - 0.01;
        const stats = regionStats(ctx, img.width, img.height, [
          [L.eyes.left + 0.04, y0, L.nose.left - 0.02, y1],
          [L.nose.left + L.nose.width + 0.02, y0, L.eyes.left + L.eyes.width - 0.04, y1],
        ]);
        if (stats) setSkinStats(stats);
      })
      .catch(() => {});
  }, [parts?.base, parts?.layout]); // eslint-disable-line react-hooks/exhaustive-deps

  // 조각 피부톤을 바탕 피부색에 맞춤
  useEffect(() => {
    if (!parts || !skinStats) return;
    let alive = true;
    const urls = KINDS.flatMap((k) => parts[k].map((p) => p.url));
    Promise.all(urls.map(async (u) => [u, await matchTone(u, skinStats)] as const)).then((pairs) => {
      if (alive) setToned(Object.fromEntries(pairs));
    });
    return () => {
      alive = false;
    };
  }, [parts, skinStats]);
  const tone = (url: string) => toned[url] ?? url;
  // 바탕 얼굴에서 잰 칸 (없으면 기본 칸)
  const layout = parts?.layout ?? FACE_LAYOUT;

  // 릴 애니메이션: offset 단위는 '칸'
  useEffect(() => {
    if (!parts || phase !== "play") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      KINDS.forEach((k, i) => {
        const reel = reels.current[i];
        const n = parts[k].length;
        if (reel.result === null && !reel.stopping) reel.offset += dt * SPEED[i] * 10;
        if (reel.stopping) {
          const p = Math.min(1, (now - reel.stopping.t0) / 700);
          const ease = 1 - Math.pow(1 - p, 3);
          reel.offset = reel.stopping.from + (reel.stopping.to - reel.stopping.from) * ease;
          if (p >= 1) {
            reel.result = ((Math.round(reel.stopping.to) % n) + n) % n;
            reel.stopping = null;
            setResults((r) => r.map((v, j) => (j === i ? reel.result : v)));
          }
        }
        const el = strips.current[i];
        if (el) el.style.transform = `translateX(${-((reel.offset % n) / (n * 2)) * 100}%)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [parts, phase]);

  const nextReel = results.findIndex((r) => r === null);
  const anyStopping = reels.current.some((r) => r.stopping);

  // 멈춤! 한 번에 눈·코·입이 모두 멈춤
  function stop() {
    if (nextReel < 0) return;
    const t0 = performance.now();
    reels.current.forEach((reel) => {
      if (reel.result !== null || reel.stopping) return;
      // 멈춤 순간 오른쪽에서 들어오던 조각에서 정확히 멈춤 (칸 경계에 딱 맞춤)
      reel.stopping = { from: reel.offset, to: Math.ceil(reel.offset), t0 };
    });
    setResults((r) => [...r]); // 버튼 상태 갱신
  }

  function reset() {
    reels.current = KINDS.map(() => ({ offset: Math.random() * 10, stopping: null, result: null }));
    setResults([null, null, null]);
    if (png) URL.revokeObjectURL(png.url);
    setPng(null);
    setNotice("");
    setPhase("play");
  }

  const picked = (k: PartKind, i: number): Part | null => (parts && results[i] !== null ? parts[k][results[i]!] : null);

  const compose = useCallback(async () => {
    if (!parts) return;
    const W = 900;
    const H = 1200;
    const pad = 60;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H + 220;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fw = W - pad * 2;
    const fh = H - pad * 2;
    // 피부색 바탕 → 눈코입 조각 → 구멍 뚫린 얼굴형 순서로 겹침
    ctx.fillStyle = skin;
    if (parts.base) ctx.fillRect(pad, pad, fw, fh);
    else {
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, fw * 0.42, fh * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const i of DRAW_ORDER) {
      const k = KINDS[i];
      const p = picked(k, i);
      if (!p) continue;
      const img = await loadImage(tone(p.url));
      const L = layout[k];
      const bx = pad + L.left * fw;
      const by = pad + L.top * fh;
      const bw = L.width * fw;
      const bh = L.height * fh;
      ctx.drawImage(img, bx, by, bw, bh); // 바탕 칸 크기에 맞춰 늘이거나 줄임
    }
    if (parts.base) {
      const base = await loadImage(parts.base);
      const s = Math.max(fw / base.width, fh / base.height);
      const sw = fw / s;
      const sh = fh / s;
      ctx.drawImage(base, (base.width - sw) / 2, (base.height - sh) / 2, sw, sh, pad, pad, fw, fh);
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#111";
    ctx.strokeRect(pad, pad, fw, fh);
    ctx.fillStyle = "#B3261E";
    ctx.font = "64px 'Black Han Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("얘야 얼굴이 왜그러니", W / 2, H + 60);
    ctx.fillStyle = "#111";
    ctx.font = "bold 34px 'Noto Sans KR', sans-serif";
    ctx.fillText(KINDS.map((k, i) => `${PART_LABEL[k]} ${picked(k, i)?.name ?? "-"}`).join(" · "), W / 2, H + 130);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (blob) setPng({ blob, url: URL.createObjectURL(blob) });
    setPhase("result");
  }, [parts, results, skin, toned, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  function download() {
    if (!png) return;
    const a = document.createElement("a");
    a.href = png.url;
    a.download = "얘야-얼굴이-왜그러니.png";
    a.click();
  }

  async function share() {
    if (!png) return;
    const file = new File([png.blob], "face.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "얘야 얼굴이 왜그러니" }).catch(() => {});
    } else {
      download();
      setNotice("이 브라우저는 바로 공유가 안 돼서 이미지를 저장했어요.");
    }
  }

  return (
    <main>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <span>B · 얘야 얼굴이 왜그러니</span>
      </div>
      <div className="page">
        {phase === "play" ? (
          <>
            <h1 className="display" style={{ fontSize: 28, margin: "4px 0 6px" }}>얘야 얼굴이 왜그러니</h1>
            <p className="muted" style={{ fontSize: 14, margin: "0 0 16px" }}>
              멈춤! 을 누르면 눈·코·입이 한꺼번에 멈춰요.{" "}
              <Link href="/games/face/make" style={{ color: "var(--red)", fontWeight: 900, textDecoration: "underline" }}>내 얼굴 조각 등록 →</Link>
            </p>
            <div className={styles.face} style={parts?.base ? { background: skin } : undefined}>
              {!parts?.base && <div className={styles.baseFallback} />}
              {parts &&
                DRAW_ORDER.map((i) => {
                  const k = KINDS[i];
                  const L = layout[k];
                  const list = parts[k];
                  return (
                    <div
                      key={k}
                      className={`${styles.slot} ${parts.base ? styles.under : ""}`}
                      style={{ left: `${L.left * 100}%`, top: `${L.top * 100}%`, width: `${L.width * 100}%`, height: `${L.height * 100}%` }}
                    >
                      <div ref={(el) => { strips.current[i] = el; }} className={styles.strip} style={{ width: `${list.length * 2 * 100}%` }}>
                        {[...list, ...list].map((p, j) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={j} src={tone(p.url)} alt="" draggable={false} crossOrigin="anonymous" />
                        ))}
                      </div>
                    </div>
                  );
                })}
              {parts?.base && (
                // 눈코입 자리가 투명하게 뚫린 얼굴형을 맨 위에 덮음
                // eslint-disable-next-line @next/next/no-img-element
                <img src={parts.base} alt="서주리 얼굴형" className={styles.base} crossOrigin="anonymous" />
              )}
              {parts &&
                KINDS.map((k, i) => {
                  const L = layout[k];
                  return (
                    <div
                      key={`f-${k}`}
                      className={`${styles.frame} ${results[i] === null ? styles.active : ""} ${results[i] !== null ? styles.done : ""}`}
                      style={{ left: `${L.left * 100}%`, top: `${L.top * 100}%`, width: `${L.width * 100}%`, height: `${L.height * 100}%` }}
                    />
                  );
                })}
              {!parts?.base && parts && <span className={styles.noBase}>회장님 얼굴 사진 등록 전이라 그림으로 보여요</span>}
            </div>
            <div className={styles.chips}>
              {KINDS.map((k, i) => (
                <span key={k} className="chip" style={results[i] === null ? { borderColor: "var(--ink)", color: "var(--muted)" } : undefined}>
                  {PART_LABEL[k]} · {picked(k, i)?.name ?? "돌아가는 중"}
                </span>
              ))}
            </div>
            {nextReel >= 0 ? (
              <button className="btn" onClick={stop} disabled={!parts || anyStopping}>
                멈춤!
              </button>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <button className="btn ghost" onClick={reset}>다시 돌리기</button>
                <button className="btn" onClick={compose}>결과 보기</button>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="eyebrow">완성!</p>
            <h1 className="display" style={{ fontSize: 28, margin: "4px 0 16px" }}>이게 서주리라고?</h1>
            {png && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={png.url} alt="완성된 얼굴" className="card" style={{ width: "100%", padding: 0, marginBottom: 18 }} />
            )}
            {notice && <p className="hint">{notice}</p>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <button className="btn dark sm" onClick={download}>이미지 저장</button>
              <button className="btn sm" onClick={share}>공유하기</button>
            </div>
            <button className="btn ghost sm" onClick={reset}>다시 돌리기</button>
          </>
        )}
      </div>
    </main>
  );
}
