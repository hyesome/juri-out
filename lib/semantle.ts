import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * data/semantle/NNN.json 형식 (scripts/build_semantle.py 가 생성)
 * { "answer": "회장", "top": [1위 유사도, 10위, 1000위], "words": { "단어": [유사도(0~100), 순위] } }
 * 순위는 정답을 뺀 가장 가까운 단어가 1위, 1000위까지만 기록하고 그 밖은 0 입니다.
 */
export type Puzzle = { answer: string; top: [number, number, number]; words: Record<string, [number, number]> };

const DIR = path.join(process.cwd(), "data", "semantle");
const START = Date.UTC(2026, 11, 13); // 첫 퍼즐 날짜 (KST 기준 하루 단위, 2026-12-13 = 제1회)

let cache: { files: string[] } | null = null;

/** 환경 변수 SEMANTLE_TEST=1 이면 실제 정답 대신 data/semantle/test.json 만 냄 (출시 전 테스트용) */
export const isTestMode = () => process.env.SEMANTLE_TEST === "1";

export async function todayPuzzle(): Promise<{ no: number; puzzle: Puzzle; test?: boolean } | null> {
  if (isTestMode()) {
    const raw = await readFile(path.join(DIR, "test.json"), "utf8").catch(() => null);
    return raw ? { no: 0, puzzle: JSON.parse(raw) as Puzzle, test: true } : null;
  }
  if (!cache) {
    const files = (await readdir(DIR).catch(() => [] as string[])).filter((f) => /^\d+\.json$/.test(f)).sort();
    cache = { files };
  }
  if (cache.files.length === 0) return null;
  const kstDay = Math.floor((Date.now() + 9 * 3600_000 - START) / 86_400_000);
  const idx = ((kstDay % cache.files.length) + cache.files.length) % cache.files.length;
  const puzzle = JSON.parse(await readFile(path.join(DIR, cache.files[idx]), "utf8")) as Puzzle;
  return { no: kstDay + 1, puzzle };
}

export function normalize(word: string): string {
  return word.trim().replace(/\s+/g, "").normalize("NFC");
}
