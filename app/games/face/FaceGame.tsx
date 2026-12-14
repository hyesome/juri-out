"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BASE, MAX_SPEED, PIECES, START } from "@/lib/face-game";
import styles from "./face.module.css";

type Pos = { cx: number; cy: number };
const KNOB_TRAVEL = 0.32; // 조이스틱 판 지름 대비 손잡이가 움직일 수 있는 반경
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/** 바탕 좌표(px) → 카드 안 % 위치 */
function boxStyle(p: (typeof PIECES)[number], pos: Pos): React.CSSProperties {
  return {
    left: `${((pos.cx - p.w / 2) / BASE.w) * 100}%`,
    top: `${((pos.cy - p.h / 2) / BASE.h) * 100}%`,
    width: `${(p.w / BASE.w) * 100}%`,
    height: `${(p.h / BASE.h) * 100}%`,
  };
}

export default function FaceGame() {
  const [step, setStep] = useState(0);
  const [placed, setPlaced] = useState<Pos[]>([]);
  const [held, setHeld] = useState<Pos>(START);
  const [knob, setKnob] = useState({ x: 0, y: 0 }); // -1~1
  const [png, setPng] = useState<{ blob: Blob; url: string; jpeg: Blob | null } | null>(null);
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  const heldRef = useRef<Pos>(START);
  const stickRef = useRef({ x: 0, y: 0 });
  const keys = useRef(new Set<string>());
  const padRef = useRef<HTMLDivElement>(null);
  const done = step >= PIECES.length;

  // 움직이기: 조이스틱(또는 방향키) 기울기만큼 계속 이동
  useEffect(() => {
    if (done) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let { x, y } = stickRef.current;
      for (const k of keys.current) {
        x += ARROWS[k][0];
        y += ARROWS[k][1];
      }
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      if (x || y) {
        const p = heldRef.current;
        const next = { cx: clamp(p.cx + x * MAX_SPEED * dt, 0, BASE.w), cy: clamp(p.cy + y * MAX_SPEED * dt, 0, BASE.h) };
        heldRef.current = next;
        setHeld(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [done]);

  const drop = useCallback(() => {
    if (step >= PIECES.length) return;
    // 지금 위치를 먼저 잡아 둠 (setPlaced 콜백은 나중에 실행되어 그때는 이미 START 로 바뀌어 있음)
    const pos = heldRef.current;
    setPlaced((prev) => [...prev, pos]);
    heldRef.current = START;
    setHeld(START);
    setStep((s) => s + 1);
  }, [step]);

  // 키보드: 방향키 이동, 스페이스/엔터 놓기
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key in ARROWS) {
        keys.current.add(e.key);
        e.preventDefault();
      } else if ((e.key === " " || e.key === "Enter") && !(e.target instanceof HTMLButtonElement)) {
        drop();
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [drop]);

  function moveStick(e: React.PointerEvent) {
    const el = padRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const travel = r.width * KNOB_TRAVEL;
    let x = (e.clientX - (r.left + r.width / 2)) / travel;
    let y = (e.clientY - (r.top + r.height / 2)) / travel;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    stickRef.current = { x, y };
    setKnob({ x, y });
  }

  function releaseStick() {
    stickRef.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  }

  // 다 놓으면 바로 이미지로 합성
  useEffect(() => {
    if (!done) return;
    let alive = true;
    (async () => {
      const c = document.createElement("canvas");
      c.width = BASE.w;
      c.height = BASE.h;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(await loadImage(BASE.src), 0, 0, BASE.w, BASE.h);
      const order = PIECES.map((p, i) => ({ p, pos: placed[i] })).sort((a, b) => a.p.z - b.p.z);
      for (const { p, pos } of order) {
        ctx.drawImage(await loadImage(p.src), pos.cx - p.w / 2, pos.cy - p.h / 2, p.w, p.h);
      }
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
      // 모음집에 올릴 때는 가벼운 JPEG 로 (휴대폰 갤러리에서도 열림)
      const jpeg = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.85));
      if (alive && blob) setPng({ blob, url: URL.createObjectURL(blob), jpeg });
    })().catch(() => setNotice("이미지를 만들지 못했어요. 다시 해 주세요."));
    return () => {
      alive = false;
    };
  }, [done, placed]);

  useEffect(() => () => { if (png) URL.revokeObjectURL(png.url); }, [png]);

  function reset() {
    setPlaced([]);
    heldRef.current = START;
    setHeld(START);
    setStep(0);
    setPng(null);
    setNotice("");
  }

  function download() {
    if (!png) return;
    if (/KAKAOTALK/i.test(navigator.userAgent)) {
      setNotice("카카오톡 안에서는 이미지 저장이 안 돼요. 오른쪽 위(또는 아래) 메뉴에서 '다른 브라우저로 열기'를 눌러 주세요.");
      return;
    }
    const a = document.createElement("a");
    a.href = png.url;
    a.download = "얘야-얼굴이-왜그러니.png";
    a.click();
  }

  async function share() {
    if (!png) return;
    if (/KAKAOTALK/i.test(navigator.userAgent)) return download(); // 카톡 안에서는 공유·저장 모두 막혀 있어 안내만
    const file = new File([png.blob], "face.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "얘야 얼굴이 왜그러니" }).catch(() => {});
    } else {
      download();
      setNotice("이 브라우저는 바로 공유가 안 돼서 이미지를 저장했어요.");
    }
  }

  async function upload() {
    if (!png?.jpeg || uploading) return;
    setUploading(true);
    setNotice("");
    const form = new FormData();
    form.append("image", new File([png.jpeg], "face.jpg", { type: "image/jpeg" }));
    const res = await fetch("/api/faces", { method: "POST", body: form }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && json.id) {
      router.push(`/games/face/gallery/${json.id}?sort=new`);
      return;
    }
    setNotice(json.error ?? "올리지 못했어요. 잠시 후 다시 시도해 주세요.");
    setUploading(false);
  }

  const current = PIECES[step];

  return (
    <main className={styles.wrap}>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <Link href="/games/face/gallery" className="chip" style={{ padding: "3px 8px", fontSize: 12, border: "2px solid var(--paper)" }}>모음집 보기</Link>
      </div>
      <div className={styles.body}>
        <ol className={styles.steps} aria-label="놓을 순서">
          {PIECES.map((p, i) => (
            <li key={p.key} className={i === step ? styles.now : i < step ? styles.past : undefined}>
              {p.label}
            </li>
          ))}
        </ol>

        <div className={styles.card}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BASE.src} alt="이목구비가 없는 서주리 얼굴" className={styles.base} draggable={false} />
          {PIECES.map((p, i) =>
            i < placed.length ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.key} src={p.src} alt="" className={styles.piece} style={{ ...boxStyle(p, placed[i]), zIndex: p.z }} draggable={false} />
            ) : null,
          )}
          {current && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current.src} alt={current.label} className={`${styles.piece} ${styles.held}`} style={boxStyle(current, held)} draggable={false} />
          )}
          {done && <span className={styles.badge}>완성!</span>}
        </div>

        <p className={styles.hint} aria-live="polite">
          {current ? `${current.hint} 놓을 차례예요` : "이게 서주리라고? 모음집에 올려서 다 같이 봐요"}
        </p>

        {!done ? (
          <div className={styles.controls}>
            <div
              ref={padRef}
              className={styles.pad}
              role="application"
              aria-label="조이스틱: 가운데 원을 끌어 조각을 움직여요. 방향키로도 움직일 수 있어요."
              onPointerDown={(e) => {
                e.preventDefault(); // 글자 선택·커서가 생기지 않게
                e.currentTarget.setPointerCapture(e.pointerId);
                moveStick(e);
              }}
              onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && moveStick(e)}
              onPointerUp={releaseStick}
              onPointerCancel={releaseStick}
              onLostPointerCapture={releaseStick}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span className={styles.ring} />
              <span className={styles.knob} style={{ transform: `translate(calc(-50% + ${knob.x * KNOB_TRAVEL * 100}cqw), calc(-50% + ${knob.y * KNOB_TRAVEL * 100}cqw))` }} />
            </div>
            <button type="button" className={styles.drop} onClick={drop} onMouseDown={(e) => e.preventDefault()}>
              놓기
            </button>
          </div>
        ) : (
          <div className={styles.finish}>
            {notice && <p className="hint">{notice}</p>}
            <button className="btn" onClick={upload} disabled={!png?.jpeg || uploading}>
              {uploading ? "올리는 중…" : "모음집에 올리기"}
            </button>
            <div className={styles.finishRow}>
              <button className="btn dark sm" onClick={download} disabled={!png}>
                이미지 저장
              </button>
              <button className="btn ghost sm" onClick={share} disabled={!png}>
                공유하기
              </button>
              <button className="btn ghost sm" onClick={reset} disabled={uploading}>
                다시 하기
              </button>
            </div>
            <p className={styles.note}>올리면 닉네임과 함께 모음집에 걸려요. 내 것은 나중에 지울 수 있어요.</p>
          </div>
        )}
      </div>
    </main>
  );
}
