"use client";

/**
 * 날려라 서듈 (가제) — 새총 물리 게임. 캐릭터·그림은 모두 이 프로젝트용 오리지널입니다.
 * 서듈(빨간 머리띠를 맨 동그라미)을 당겼다 놓아 '회장 의자'를 모두 쓰러뜨리면 승리.
 */
import Link from "next/link";
import Matter from "matter-js";
import { useEffect, useRef, useState } from "react";

const W = 400;
const H = 600;
const GROUND = 560;
const ANCHOR = { x: 90, y: 430 };
const MAX_PULL = 80;
const SHOTS = 4;

type Status = { shots: number; left: number; score: number; state: "play" | "win" | "lose" };

export default function Slingshot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>({ shots: SHOTS, left: 0, score: 0, state: "play" });
  const [round, setRound] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const { Engine, Bodies, Composite, Body, Events, Vector } = Matter;
    const engine = Engine.create();
    engine.gravity.y = 1;
    const world = engine.world;

    const ground = Bodies.rectangle(W / 2, GROUND + 30, W * 3, 60, { isStatic: true, label: "ground" });
    Composite.add(world, ground);

    // 서류 탑 + 회장 의자
    const blocks: Matter.Body[] = [];
    const targets: Matter.Body[] = [];
    const tower = (x: number, levels: number) => {
      for (let i = 0; i < levels; i++) {
        const y = GROUND - 20 - i * 80;
        blocks.push(Bodies.rectangle(x - 26, y - 20, 14, 80, { label: "paper", density: 0.002 }));
        blocks.push(Bodies.rectangle(x + 26, y - 20, 14, 80, { label: "paper", density: 0.002 }));
        blocks.push(Bodies.rectangle(x, y - 66, 80, 12, { label: "paper", density: 0.002 }));
      }
      targets.push(Bodies.rectangle(x, GROUND - levels * 80 - 18, 34, 34, { label: "chair", density: 0.0015 }));
    };
    tower(250, 2);
    tower(340, 3);
    Composite.add(world, [...blocks, ...targets]);

    let left = targets.length;
    let shots = SHOTS;
    let score = 0;
    let ended = false;
    const update = (state: Status["state"] = "play") => setStatus({ shots, left, score, state });
    update();

    const knockOut = (t: Matter.Body) => {
      if (t.plugin.out) return;
      t.plugin.out = true;
      left -= 1;
      score += 1000;
      Composite.remove(world, t);
      update();
    };

    Events.on(engine, "collisionStart", (e) => {
      for (const p of e.pairs) {
        for (const [a, b] of [[p.bodyA, p.bodyB], [p.bodyB, p.bodyA]]) {
          if (a.label !== "chair") continue;
          const rel = Vector.magnitude(Vector.sub(a.velocity, b.velocity));
          if (rel > 3.2 || b.label === "seodul") knockOut(a);
        }
      }
    });

    // 서듈
    let ball: Matter.Body | null = null;
    let dragging = false;
    let flying = false;
    let flyStart = 0;
    const trail: { x: number; y: number }[] = [];
    const spawn = () => {
      ball = Bodies.circle(ANCHOR.x, ANCHOR.y, 16, { label: "seodul", density: 0.006, restitution: 0.35, frictionAir: 0.002 });
      Body.setStatic(ball, true);
      Composite.add(world, ball);
      flying = false;
      trail.length = 0;
    };
    spawn();

    const toWorld = (ev: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
    };
    const onDown = (ev: PointerEvent) => {
      if (!ball || flying || ended) return;
      const p = toWorld(ev);
      if (Vector.magnitude(Vector.sub(p, ball.position)) < 50) {
        dragging = true;
        canvas.setPointerCapture(ev.pointerId);
      }
    };
    const onMove = (ev: PointerEvent) => {
      if (!dragging || !ball) return;
      const p = toWorld(ev);
      let d = Vector.sub(p, ANCHOR);
      if (Vector.magnitude(d) > MAX_PULL) d = Vector.mult(Vector.normalise(d), MAX_PULL);
      Body.setPosition(ball, Vector.add(ANCHOR, d));
    };
    const onUp = () => {
      if (!dragging || !ball) return;
      dragging = false;
      const pull = Vector.sub(ANCHOR, ball.position);
      if (Vector.magnitude(pull) < 10) {
        Body.setPosition(ball, ANCHOR);
        return;
      }
      Body.setStatic(ball, false);
      Body.setVelocity(ball, Vector.mult(pull, 0.28));
      flying = true;
      flyStart = performance.now();
      shots -= 1;
      update();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#F4F0E6";
      ctx.fillRect(0, 0, W, H);
      // 배경 대자보 문구
      ctx.fillStyle = "rgba(179,38,30,0.08)";
      ctx.font = "64px 'Black Han Sans', sans-serif";
      ctx.fillText("퇴임 촉구", 20, 140);
      // 땅
      ctx.fillStyle = "#111";
      ctx.fillRect(0, GROUND, W, H - GROUND);
      // 새총 뒤쪽 기둥
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ANCHOR.x, GROUND);
      ctx.lineTo(ANCHOR.x, ANCHOR.y + 40);
      ctx.lineTo(ANCHOR.x - 14, ANCHOR.y - 6);
      ctx.moveTo(ANCHOR.x, ANCHOR.y + 40);
      ctx.lineTo(ANCHOR.x + 14, ANCHOR.y - 6);
      ctx.stroke();
      // 고무줄
      if (ball && !flying) {
        ctx.strokeStyle = "#B3261E";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ANCHOR.x - 14, ANCHOR.y - 6);
        ctx.lineTo(ball.position.x, ball.position.y);
        ctx.lineTo(ANCHOR.x + 14, ANCHOR.y - 6);
        ctx.stroke();
      }
      // 궤적
      ctx.fillStyle = "rgba(17,17,17,0.35)";
      for (const t of trail) ctx.fillRect(t.x - 2, t.y - 2, 4, 4);
      // 서류
      for (const b of blocks) {
        ctx.save();
        ctx.translate(b.position.x, b.position.y);
        ctx.rotate(b.angle);
        const [bw, bh] = sizeOf(b);
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 2;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
      // 회장 의자
      for (const t of targets) {
        if (t.plugin.out) continue;
        ctx.save();
        ctx.translate(t.position.x, t.position.y);
        ctx.rotate(t.angle);
        ctx.fillStyle = "#B3261E";
        ctx.fillRect(-17, -17, 34, 34);
        ctx.fillStyle = "#111";
        ctx.fillRect(-17, -2, 34, 6);
        ctx.fillRect(-15, 4, 5, 13);
        ctx.fillRect(10, 4, 5, 13);
        ctx.fillStyle = "#F4F0E6";
        ctx.font = "bold 10px 'Noto Sans KR', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("회장", 0, -6);
        ctx.restore();
      }
      // 서듈
      if (ball) {
        ctx.save();
        ctx.translate(ball.position.x, ball.position.y);
        ctx.rotate(ball.angle);
        ctx.fillStyle = "#FFD9B8";
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#B3261E";
        ctx.fillRect(-16, -11, 32, 6); // 머리띠
        ctx.fillStyle = "#111";
        ctx.fillRect(-7, -1, 3, 4);
        ctx.fillRect(4, -1, 3, 4);
        ctx.fillRect(-4, 7, 8, 2);
        ctx.restore();
      }
    };

    const sizes = new Map<number, [number, number]>();
    for (const b of blocks) {
      const bw = b.bounds.max.x - b.bounds.min.x;
      const bh = b.bounds.max.y - b.bounds.min.y;
      sizes.set(b.id, [bw, bh]);
    }
    function sizeOf(b: Matter.Body): [number, number] {
      return sizes.get(b.id) ?? [20, 20];
    }

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      Engine.update(engine, Math.min(1000 / 60, now - last));
      last = now;
      for (const t of targets) if (!t.plugin.out && (t.position.y > GROUND + 20 || t.position.x > W + 40)) knockOut(t);
      if (ball && flying) {
        if (trail.length < 200) trail.push({ ...ball.position });
        const outside = ball.position.x > W + 60 || ball.position.x < -60 || ball.position.y > H + 60;
        const resting = ball.speed < 0.15 && now - flyStart > 1500;
        if (outside || resting || now - flyStart > 7000) {
          Composite.remove(world, ball);
          ball = null;
          if (left === 0) {
            ended = true;
            score += shots * 500;
            update("win");
          } else if (shots === 0) {
            ended = true;
            update("lose");
          } else spawn();
        }
      }
      if (!ended && left === 0 && !flying) {
        ended = true;
        score += shots * 500;
        update("win");
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      Engine.clear(engine);
    };
  }, [round]);

  return (
    <main>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <span>C · 날려라 서듈 (가제)</span>
      </div>
      <div style={{ padding: "14px 16px 0" }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
          <span className="chip">남은 서듈 {status.shots}</span>
          <span className="chip">남은 의자 {status.left}</span>
          <span className="chip">점수 {status.score}</span>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: "0 0 10px" }}>서듈을 뒤로 당겼다 놓아 회장 의자를 모두 쓰러뜨리세요!</p>
      </div>
      <div style={{ position: "relative", padding: "0 16px" }}>
        <canvas ref={canvasRef} style={{ width: "100%", aspectRatio: `${W} / ${H}`, border: "3px solid var(--ink)", touchAction: "none", display: "block" }} />
        {status.state !== "play" && (
          <div style={{ position: "absolute", inset: "0 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, background: "rgba(244,240,230,0.92)" }}>
            <span className="stamp big">{status.state === "win" ? "퇴임 성공" : "재도전"}</span>
            <h2 className="display" style={{ fontSize: 34, margin: 0 }}>{status.state === "win" ? "의자 전멸!" : "의자가 버텼다…"}</h2>
            <p style={{ fontWeight: 900, margin: 0 }}>점수 {status.score}</p>
            <button className="btn" style={{ width: 200 }} onClick={() => setRound((r) => r + 1)}>다시 하기</button>
          </div>
        )}
      </div>
    </main>
  );
}
