import { NextResponse } from "next/server";
import { normalize, todayPuzzle } from "@/lib/semantle";

export const dynamic = "force-dynamic";

// GET: 오늘 퍼즐 정보 (정답은 보내지 않음)
// POST {guess} → 유사도/순위, POST {giveUp:true} → 정답, POST {hint:n} → n위 단어
export async function GET() {
  const t = await todayPuzzle();
  if (!t) return NextResponse.json({ ready: false });
  return NextResponse.json({ ready: true, no: t.no, top: t.puzzle.top, test: !!t.test });
}

export async function POST(request: Request) {
  const t = await todayPuzzle();
  if (!t) return NextResponse.json({ ready: false }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { guess?: string; giveUp?: boolean; hint?: number };
  if (body.giveUp) return NextResponse.json({ answer: t.puzzle.answer });
  if (typeof body.hint === "number") {
    const rank = Math.max(1, Math.min(1000, Math.floor(body.hint)));
    const found = Object.entries(t.puzzle.words).find(([, [, r]]) => r === rank);
    return NextResponse.json(found ? { word: found[0], similarity: found[1][0], rank } : { error: "힌트가 없어요." });
  }
  const word = normalize(body.guess ?? "");
  if (!word) return NextResponse.json({ error: "단어를 입력하세요." }, { status: 400 });
  if (word === t.puzzle.answer) return NextResponse.json({ word, similarity: 100, rank: 0, correct: true });
  const hit = t.puzzle.words[word];
  if (!hit) return NextResponse.json({ word, unknown: true });
  return NextResponse.json({ word, similarity: hit[0], rank: hit[1] });
}
