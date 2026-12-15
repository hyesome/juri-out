"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./slingshot.module.css";

const VIEW_W = 360;
const VIEW_H = 310;
const WORLD_W = 2000;
const WORLD_H = 560;
const GROUND_Y = 510;
const SLING_X = 185;
const SLING_Y = 395;
const MAX_PULL = 115;
const GRAVITY = 780;
const LAUNCH_SPEED = 14.2;

type MatKey = "ice" | "wood" | "stone" | "tnt";

const MATERIALS: Record<MatKey, { hp: number; color: string; stroke: string; mass: number; score: number }> = {
  ice: { hp: 34, color: "#7dd3fc", stroke: "#e0f2fe", mass: 0.9, score: 60 },
  wood: { hp: 72, color: "#d97706", stroke: "#fcd34d", mass: 1.45, score: 100 },
  stone: { hp: 135, color: "#64748b", stroke: "#cbd5e1", mass: 2.4, score: 160 },
  tnt: { hp: 22, color: "#dc2626", stroke: "#fca5a5", mass: 1.3, score: 250 },
};

type LevelDef = {
  birds: number;
  blocks: { x: number; y: number; w: number; h: number; mat: MatKey }[];
  targets: { x: number; y: number; r: number }[];
};

const LEVELS: LevelDef[] = [
  // Stage 1: 계단식 피라미드 요새
  {
    birds: 3,
    blocks: [
      { x: 1230, y: GROUND_Y - 40, w: 24, h: 80, mat: "stone" },
      { x: 1280, y: GROUND_Y - 65, w: 24, h: 130, mat: "stone" },
      { x: 1350, y: GROUND_Y - 45, w: 24, h: 90, mat: "stone" },
      { x: 1450, y: GROUND_Y - 45, w: 24, h: 90, mat: "stone" },
      { x: 1400, y: GROUND_Y - 100, w: 132, h: 20, mat: "stone" },
      { x: 1370, y: GROUND_Y - 140, w: 20, h: 60, mat: "wood" },
      { x: 1430, y: GROUND_Y - 140, w: 20, h: 60, mat: "wood" },
      { x: 1400, y: GROUND_Y - 180, w: 92, h: 20, mat: "wood" },
      { x: 1525, y: GROUND_Y - 55, w: 24, h: 110, mat: "stone" },
      { x: 1645, y: GROUND_Y - 55, w: 24, h: 110, mat: "stone" },
      { x: 1585, y: GROUND_Y - 120, w: 152, h: 20, mat: "stone" },
      { x: 1545, y: GROUND_Y - 170, w: 22, h: 80, mat: "wood" },
      { x: 1625, y: GROUND_Y - 170, w: 22, h: 80, mat: "wood" },
      { x: 1585, y: GROUND_Y - 220, w: 116, h: 20, mat: "stone" },
      { x: 1540, y: GROUND_Y - 266, w: 20, h: 72, mat: "ice" },
      { x: 1630, y: GROUND_Y - 266, w: 20, h: 72, mat: "ice" },
      { x: 1585, y: GROUND_Y - 312, w: 116, h: 20, mat: "ice" },
      { x: 1585, y: GROUND_Y - 149, w: 38, h: 38, mat: "tnt" },
      { x: 1720, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1825, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1772, y: GROUND_Y - 110, w: 136, h: 20, mat: "stone" },
      { x: 1772, y: GROUND_Y - 142, w: 48, h: 44, mat: "wood" },
      { x: 1880, y: GROUND_Y - 45, w: 22, h: 90, mat: "stone" },
    ],
    targets: [
      { x: 1400, y: GROUND_Y - 34, r: 34 },
      { x: 1585, y: GROUND_Y - 35, r: 35 },
      { x: 1585, y: GROUND_Y - 262, r: 32 },
      { x: 1772, y: GROUND_Y - 34, r: 34 },
    ],
  },
  // Stage 2: 쌍둥이 마천루 & 중앙 요새
  {
    birds: 3,
    blocks: [
      { x: 1245, y: GROUND_Y - 55, w: 24, h: 110, mat: "stone" },
      { x: 1295, y: GROUND_Y - 80, w: 26, h: 160, mat: "stone" },
      { x: 1365, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1465, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1415, y: GROUND_Y - 110, w: 132, h: 20, mat: "stone" },
      { x: 1375, y: GROUND_Y - 160, w: 20, h: 80, mat: "wood" },
      { x: 1455, y: GROUND_Y - 160, w: 20, h: 80, mat: "wood" },
      { x: 1415, y: GROUND_Y - 210, w: 120, h: 20, mat: "wood" },
      { x: 1370, y: GROUND_Y - 255, w: 20, h: 70, mat: "ice" },
      { x: 1460, y: GROUND_Y - 255, w: 20, h: 70, mat: "ice" },
      { x: 1415, y: GROUND_Y - 300, w: 116, h: 20, mat: "stone" },
      { x: 1415, y: GROUND_Y - 139, w: 38, h: 38, mat: "tnt" },
      { x: 1525, y: GROUND_Y - 45, w: 22, h: 90, mat: "wood" },
      { x: 1625, y: GROUND_Y - 45, w: 22, h: 90, mat: "wood" },
      { x: 1575, y: GROUND_Y - 100, w: 128, h: 20, mat: "stone" },
      { x: 1575, y: GROUND_Y - 135, w: 50, h: 50, mat: "ice" },
      { x: 1690, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1795, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1742, y: GROUND_Y - 110, w: 136, h: 20, mat: "stone" },
      { x: 1702, y: GROUND_Y - 160, w: 20, h: 80, mat: "wood" },
      { x: 1782, y: GROUND_Y - 160, w: 20, h: 80, mat: "wood" },
      { x: 1742, y: GROUND_Y - 210, w: 116, h: 20, mat: "stone" },
      { x: 1742, y: GROUND_Y - 139, w: 38, h: 38, mat: "tnt" },
      { x: 1865, y: GROUND_Y - 60, w: 24, h: 120, mat: "stone" },
    ],
    targets: [
      { x: 1415, y: GROUND_Y - 34, r: 34 },
      { x: 1415, y: GROUND_Y - 250, r: 30 },
      { x: 1575, y: GROUND_Y - 34, r: 34 },
      { x: 1742, y: GROUND_Y - 35, r: 35 },
    ],
  },
  // Stage 3: 3중 벙커 미로
  {
    birds: 3,
    blocks: [
      { x: 1220, y: GROUND_Y - 65, w: 26, h: 130, mat: "stone" },
      { x: 1280, y: GROUND_Y - 45, w: 24, h: 90, mat: "stone" },
      { x: 1385, y: GROUND_Y - 45, w: 24, h: 90, mat: "stone" },
      { x: 1332, y: GROUND_Y - 100, w: 136, h: 20, mat: "stone" },
      { x: 1332, y: GROUND_Y - 135, w: 54, h: 50, mat: "wood" },
      { x: 1455, y: GROUND_Y - 55, w: 26, h: 110, mat: "stone" },
      { x: 1565, y: GROUND_Y - 55, w: 26, h: 110, mat: "stone" },
      { x: 1675, y: GROUND_Y - 55, w: 26, h: 110, mat: "stone" },
      { x: 1510, y: GROUND_Y - 120, w: 108, h: 20, mat: "stone" },
      { x: 1620, y: GROUND_Y - 120, w: 108, h: 20, mat: "stone" },
      { x: 1475, y: GROUND_Y - 170, w: 20, h: 80, mat: "wood" },
      { x: 1565, y: GROUND_Y - 170, w: 22, h: 80, mat: "wood" },
      { x: 1655, y: GROUND_Y - 170, w: 20, h: 80, mat: "wood" },
      { x: 1520, y: GROUND_Y - 220, w: 88, h: 20, mat: "wood" },
      { x: 1610, y: GROUND_Y - 220, w: 88, h: 20, mat: "wood" },
      { x: 1565, y: GROUND_Y - 255, w: 60, h: 50, mat: "ice" },
      { x: 1520, y: GROUND_Y - 149, w: 38, h: 38, mat: "tnt" },
      { x: 1610, y: GROUND_Y - 149, w: 38, h: 38, mat: "tnt" },
      { x: 1745, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1855, y: GROUND_Y - 50, w: 24, h: 100, mat: "stone" },
      { x: 1800, y: GROUND_Y - 110, w: 140, h: 20, mat: "stone" },
      { x: 1755, y: GROUND_Y - 155, w: 20, h: 70, mat: "ice" },
      { x: 1845, y: GROUND_Y - 155, w: 20, h: 70, mat: "ice" },
      { x: 1800, y: GROUND_Y - 200, w: 116, h: 20, mat: "stone" },
      { x: 1910, y: GROUND_Y - 55, w: 24, h: 110, mat: "stone" },
    ],
    targets: [
      { x: 1332, y: GROUND_Y - 34, r: 34 },
      { x: 1510, y: GROUND_Y - 35, r: 35 },
      { x: 1620, y: GROUND_Y - 35, r: 35 },
      { x: 1800, y: GROUND_Y - 35, r: 35 },
      { x: 1800, y: GROUND_Y - 151, r: 31 },
    ],
  },
];

const CLOUDS = [
  { x: 240, y: 110, s: 1.0 },
  { x: 580, y: 80, s: 0.85 },
  { x: 920, y: 130, s: 1.15 },
  { x: 1280, y: 90, s: 0.9 },
  { x: 1620, y: 120, s: 1.1 },
  { x: 1880, y: 75, s: 0.8 },
];

function getStageMaxScore(idx: number): number {
  const lvl = LEVELS[idx];
  const blockSum = lvl.blocks.reduce((acc, b) => acc + MATERIALS[b.mat].score, 0);
  const targetSum = lvl.targets.length * 500;
  const bonusSum = Math.max(0, lvl.birds - 1) * 300;
  return blockSum + targetSum + bonusSum;
}

function getCumulativeMaxScore(upToIdx: number): number {
  let sum = 0;
  for (let i = 0; i <= upToIdx; i++) sum += getStageMaxScore(i);
  return sum;
}

function getTeaseVerdict(score: number, maxScore: number, clearedAll: boolean): string {
  if (clearedAll) return "3개 요새 전원 격파! 드디어 서주리 퇴임 확정!! 🎉";
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.65) return "아깝다! 타겟이 살아남아 서주리 퇴임 실패! 계속 도전하라! 🔥";
  return "타깃들을 다 쓰러트리지 못해 서주리가 버티고 있다! 계속 도전하라! 😜";
}

type LeaderboardEntry = {
  rank: number;
  id: number;
  nickname: string;
  score: number;
  maxScore: number;
  stagesCleared: number;
  allCleared: boolean;
  createdAt: string;
  isMe: boolean;
};

type OverlayInfo = {
  visible: boolean;
  kicker: string;
  title: string;
  desc: string;
  btnText: string;
  showScore: boolean;
  scoreLabel: string;
  scoreText: string;
  isFinal: boolean;
};

type HudInfo = {
  level: number;
  score: number;
  birds: number;
  targets: number;
};

class SoundFX {
  ctx: AudioContext | null = null;
  muted = false;

  unlock() {
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq: number, dur = 0.08, type: OscillatorType = "sine", vol = 0.08, slideTo: number | null = null) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }

  launch() { this.tone(220, 0.16, "triangle", 0.1, 520); }
  dash() { this.tone(480, 0.14, "sawtooth", 0.08, 940); }
  hit(strength = 1) { this.tone(130 + Math.min(strength, 5) * 20, 0.06, "square", 0.04); }
  boom() {
    this.tone(140, 0.35, "sawtooth", 0.14, 38);
    setTimeout(() => this.tone(95, 0.28, "triangle", 0.12, 32), 40);
  }
  pop() {
    this.tone(520, 0.08, "triangle", 0.1);
    setTimeout(() => this.tone(780, 0.1, "triangle", 0.08), 55);
  }
  win() {
    this.tone(523, 0.1, "triangle", 0.09);
    setTimeout(() => this.tone(659, 0.1, "triangle", 0.09), 90);
    setTimeout(() => this.tone(784, 0.18, "triangle", 0.1), 180);
  }
  lose() { this.tone(220, 0.28, "sawtooth", 0.08, 110); }
}

export default function Slingshot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLElement>(null);
  const sfxRef = useRef<SoundFX | null>(null);
  if (!sfxRef.current) sfxRef.current = new SoundFX();

  const [hud, setHud] = useState<HudInfo>({ level: 1, score: 0, birds: 3, targets: 4 });
  const [muted, setMuted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [overlay, setOverlay] = useState<OverlayInfo>({
    visible: true,
    kicker: "OPERATION: RETIREMENT",
    title: "서주리 퇴임 작전",
    desc: "타깃들을 모두 쓰러트리지 않으면 서주리를 퇴임시킬 수 없다! 계속 도전하라! 🔥\n단 3번의 기회 안에 모든 타겟을 쓰러뜨려라!\n(비행 중 화면 터치 / Space로 공중 대시!)",
    btnText: "작전 개시",
    showScore: false,
    scoreLabel: "",
    scoreText: "",
    isFinal: false,
  });

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myBest, setMyBest] = useState<{ rank: number; score: number; maxScore: number; stagesCleared: number; allCleared: boolean } | null>(null);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [shareMsg, setShareMsg] = useState("");
  const [lastRun, setLastRun] = useState<{ score: number; maxScore: number; stagesCleared: number; allCleared: boolean } | null>(null);

  const fetchBoard = useCallback(async () => {
    try {
      const res = await fetch("/api/slingshot/scores", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setEntries(data.entries ?? []);
      setMyBest(data.myBest ?? null);
      setTotalPlayers(data.totalPlayers ?? 0);
    } catch {
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  const submitScore = useCallback(
    async (run: { score: number; maxScore: number; stagesCleared: number; allCleared: boolean }) => {
      setSubmitting(true);
      setSubmittedMsg("");
      try {
        const res = await fetch("/api/slingshot/scores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(run),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSubmittedMsg(data.error || "점수 등록에 실패했어요.");
        } else {
          setSubmittedMsg("결과판에 점수가 등록되었습니다!");
          await fetchBoard();
        }
      } catch {
        setSubmittedMsg("네트워크 오류로 점수를 등록하지 못했어요.");
      } finally {
        setSubmitting(false);
      }
    },
    [fetchBoard]
  );

  const handleShare = useCallback(async () => {
    const run = lastRun ?? (myBest ? { score: myBest.score, maxScore: myBest.maxScore, stagesCleared: myBest.stagesCleared, allCleared: myBest.allCleared } : null);
    const summary = run
      ? run.allCleared
        ? `[서주리 퇴임 작전] 3/3 요새 완전 제압! 퇴임 확정 🎉 (${run.score.toLocaleString()} / ${run.maxScore.toLocaleString()}점)`
        : `[서주리 퇴임 작전] ${run.stagesCleared}/3 요새 제압 · ${run.score.toLocaleString()} / ${run.maxScore.toLocaleString()}점 🔥`
      : "[서주리 퇴임 작전] 타깃들을 모두 쓰러트려 서주리를 퇴임시켜라! 🔥";
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `${summary}\n${url}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: "서주리 퇴임 작전", text, url });
        setShareMsg("공유 완료!");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setShareMsg("결과 문구가 클립보드에 복사됐어요!");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setShareMsg("결과 문구가 클립보드에 복사됐어요!");
      } catch {
        setShareMsg("공유에 실패했어요.");
      }
    }
    setTimeout(() => setShareMsg(""), 2800);
  }, [lastRun, myBest]);

  // Game engine refs so React controls can call setupLevel/start
  const engineApiRef = useRef<{
    handleOverlayAction: () => void;
    restartStage: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    const sfx = sfxRef.current!;
    if (!canvas || !box) return;
    const ctx = canvas.getContext("2d")!;

    const birdImg = new Image();
    birdImg.src = "/slingshot/bird.png";
    const targetImgs = ["/slingshot/target_1.png", "/slingshot/target_2.png", "/slingshot/target_3.png"].map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });

    type Block = {
      x: number;
      y: number;
      w: number;
      h: number;
      vx: number;
      vy: number;
      angle: number;
      va: number;
      mat: MatKey;
      hp: number;
      maxHp: number;
      mass: number;
      score: number;
      sleeping: boolean;
      dead: boolean;
    };

    type Target = {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      hp: number;
      maxHp: number;
      sleeping: boolean;
      dead: boolean;
      imgIdx: number;
      phase: number;
    };

    type Bird = {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      launched: boolean;
      bounces: number;
    };

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      color: string;
      rot?: number;
      vr?: number;
      isShard?: boolean;
    };

    const g = {
      status: "menu" as "menu" | "aiming" | "flying" | "clearing" | "levelclear" | "victory",
      levelIdx: 0,
      score: 0,
      stageScore: 0,
      stagesCleared: 0,
      stageScores: [0, 0, 0],
      stageClearedFlags: [false, false, false],
      birdsLeft: 3,
      canDash: false,
      activeBird: null as Bird | null,
      hasLaunched: false,
      isDragging: false,
      isPanning: false,
      manualCam: false,
      panStart: { x: 0, camX: 0 },
      pullPos: { x: SLING_X, y: SLING_Y },
      blocks: [] as Block[],
      targets: [] as Target[],
      particles: [] as Particle[],
      shockwaves: [] as { x: number; y: number; r: number; maxR: number; life: number; maxLife: number; color: string }[],
      popups: [] as { x: number; y: number; text: string; color: string; life: number; maxLife: number }[],
      trail: [] as { x: number; y: number; r: number; life: number }[],
      windLines: [] as { x: number; y: number; len: number; speed: number; alpha: number; thick: number }[],
      cameraX: 35,
      cameraY: WORLD_H - VIEW_H - 12,
      shakeTime: 0,
      shakeMag: 0,
      flightTimer: 0,
      clearDelay: 0,
      animTime: 0,
      baseScale: 1,
      zoom: 1,
      scale: 1,
      viewW: VIEW_W,
      viewH: VIEW_H,
      offsetX: 0,
      offsetY: 0,
      rafId: 0,
      lastTime: 0,
    };

    function syncHud() {
      setHud({
        level: g.levelIdx + 1,
        score: g.score,
        birds: Math.max(0, g.birdsLeft),
        targets: g.targets.length,
      });
    }

    function spawnParticles(x: number, y: number, color: string, count = 10, isShard = false) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 200;
        const maxLife = 0.35 + Math.random() * 0.45;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 50,
          life: maxLife,
          maxLife,
          size: isShard ? 4 + Math.random() * 5 : 2 + Math.random() * 3.5,
          color,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 14,
          isShard,
        });
      }
    }

    function spawnShockwave(x: number, y: number, maxR: number, color: string) {
      g.shockwaves.push({ x, y, r: 10, maxR, life: 0.32, maxLife: 0.32, color });
    }

    function spawnPopup(x: number, y: number, text: string, color = "#fde047") {
      g.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }

    function triggerShake(mag: number, dur = 0.22) {
      g.shakeMag = Math.max(g.shakeMag, mag);
      g.shakeTime = Math.max(g.shakeTime, dur);
    }

    function loadNextBird() {
      g.activeBird = { x: SLING_X, y: SLING_Y, r: 34, vx: 0, vy: 0, launched: false, bounces: 0 };
      g.pullPos = { x: SLING_X, y: SLING_Y };
      g.isDragging = false;
      g.isPanning = false;
      g.manualCam = false;
      g.canDash = false;
      g.trail = [];
      g.windLines = [];
      g.flightTimer = 0;
      g.status = "aiming";
      setDragging(false);
    }

    function setupLevel(idx: number) {
      const lvl = LEVELS[idx];
      g.levelIdx = idx;
      g.stageScore = 0;
      g.stageScores[idx] = 0;
      g.stageClearedFlags[idx] = false;
      g.score = g.stageScores.reduce((a, b) => a + b, 0);
      g.stagesCleared = g.stageClearedFlags.filter(Boolean).length;
      g.birdsLeft = lvl.birds;
      g.hasLaunched = false;
      g.particles = [];
      g.shockwaves = [];
      g.popups = [];
      g.trail = [];
      g.zoom = 1;
      g.scale = g.baseScale;
      g.viewW = (canvas!.clientWidth || VIEW_W) / g.scale;
      g.viewH = (canvas!.clientHeight || VIEW_H) / g.scale;
      g.cameraX = 35;
      g.cameraY = Math.max(0, WORLD_H - g.viewH - 12);

      g.blocks = lvl.blocks.map((b) => {
        const m = MATERIALS[b.mat];
        return {
          x: b.x,
          y: b.y,
          w: b.w,
          h: b.h,
          vx: 0,
          vy: 0,
          angle: 0,
          va: 0,
          mat: b.mat,
          hp: m.hp,
          maxHp: m.hp,
          mass: m.mass,
          score: m.score,
          sleeping: true,
          dead: false,
        };
      });

      g.targets = lvl.targets.map((t, ti) => ({
        x: t.x,
        y: t.y,
        r: t.r,
        vx: 0,
        vy: 0,
        hp: 65,
        maxHp: 65,
        sleeping: true,
        dead: false,
        imgIdx: ti % targetImgs.length,
        phase: ti * 1.4,
      }));

      loadNextBird();
      syncHud();
    }

    function wakeAbove(x: number, y: number, w: number) {
      for (const blk of g.blocks) {
        if (!blk.dead && blk.sleeping && Math.abs(blk.x - x) < (blk.w + w) * 0.65 && blk.y <= y + 10) {
          blk.sleeping = false;
        }
      }
      for (const t of g.targets) {
        if (!t.dead && t.sleeping && Math.abs(t.x - x) < t.r + w * 0.65 && t.y <= y + 10) {
          t.sleeping = false;
        }
      }
    }

    function wakeAllInRadius(x: number, y: number, r: number) {
      for (const blk of g.blocks) {
        if (!blk.dead && Math.hypot(blk.x - x, blk.y - y) < r) blk.sleeping = false;
      }
      for (const t of g.targets) {
        if (!t.dead && Math.hypot(t.x - x, t.y - y) < r) t.sleeping = false;
      }
    }

    function explodeTNT(x: number, y: number) {
      sfx.boom();
      triggerShake(11, 0.35);
      spawnParticles(x, y, "#ef4444", 26, true);
      spawnParticles(x, y, "#fde047", 18, false);
      spawnShockwave(x, y, 165, "#fb923c");
      wakeAllInRadius(x, y, 220);

      const radius = 155;
      for (const blk of g.blocks) {
        if (blk.dead) continue;
        const dx = blk.x - x;
        const dy = blk.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < radius) {
          const factor = 1 - dist / radius;
          const nx = dist > 0.01 ? dx / dist : 0;
          const ny = dist > 0.01 ? dy / dist : -1;
          blk.vx += nx * 420 * factor;
          blk.vy += (ny - 0.35) * 420 * factor;
          blk.hp -= 145 * factor;
          if (blk.hp <= 0) blk.dead = true;
        }
      }
      for (const t of g.targets) {
        if (t.dead) continue;
        const dx = t.x - x;
        const dy = t.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < radius) {
          const factor = 1 - dist / radius;
          t.vx += (dx / (dist || 1)) * 350 * factor;
          t.vy += ((dy / (dist || 1)) - 0.3) * 350 * factor;
          t.hp -= 120 * factor;
          if (t.hp <= 0) t.dead = true;
        }
      }
    }

    function launchBird() {
      if (!g.activeBird) return;
      const dx = SLING_X - g.pullPos.x;
      const dy = SLING_Y - g.pullPos.y;
      if (Math.hypot(dx, dy) < 12) {
        g.pullPos = { x: SLING_X, y: SLING_Y };
        return;
      }
      g.activeBird.vx = dx * LAUNCH_SPEED;
      g.activeBird.vy = dy * LAUNCH_SPEED;
      g.activeBird.launched = true;
      g.birdsLeft -= 1;
      g.canDash = true;
      g.hasLaunched = true;
      g.manualCam = false;
      g.flightTimer = 0;
      g.trail = [];
      g.status = "flying";
      sfx.launch();
      syncHud();
    }

    function triggerDash() {
      if (g.status !== "flying" || !g.canDash || !g.activeBird) return;
      g.canDash = false;
      g.activeBird.vx = g.activeBird.vx * 1.55 + 260;
      g.activeBird.vy = g.activeBird.vy * 1.05 + 20;
      spawnParticles(g.activeBird.x, g.activeBird.y, "#fbbf24", 20);
      spawnShockwave(g.activeBird.x, g.activeBird.y, 75, "#fbbf24");
      triggerShake(5, 0.16);
      sfx.dash();
    }

    function resolveCircleVsBox(c: { x: number; y: number; r: number; vx: number; vy: number; sleeping?: boolean }, b: Block, restitution = 0.25) {
      const hw = b.w / 2;
      const hh = b.h / 2;
      const closestX = Math.max(b.x - hw, Math.min(c.x, b.x + hw));
      const closestY = Math.max(b.y - hh, Math.min(c.y, b.y + hh));
      const dx = c.x - closestX;
      const dy = c.y - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq >= c.r * c.r) return false;

      if (b.sleeping) {
        b.sleeping = false;
        wakeAbove(b.x, b.y, b.w);
      }
      if ("sleeping" in c && c.sleeping) c.sleeping = false;

      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = c.r - dist;
      c.x += nx * overlap * 0.72;
      c.y += ny * overlap * 0.72;
      b.x -= nx * overlap * 0.28;
      b.y -= ny * overlap * 0.28;

      const rvx = c.vx - b.vx;
      const rvy = c.vy - b.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal < 0) {
        const cMass = 2.2;
        const j = (-(1 + restitution) * velAlongNormal) / (1 / cMass + 1 / b.mass);
        c.vx += (j / cMass) * nx;
        c.vy += (j / cMass) * ny;
        b.vx -= (j / b.mass) * nx;
        b.vy -= (j / b.mass) * ny;
        b.va += (nx * rvy - ny * rvx) * 0.012;

        const impact = Math.abs(velAlongNormal);
        if (impact > 36) {
          const dmg = impact * 0.34;
          b.hp -= dmg;
          sfx.hit(impact / 90);
          spawnParticles(closestX, closestY, MATERIALS[b.mat].color, 5, true);
          if (impact > 180) triggerShake(3, 0.12);
          if (b.hp <= 0) b.dead = true;
        }
      }
      return true;
    }

    function resolveBoxVsBox(a: Block, b: Block) {
      const dx = b.x - a.x;
      const px = (a.w + b.w) / 2 - Math.abs(dx);
      if (px <= 0) return;
      const dy = b.y - a.y;
      const py = (a.h + b.h) / 2 - Math.abs(dy);
      if (py <= 0) return;

      if (a.sleeping && b.sleeping) return;
      if (a.sleeping) { a.sleeping = false; wakeAbove(a.x, a.y, a.w); }
      if (b.sleeping) { b.sleeping = false; wakeAbove(b.x, b.y, b.w); }

      let nx = 0, ny = 0, overlap = 0;
      if (px < py) { nx = dx < 0 ? -1 : 1; overlap = px; }
      else { ny = dy < 0 ? -1 : 1; overlap = py; }

      const totalMass = a.mass + b.mass;
      a.x -= nx * overlap * (b.mass / totalMass);
      a.y -= ny * overlap * (b.mass / totalMass);
      b.x += nx * overlap * (a.mass / totalMass);
      b.y += ny * overlap * (a.mass / totalMass);

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const j = (-(1 + 0.12) * vn) / (1 / a.mass + 1 / b.mass);
        a.vx -= (j / a.mass) * nx;
        a.vy -= (j / a.mass) * ny;
        b.vx += (j / b.mass) * nx;
        b.vy += (j / b.mass) * ny;

        const impact = Math.abs(vn);
        if (impact > 65) {
          const dmg = impact * 0.14;
          a.hp -= dmg;
          b.hp -= dmg;
          if (a.hp <= 0) a.dead = true;
          if (b.hp <= 0) b.dead = true;
        }
      }
    }

    function resolveCircleVsTarget(c: Bird, t: Target) {
      const dx = t.x - c.x;
      const dy = t.y - c.y;
      const dist = Math.hypot(dx, dy);
      const minD = c.r + t.r;
      if (dist >= minD) return;
      t.sleeping = false;
      const nx = dist > 0.01 ? dx / dist : 1;
      const ny = dist > 0.01 ? dy / dist : 0;
      const overlap = minD - dist;
      c.x -= nx * overlap * 0.4;
      c.y -= ny * overlap * 0.4;
      t.x += nx * overlap * 0.6;
      t.y += ny * overlap * 0.6;

      const rvx = t.vx - c.vx;
      const rvy = t.vy - c.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const j = -(1 + 0.35) * vn * 0.6;
        c.vx -= j * nx;
        c.vy -= j * ny;
        t.vx += j * nx;
        t.vy += j * ny;
        const impact = Math.abs(vn);
        if (impact > 24) {
          t.hp -= impact * 0.45;
          spawnParticles(t.x, t.y, "#fde047", 8);
          if (t.hp <= 0) t.dead = true;
        }
      }
    }

    function getMaxStructureSpeed(): number {
      let maxSpd = 0;
      for (const blk of g.blocks) {
        if (!blk.dead && !blk.sleeping) maxSpd = Math.max(maxSpd, Math.hypot(blk.vx, blk.vy));
      }
      for (const t of g.targets) {
        if (!t.dead && !t.sleeping) maxSpd = Math.max(maxSpd, Math.hypot(t.vx, t.vy));
      }
      return maxSpd;
    }

    function stepPhysics(dt: number) {
      const b = g.activeBird;
      if (b && b.launched) {
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y + b.r > GROUND_Y) {
          b.y = GROUND_Y - b.r;
          if (Math.abs(b.vy) > 65) {
            b.vy = -b.vy * 0.42;
            b.vx *= 0.8;
            b.bounces++;
            sfx.hit(0.6);
          } else {
            b.vy = 0;
            b.vx *= 0.92;
          }
        }
        if (g.trail.length === 0 || Math.hypot(b.x - g.trail[g.trail.length - 1].x, b.y - g.trail[g.trail.length - 1].y) > 12) {
          g.trail.push({ x: b.x, y: b.y, r: Math.max(4, Math.min(8, Math.hypot(b.vx, b.vy) * 0.015)), life: 0.42 });
          if (g.trail.length > 26) g.trail.shift();
        }
      }

      for (const blk of g.blocks) {
        if (blk.dead || blk.sleeping) continue;
        blk.vy += GRAVITY * dt;
        blk.x += blk.vx * dt;
        blk.y += blk.vy * dt;
        blk.angle += blk.va * dt;
        blk.va *= 0.92;
        if (blk.y + blk.h / 2 > GROUND_Y) {
          blk.y = GROUND_Y - blk.h / 2;
          if (Math.abs(blk.vy) > 75) {
            blk.hp -= Math.abs(blk.vy) * 0.08;
            blk.vy = -blk.vy * 0.16;
          } else {
            blk.vy = 0;
          }
          blk.vx *= 0.78;
          blk.angle *= 0.75;
        }
        if (blk.hp <= 0) blk.dead = true;
      }

      for (const t of g.targets) {
        if (t.dead || t.sleeping) continue;
        t.vy += GRAVITY * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (t.y + t.r > GROUND_Y) {
          t.y = GROUND_Y - t.r;
          if (Math.abs(t.vy) > 70) {
            t.hp -= Math.abs(t.vy) * 0.18;
            t.vy = -t.vy * 0.25;
          } else {
            t.vy = 0;
          }
          t.vx *= 0.8;
        }
        if (t.x > WORLD_W + 40 || t.x < -40 || t.hp <= 0) t.dead = true;
      }

      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < g.blocks.length; i++) {
          if (g.blocks[i].dead) continue;
          for (let j = i + 1; j < g.blocks.length; j++) {
            if (!g.blocks[j].dead) resolveBoxVsBox(g.blocks[i], g.blocks[j]);
          }
        }
        for (const t of g.targets) {
          if (t.dead) continue;
          for (const blk of g.blocks) {
            if (!blk.dead) resolveCircleVsBox(t, blk, 0.2);
          }
        }
        if (b && b.launched) {
          for (const blk of g.blocks) {
            if (!blk.dead) resolveCircleVsBox(b, blk, 0.25);
          }
          for (const t of g.targets) {
            if (!t.dead) resolveCircleVsTarget(b, t);
          }
        }
      }

      const deadBlocks = g.blocks.filter((blk) => blk.dead);
      if (deadBlocks.length > 0) {
        g.blocks = g.blocks.filter((blk) => !blk.dead);
        for (const blk of deadBlocks) {
          g.stageScore += blk.score;
          g.stageScores[g.levelIdx] = g.stageScore;
          g.score = g.stageScores.reduce((a, b2) => a + b2, 0);
          spawnParticles(blk.x, blk.y, MATERIALS[blk.mat].color, 12, true);
          spawnPopup(blk.x, blk.y - 10, `+${blk.score}`, MATERIALS[blk.mat].stroke);
          wakeAbove(blk.x, blk.y, blk.w);
          if (blk.mat === "tnt") explodeTNT(blk.x, blk.y);
        }
        syncHud();
      }

      const deadTargets = g.targets.filter((t) => t.dead);
      if (deadTargets.length > 0) {
        g.targets = g.targets.filter((t) => !t.dead);
        for (const t of deadTargets) {
          g.stageScore += 500;
          g.stageScores[g.levelIdx] = g.stageScore;
          g.score = g.stageScores.reduce((a, b2) => a + b2, 0);
          sfx.pop();
          triggerShake(5, 0.18);
          spawnParticles(t.x, t.y, "#fde047", 18, false);
          spawnShockwave(t.x, t.y, 70, "#fde047");
          spawnPopup(t.x, t.y - 16, "+500", "#fef08a");
        }
        syncHud();
      }
    }

    function finishRun(allCleared: boolean, verdict: string, stageMax: number, cumMax: number) {
      g.status = "victory";
      const s1 = getStageMaxScore(0).toLocaleString();
      const s2 = getStageMaxScore(1).toLocaleString();
      const s3 = getStageMaxScore(2).toLocaleString();
      const run = { score: g.score, maxScore: cumMax, stagesCleared: g.stagesCleared, allCleared };
      setLastRun(run);
      submitScore(run);
      setOverlay({
        visible: true,
        kicker: allCleared ? "OPERATION SUCCESS" : "MISSION INCOMPLETE",
        title: allCleared ? "서주리 퇴임 확정!" : "서주리 퇴임 실패!",
        desc: `${verdict}\n완전 제압: ${g.stagesCleared}/${LEVELS.length} 스테이지 · 이번 판: ${g.stageScore.toLocaleString()} / ${stageMax.toLocaleString()}점\n최대 점수: 1탄 ${s1} · 2탄 ${s2} · 3탄 ${s3}`,
        btnText: "다시 퇴임 도전하기",
        showScore: true,
        scoreLabel: "3스테이지 총 누적 점수 / 최대",
        scoreText: `${g.score.toLocaleString()} / ${cumMax.toLocaleString()}`,
        isFinal: true,
      });
    }

    function update(dt: number) {
      g.animTime += dt;
      for (const p of g.particles) {
        p.vy += GRAVITY * 0.55 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.rot !== undefined && p.vr !== undefined) p.rot += p.vr * dt;
        p.life -= dt;
      }
      g.particles = g.particles.filter((p) => p.life > 0);
      for (const sw of g.shockwaves) {
        sw.life -= dt;
        sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      }
      g.shockwaves = g.shockwaves.filter((sw) => sw.life > 0);
      for (const pop of g.popups) {
        pop.y -= 28 * dt;
        pop.life -= dt;
      }
      g.popups = g.popups.filter((pop) => pop.life > 0);
      for (const tr of g.trail) tr.life -= dt;
      g.trail = g.trail.filter((tr) => tr.life > 0);

      if (g.status === "flying" && g.activeBird && g.activeBird.launched) {
        const spd = Math.hypot(g.activeBird.vx, g.activeBird.vy);
        if (spd > 160 && Math.random() < Math.min(0.85, spd / 700)) {
          const boost = !g.canDash ? 1.4 : 1.0;
          g.windLines.push({
            x: g.viewW + 20,
            y: Math.random() * g.viewH,
            len: (32 + Math.random() * 58) * boost,
            speed: (420 + spd * 0.65) * boost,
            alpha: (0.18 + Math.random() * 0.28) * boost,
            thick: !g.canDash ? 2.2 : 1.3,
          });
        }
      }
      for (const wl of g.windLines) {
        wl.x -= wl.speed * dt;
      }
      g.windLines = g.windLines.filter((wl) => wl.x + wl.len > -30);

      if (g.shakeTime > 0) {
        g.shakeTime -= dt;
        if (g.shakeTime <= 0) g.shakeMag = 0;
      }

      if (g.status === "flying" || g.status === "clearing") {
        const sub = 3;
        const subDt = dt / sub;
        for (let i = 0; i < sub; i++) stepPhysics(subDt);
      }

      // Auto zoom-out on pull (full battlefield view from slingshot to targets)
      const cw = canvas!.clientWidth || VIEW_W;
      const ch = canvas!.clientHeight || VIEW_H;
      let targetZoom = 1;
      let pullRatio = 0;
      if (g.status === "aiming" && g.isDragging) {
        const pullDist = Math.hypot(g.pullPos.x - SLING_X, g.pullPos.y - SLING_Y);
        pullRatio = Math.min(1, pullDist / MAX_PULL);
        const fitZoom = Math.max(0.2, Math.min(0.6, cw / (g.baseScale * 1820)));
        targetZoom = 1 - pullRatio * (1 - fitZoom);
      }
      g.zoom += (targetZoom - g.zoom) * Math.min(1, dt * 7.5);
      g.scale = g.baseScale * g.zoom;
      g.viewW = cw / g.scale;
      g.viewH = ch / g.scale;

      const defaultCamY = Math.max(0, WORLD_H - g.viewH - 12);
      let targetCamX = g.isDragging ? Math.max(0, 35 - pullRatio * 20) : 35;
      let targetCamY = defaultCamY;
      if (g.status === "flying" && g.activeBird && g.activeBird.launched) {
        targetCamX = Math.max(0, Math.min(WORLD_W - g.viewW, g.activeBird.x - g.viewW * 0.38));
        targetCamY = Math.max(0, Math.min(WORLD_H - g.viewH, g.activeBird.y - g.viewH * 0.52));
      } else if (g.status === "clearing") {
        targetCamX = Math.max(0, WORLD_W - g.viewW);
        targetCamY = defaultCamY;
      }
      if (!g.manualCam || g.status !== "aiming") {
        g.cameraX += (targetCamX - g.cameraX) * Math.min(1, dt * 6);
        g.cameraY += (targetCamY - g.cameraY) * Math.min(1, dt * 6);
      }

      if (g.targets.length === 0 && (g.status === "flying" || g.status === "aiming")) {
        g.status = "clearing";
        g.clearDelay = 1.65;
        return;
      }

      if (g.status === "clearing") {
        g.clearDelay -= dt;
        if (g.clearDelay <= 0) {
          const bonus = g.birdsLeft * 300;
          g.stageScore += bonus;
          g.stageScores[g.levelIdx] = g.stageScore;
          g.score = g.stageScores.reduce((a, b2) => a + b2, 0);
          g.stageClearedFlags[g.levelIdx] = true;
          g.stagesCleared = g.stageClearedFlags.filter(Boolean).length;
          syncHud();
          sfx.win();
          const stageMax = getStageMaxScore(g.levelIdx);
          const cumMax = getCumulativeMaxScore(g.levelIdx);
          if (g.levelIdx + 1 < LEVELS.length) {
            g.status = "levelclear";
            setOverlay({
              visible: true,
              kicker: "MISSION COMPLETE",
              title: `레벨 ${g.levelIdx + 1} 완전 제압!`,
              desc: `타깃 전원 격파! (보너스 +${bonus}점)\n이번 스테이지: ${g.stageScore.toLocaleString()} / ${stageMax.toLocaleString()}점`,
              btnText: "다음 요새로 진격",
              showScore: true,
              scoreLabel: "누적 점수 / 최대 가능 점수",
              scoreText: `${g.score.toLocaleString()} / ${cumMax.toLocaleString()}`,
              isFinal: false,
            });
          } else {
            const allCleared = g.stagesCleared === LEVELS.length;
            finishRun(allCleared, getTeaseVerdict(g.score, cumMax, allCleared), stageMax, cumMax);
          }
        }
        return;
      }

      if (g.status === "flying") {
        g.flightTimer += dt;
        const b = g.activeBird;
        const birdSpeed = b ? Math.hypot(b.vx, b.vy) : 0;
        const outOfBounds = !!b && (b.x > WORLD_W + 40 || b.x < -60 || b.y > WORLD_H + 60);
        const structureSettled = getMaxStructureSpeed() < 24;
        const birdDone = outOfBounds || (g.flightTimer > 1.3 && birdSpeed < 20);
        if ((birdDone && structureSettled && g.flightTimer > 1.8) || g.flightTimer > 7.5) {
          const stageMax = getStageMaxScore(g.levelIdx);
          const cumMax = getCumulativeMaxScore(g.levelIdx);
          if (g.birdsLeft > 0) {
            loadNextBird();
            syncHud();
          } else if (g.levelIdx + 1 < LEVELS.length) {
            g.status = "levelclear";
            sfx.lose();
            setOverlay({
              visible: true,
              kicker: "TARGET SURVIVED",
              title: "아직 서주리를 퇴임시킬 수 없다!",
              desc: `남은 타겟 ${g.targets.length}기가 버티고 있다! 계속 도전하라!\n이번 스테이지: ${g.stageScore.toLocaleString()} / ${stageMax.toLocaleString()}점`,
              btnText: "다음 요새로 진격",
              showScore: true,
              scoreLabel: "누적 점수 / 최대 가능 점수",
              scoreText: `${g.score.toLocaleString()} / ${cumMax.toLocaleString()}`,
              isFinal: false,
            });
          } else {
            sfx.lose();
            finishRun(false, getTeaseVerdict(g.score, cumMax, false), stageMax, cumMax);
          }
        }
      }
    }

    function drawCircularSprite(img: HTMLImageElement, r: number, borderColor: string) {
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, sx, sy, size, size, -r, -r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    function draw() {
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      ctx.save();
      ctx.fillStyle = "#0b1222";
      ctx.fillRect(0, 0, w, h);

      let shakeX = 0, shakeY = 0;
      if (g.shakeTime > 0 && g.shakeMag > 0) {
        shakeX = (Math.random() - 0.5) * g.shakeMag * 2;
        shakeY = (Math.random() - 0.5) * g.shakeMag * 2;
      }

      ctx.translate(g.offsetX, g.offsetY);
      ctx.scale(g.scale, g.scale);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, g.viewW, g.viewH);
      ctx.clip();

      const sky = ctx.createLinearGradient(0, 0, 0, g.viewH);
      sky.addColorStop(0, "#0f172a");
      sky.addColorStop(0.55, "#1e3a5f");
      sky.addColorStop(1, "#3b82a6");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, g.viewW, g.viewH);

      ctx.translate(-g.cameraX + shakeX, -g.cameraY + shakeY);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      for (const c of CLOUDS) {
        const cx = c.x - g.cameraX * 0.25;
        ctx.beginPath();
        ctx.arc(cx, c.y, 26 * c.s, 0, Math.PI * 2);
        ctx.arc(cx + 22 * c.s, c.y - 8 * c.s, 22 * c.s, 0, Math.PI * 2);
        ctx.arc(cx + 44 * c.s, c.y, 24 * c.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground
      ctx.fillStyle = "#14532d";
      ctx.fillRect(0, GROUND_Y, WORLD_W, WORLD_H - GROUND_Y);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(0, GROUND_Y, WORLD_W, 8);

      // Slingshot back fork
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y);
      ctx.lineTo(SLING_X, SLING_Y + 28);
      ctx.lineTo(SLING_X - 16, SLING_Y - 6);
      ctx.stroke();

      // Waiting birds
      for (let i = 0; i < Math.max(0, g.birdsLeft - (g.status === "aiming" ? 1 : 0)); i++) {
        const wx = SLING_X - 68 - i * 44;
        const wy = GROUND_Y - 14;
        ctx.save();
        ctx.translate(wx, wy);
        if (birdImg.complete && birdImg.naturalWidth > 0) drawCircularSprite(birdImg, 14, "#fca5a5");
        else {
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Trajectory preview
      if (g.isDragging && g.activeBird && !g.activeBird.launched) {
        const dx = SLING_X - g.pullPos.x;
        const dy = SLING_Y - g.pullPos.y;
        const vx = dx * LAUNCH_SPEED;
        const vy = dy * LAUNCH_SPEED;
        ctx.fillStyle = "rgba(255,255,255,0.78)";
        for (let i = 1; i <= 16; i++) {
          const t = i * 0.065;
          const px = g.pullPos.x + vx * t;
          const py = g.pullPos.y + vy * t + 0.5 * GRAVITY * t * t;
          if (py > GROUND_Y) break;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, 4.8 - i * 0.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Blocks
      for (const blk of g.blocks) {
        if (blk.dead) continue;
        const m = MATERIALS[blk.mat];
        ctx.save();
        ctx.translate(blk.x, blk.y);
        ctx.rotate(blk.angle);
        ctx.fillStyle = m.color;
        ctx.strokeStyle = m.stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(-blk.w / 2, -blk.h / 2, blk.w, blk.h);
        ctx.strokeRect(-blk.w / 2, -blk.h / 2, blk.w, blk.h);
        if (blk.mat === "tnt") {
          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("TNT", 0, 1);
        }
        ctx.restore();
      }

      // Targets (with idle bounce!)
      for (const t of g.targets) {
        if (t.dead) continue;
        let tHop = 0, tsx = 1, tsy = 1, ttilt = 0;
        const resting = t.sleeping || (Math.abs(t.vx) < 12 && Math.abs(t.vy) < 12 && t.y + t.r >= GROUND_Y - 2);
        if (resting) {
          const twave = Math.abs(Math.sin(g.animTime * 3.4 + t.phase));
          tHop = twave * 5.0;
          tsx = 1 + (1 - twave) * 0.08;
          tsy = 1 - (1 - twave) * 0.06;
          ttilt = Math.sin(g.animTime * 1.7 + t.phase) * 0.06;
        }
        ctx.save();
        ctx.translate(t.x, t.y - tHop);
        ctx.rotate(ttilt);
        ctx.scale(tsx, tsy);
        const im = targetImgs[t.imgIdx];
        if (im && im.complete && im.naturalWidth > 0) drawCircularSprite(im, t.r, "#fda4af");
        else {
          ctx.fillStyle = "#84cc16";
          ctx.beginPath();
          ctx.arc(0, 0, t.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Slingshot band back
      if (g.activeBird && !g.activeBird.launched) {
        const bx = g.isDragging ? g.pullPos.x : SLING_X;
        const by = g.isDragging ? g.pullPos.y : SLING_Y;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X - 16, SLING_Y - 6);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }

      // Trail
      for (let i = 0; i < g.trail.length; i++) {
        const tr = g.trail[i];
        const alpha = Math.max(0, (tr.life / 0.42) * 0.45);
        const rad = Math.max(2, tr.r * (i / g.trail.length));
        ctx.fillStyle = g.canDash ? `rgba(252, 165, 165, ${alpha})` : `rgba(251, 191, 36, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wind streaks around flying bird
      if (g.status === "flying" && g.activeBird && g.activeBird.launched) {
        const b = g.activeBird;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 150) {
          const ang = Math.atan2(b.vy, b.vx);
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(ang);
          ctx.strokeStyle = !g.canDash ? "rgba(253, 224, 71, 0.72)" : "rgba(255, 255, 255, 0.55)";
          ctx.lineCap = "round";
          for (let k = -1; k <= 1; k++) {
            const yOff = k * (b.r * 0.68);
            const wLen = Math.min(95, spd * 0.085) * (k === 0 ? 1.15 : 0.85);
            ctx.lineWidth = k === 0 ? 2.6 : 1.7;
            ctx.beginPath();
            ctx.moveTo(-b.r * 0.4, yOff);
            ctx.lineTo(-b.r * 0.4 - wLen, yOff);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Active Bird
      if (g.activeBird) {
        const b = g.activeBird;
        let hop = 0, sx = 1, sy = 1, tilt = 0;
        if (g.status === "aiming" && !g.isDragging && !b.launched) {
          const wave = Math.abs(Math.sin(g.animTime * 3.8));
          hop = wave * 6.0;
          sx = 1 + (1 - wave) * 0.08;
          sy = 1 - (1 - wave) * 0.06;
          tilt = Math.sin(g.animTime * 1.9) * 0.06;
        }
        ctx.save();
        ctx.translate(b.x, b.y - hop);
        ctx.rotate(b.launched ? Math.atan2(b.vy, b.vx) * 0.25 : tilt);
        ctx.scale(sx, sy);
        if (birdImg.complete && birdImg.naturalWidth > 0) drawCircularSprite(birdImg, b.r, "#fca5a5");
        else {
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Slingshot front fork & front band
      if (g.activeBird && !g.activeBird.launched) {
        const bx = g.isDragging ? g.pullPos.x : SLING_X;
        const by = g.isDragging ? g.pullPos.y : SLING_Y;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X + 16, SLING_Y - 4);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 28);
      ctx.lineTo(SLING_X + 16, SLING_Y - 4);
      ctx.stroke();

      // Shockwaves, particles, popups
      for (const sw of g.shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of g.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        if (p.rot) ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isShard) ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      for (const pop of g.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.font = "800 13px sans-serif";
        ctx.fillStyle = pop.color;
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // Screen-space wind speed lines
      if (g.windLines.length > 0) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.scale(dpr, dpr);
        ctx.translate(g.offsetX, g.offsetY);
        ctx.scale(g.scale, g.scale);
        for (const wl of g.windLines) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.65, wl.alpha)})`;
          ctx.lineWidth = wl.thick;
          ctx.beginPath();
          ctx.moveTo(wl.x, wl.y);
          ctx.lineTo(wl.x + wl.len, wl.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Return-to-slingshot pill when panned
      if (g.status === "aiming" && g.cameraX > 180) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.scale(dpr, dpr);
        ctx.translate(g.offsetX, g.offsetY);
        ctx.scale(g.scale, g.scale);
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
        ctx.lineWidth = 1.2;
        ctx.fillRect(10, 10, 114, 24);
        ctx.strokeRect(10, 10, 114, 24);
        ctx.fillStyle = "#fde68a";
        ctx.font = "700 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("◀ 새총으로 돌아가기", 67, 22);
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = box!.clientWidth;
      const h = box!.clientHeight;
      canvas!.width = Math.max(1, Math.floor(w * dpr));
      canvas!.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.baseScale = h / VIEW_H;
      g.scale = g.baseScale * g.zoom;
      g.viewW = w / g.scale;
      g.viewH = h / g.scale;
      g.offsetX = 0;
      g.offsetY = 0;
      draw();
    }

    function toWorldPos(clientX: number, clientY: number) {
      const rect = canvas!.getBoundingClientRect();
      return {
        x: (clientX - rect.left - g.offsetX) / g.scale + g.cameraX,
        y: (clientY - rect.top - g.offsetY) / g.scale + g.cameraY,
      };
    }

    const onPointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (g.status === "flying") {
        triggerDash();
        return;
      }
      if (g.status !== "aiming" || !g.activeBird) return;
      const rect = canvas.getBoundingClientRect();
      const vx = (e.clientX - rect.left - g.offsetX) / g.scale;
      const vy = (e.clientY - rect.top - g.offsetY) / g.scale;
      if (g.cameraX > 180 && vx >= 10 && vx <= 124 && vy >= 10 && vy <= 34) {
        g.manualCam = false;
        return;
      }
      const pos = toWorldPos(e.clientX, e.clientY);
      if (Math.hypot(pos.x - SLING_X, pos.y - SLING_Y) <= 95 && pos.x <= SLING_X + 95) {
        g.isDragging = true;
        g.manualCam = false;
        setDragging(true);
        try { canvas.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      g.isPanning = true;
      g.manualCam = true;
      g.panStart = { x: e.clientX, camX: g.cameraX };
      setDragging(true);
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    };

    const onPointerMove = (e: PointerEvent) => {
      if (g.isPanning && g.status === "aiming") {
        const dx = (e.clientX - g.panStart.x) / g.scale;
        g.cameraX = Math.max(0, Math.min(WORLD_W - g.viewW, g.panStart.camX - dx));
        return;
      }
      if (!g.isDragging || g.status !== "aiming" || !g.activeBird) return;
      const pos = toWorldPos(e.clientX, e.clientY);
      let dx = pos.x - SLING_X;
      let dy = pos.y - SLING_Y;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_PULL) {
        dx = (dx / dist) * MAX_PULL;
        dy = (dy / dist) * MAX_PULL;
      }
      if (dx > 24) dx = 24;
      g.pullPos = { x: SLING_X + dx, y: SLING_Y + dy };
      g.activeBird.x = g.pullPos.x;
      g.activeBird.y = g.pullPos.y;
    };

    const endDrag = () => {
      if (g.isPanning) {
        g.isPanning = false;
        setDragging(false);
        return;
      }
      if (!g.isDragging) return;
      g.isDragging = false;
      setDragging(false);
      launchBird();
    };

    const onWheel = (e: WheelEvent) => {
      if (g.status !== "aiming") return;
      e.preventDefault();
      g.manualCam = true;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      g.cameraX = Math.max(0, Math.min(WORLD_W - g.viewW, g.cameraX + delta * 0.7));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.code === "Space") {
        if (g.status === "flying") {
          e.preventDefault();
          sfx.unlock();
          triggerDash();
        }
      } else if ((e.key === "r" || e.key === "R") && g.status !== "menu") {
        setOverlay((o) => ({ ...o, visible: false }));
        setupLevel(g.levelIdx);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", resizeCanvas);

    engineApiRef.current = {
      handleOverlayAction: () => {
        sfx.unlock();
        setOverlay((o) => ({ ...o, visible: false }));
        if (g.status === "menu" || g.status === "victory") {
          g.stageScores = new Array(LEVELS.length).fill(0);
          g.stageClearedFlags = new Array(LEVELS.length).fill(false);
          g.score = 0;
          g.stagesCleared = 0;
          setSubmittedMsg("");
          setupLevel(0);
        } else if (g.status === "levelclear") {
          setupLevel(g.levelIdx + 1);
        }
      },
      restartStage: () => {
        sfx.unlock();
        setOverlay((o) => ({ ...o, visible: false }));
        setupLevel(g.levelIdx);
      },
    };

    setupLevel(0);
    g.status = "menu";
    resizeCanvas();

    const loop = (ts: number) => {
      if (!g.lastTime) g.lastTime = ts;
      const dt = Math.min(0.033, (ts - g.lastTime) / 1000);
      g.lastTime = ts;
      update(dt);
      draw();
      g.rafId = requestAnimationFrame(loop);
    };
    g.rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(g.rafId);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [submitScore]);

  const toggleMute = () => {
    const sfx = sfxRef.current!;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  return (
    <main>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <span>서주리 퇴임 작전</span>
        <button
          type="button"
          onClick={() => boardRef.current?.scrollIntoView({ behavior: "smooth" })}
        >
          결과판 ↓
        </button>
      </div>

      <div className={styles.wrap}>
        <div className={styles.hud}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>LEVEL</span>
            <span className={styles.statVal}>{hud.level} / 3</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>SCORE</span>
            <span className={styles.statVal}>{hud.score.toLocaleString()}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>BIRDS</span>
            <span className={styles.statVal}>{hud.birds}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>TARGETS</span>
            <span className={styles.statVal}>{hud.targets}</span>
          </div>
        </div>

        <div ref={boxRef} className={styles.stageBox}>
          <canvas
            ref={canvasRef}
            className={`${styles.canvas} ${dragging ? styles.canvasDragging : ""}`}
          />

          {overlay.visible && (
            <div className={styles.overlay}>
              <div className={styles.overlayCard}>
                <p className={styles.overlayKicker}>{overlay.kicker}</p>
                <h2 className={styles.overlayTitle}>{overlay.title}</h2>
                <p className={styles.overlayDesc} style={{ whiteSpace: "pre-line" }}>
                  {overlay.desc}
                </p>

                {overlay.showScore && (
                  <div className={styles.overlayScoreBox}>
                    <span className={styles.overlayScoreLabel}>{overlay.scoreLabel}</span>
                    <span className={styles.overlayScoreVal}>{overlay.scoreText}</span>
                  </div>
                )}

                <div className={styles.overlayActions}>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => engineApiRef.current?.handleOverlayAction()}
                  >
                    {overlay.btnText}
                  </button>
                  {overlay.isFinal && (
                    <button
                      type="button"
                      className="btn sm ghost"
                      onClick={handleShare}
                    >
                      결과 공유하기 📤
                    </button>
                  )}
                </div>
                {submitting && <p className={styles.toast}>결과판에 점수 등록 중...</p>}
                {submittedMsg && <p className={styles.toast}>{submittedMsg}</p>}
                {shareMsg && <p className={styles.toast}>{shareMsg}</p>}
              </div>
            </div>
          )}
        </div>

        <div className={styles.controlsBar}>
          <button
            type="button"
            className={styles.ctrlBtn}
            onClick={() => engineApiRef.current?.restartStage()}
          >
            ↻ 이번 탄 다시하기
          </button>
          <span className="muted" style={{ fontSize: 11, fontWeight: 700 }}>
            배경 드래그로 요새 미리보기
          </span>
          <button type="button" className={styles.ctrlBtn} onClick={toggleMute}>
            {muted ? "🔇 음소거" : "🔊 효과음"}
          </button>
        </div>

        <section ref={boardRef} className="card" style={{ padding: 14 }}>
          <div className={styles.boardHeader}>
            <div>
              <p className="eyebrow" style={{ margin: "0 0 2px" }}>LEADERBOARD</p>
              <h2 className="display" style={{ fontSize: 22 }}>
                서주리 퇴임 작전 결과판
              </h2>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {totalPlayers > 0 && <span className="chip">{totalPlayers}명 참가</span>}
              <button type="button" className={styles.ctrlBtn} onClick={handleShare}>
                공유
              </button>
            </div>
          </div>

          {myBest && (
            <div
              style={{
                border: "2px solid var(--red)",
                background: "#fff5f4",
                padding: "8px 10px",
                marginBottom: 10,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              <span>
                내 최고 기록: <b style={{ color: "var(--red)" }}>{myBest.rank}위</b> ({myBest.stagesCleared}/3 제압)
              </span>
              <span>{myBest.score.toLocaleString()}점</span>
            </div>
          )}

          {loadingBoard ? (
            <p className="muted" style={{ textAlign: "center", fontSize: 13 }}>
              결과판을 불러오는 중...
            </p>
          ) : entries.length === 0 ? (
            <p className="muted" style={{ textAlign: "center", fontSize: 13 }}>
              아직 등록된 점수가 없어요. 첫 번째 퇴임 확정자가 되어 보세요!
            </p>
          ) : (
            <div className={styles.boardList}>
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className={`${styles.boardRow} ${entry.isMe ? styles.boardRowMe : ""}`}
                >
                  <span
                    className={`${styles.rankNum} ${entry.rank <= 3 ? styles.rankTop : ""}`}
                  >
                    {entry.rank}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 14 }}>{entry.nickname}</strong>
                      {entry.isMe && <span className="chip">나</span>}
                      {entry.allCleared && <span className="stamp">퇴임 확정</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      제압 {entry.stagesCleared}/3 스테이지
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong style={{ fontSize: 15, color: entry.allCleared ? "var(--red)" : "var(--ink)" }}>
                      {entry.score.toLocaleString()}
                    </strong>
                    <div className="muted" style={{ fontSize: 10 }}>
                      / {entry.maxScore.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
