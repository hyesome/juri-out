import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";
import { NICK_COOKIE, NICK_MAX } from "@/lib/device";

export const dynamic = "force-dynamic";

type ScoreRow = {
  id: number;
  device_id: string;
  nickname: string;
  score: number;
  max_score: number;
  stages_cleared: number;
  all_cleared: boolean;
  created_at: string;
};

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

function readNickCookie(raw: string | undefined): string {
  if (!raw) return "";
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return "";
  }
}

function compareRank(a: ScoreRow, b: ScoreRow): number {
  if (a.all_cleared !== b.all_cleared) return a.all_cleared ? -1 : 1;
  if (a.score !== b.score) return b.score - a.score;
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
}

export async function GET() {
  const me = await deviceId();
  const cookieStore = await cookies();
  const myNickname = readNickCookie(cookieStore.get(NICK_COOKIE)?.value);

  try {
    const { data, error } = await db()
      .from("slingshot_scores")
      .select("id, device_id, nickname, score, max_score, stages_cleared, all_cleared, created_at")
      .order("all_cleared", { ascending: false })
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(300);

    if (error) {
      return bad("결과판을 불러오지 못했어요.", 500);
    }

    const bestByDevice = new Map<string, ScoreRow>();
    for (const row of (data ?? []) as ScoreRow[]) {
      const prev = bestByDevice.get(row.device_id);
      if (!prev || compareRank(row, prev) < 0) {
        bestByDevice.set(row.device_id, row);
      }
    }

    const ranked = Array.from(bestByDevice.values()).sort(compareRank);
    const top = ranked.slice(0, 30).map((r, idx) => ({
      rank: idx + 1,
      id: r.id,
      nickname: r.nickname,
      score: r.score,
      maxScore: r.max_score,
      stagesCleared: r.stages_cleared,
      allCleared: r.all_cleared,
      createdAt: r.created_at,
      isMe: !!me && r.device_id === me,
    }));

    const myIndex = me ? ranked.findIndex((r) => r.device_id === me) : -1;
    const myBest =
      myIndex >= 0
        ? {
            rank: myIndex + 1,
            nickname: ranked[myIndex].nickname,
            score: ranked[myIndex].score,
            maxScore: ranked[myIndex].max_score,
            stagesCleared: ranked[myIndex].stages_cleared,
            allCleared: ranked[myIndex].all_cleared,
          }
        : null;

    return NextResponse.json({
      entries: top,
      totalPlayers: ranked.length,
      myBest,
      myNickname,
    });
  } catch {
    return bad("결과판을 불러오지 못했어요.", 500);
  }
}

export async function POST(request: Request) {
  const device = await deviceId();
  if (!device) {
    return bad("이 기기를 알아보지 못했어요. 새로고침 후 다시 시도해 주세요.", 401);
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return bad("잘못된 요청입니다.");
  }

  const cookieStore = await cookies();
  let nickname = readNickCookie(cookieStore.get(NICK_COOKIE)?.value);
  if (!nickname && typeof body.nickname === "string") {
    nickname = body.nickname.trim();
  }
  if (!nickname || nickname.length > NICK_MAX) {
    return bad("닉네임을 먼저 정해 주세요.");
  }

  const score = Number(body.score);
  const maxScore = Number(body.maxScore);
  const stagesCleared = Number(body.stagesCleared);
  const allCleared = Boolean(body.allCleared);

  if (
    !Number.isInteger(score) ||
    !Number.isInteger(maxScore) ||
    !Number.isInteger(stagesCleared) ||
    maxScore <= 0 ||
    score < 0 ||
    score > maxScore ||
    stagesCleared < 0 ||
    stagesCleared > 3
  ) {
    return bad("점수 형식이 올바르지 않습니다.");
  }

  try {
    const { data, error } = await db()
      .from("slingshot_scores")
      .insert({
        device_id: device,
        nickname,
        score,
        max_score: maxScore,
        stages_cleared: stagesCleared,
        all_cleared: allCleared,
      })
      .select("id")
      .single();

    if (error || !data) {
      return bad("점수를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    }

    return NextResponse.json({ id: data.id, ok: true });
  } catch {
    return bad("점수를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
