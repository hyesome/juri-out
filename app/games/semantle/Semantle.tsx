"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./semantle.module.css";

type Info = { ready: false } | { ready: true; no: number; top: [number, number, number]; test?: boolean };
type Guess = { n: number; word: string; similarity: number; rank: number; correct?: boolean };

const KEY = (no: number) => (no === 0 ? "semantle-test" : `semantle-${no}`);

function RankCell({ g }: { g: Guess }) {
  if (g.correct) return <span className={styles.correct}>정답!</span>;
  if (!g.rank) return <span className="muted">1000위 밖</span>;
  return (
    <span className={styles.rankCell}>
      <span className={styles.bar}><span style={{ width: `${((1001 - g.rank) / 1000) * 100}%` }} /></span>
      {g.rank}위
    </span>
  );
}

export default function Semantle() {
  const [info, setInfo] = useState<Info | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [last, setLast] = useState<Guess | null>(null);
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/semantle")
      .then((r) => r.json())
      .then((d: Info) => {
        setInfo(d);
        if (d.ready) {
          const saved = localStorage.getItem(KEY(d.no));
          if (saved) {
            const s = JSON.parse(saved) as { guesses: Guess[]; answer: string | null };
            setGuesses(s.guesses);
            setAnswer(s.answer);
          }
        }
      })
      .catch(() => setInfo({ ready: false }));
  }, []);

  useEffect(() => {
    if (info?.ready) localStorage.setItem(KEY(info.no), JSON.stringify({ guesses, answer }));
  }, [info, guesses, answer]);

  const solved = guesses.some((g) => g.correct);

  async function post(body: object) {
    const res = await fetch("/api/semantle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return res.json();
  }

  function addGuess(d: { word: string; similarity: number; rank: number; correct?: boolean }) {
    const existing = guesses.find((g) => g.word === d.word);
    if (existing) {
      setLast(existing);
      setMsg(`‘${d.word}’ 은(는) 이미 추측했어요.`);
      return;
    }
    const g: Guess = { n: guesses.length + 1, ...d };
    setGuesses((prev) => [...prev, g]);
    setLast(g);
    if (d.correct) {
      setAnswer(d.word);
      setMsg(`${g.n}번 만에 맞혔어요!`);
    }
  }

  async function guess(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    setMsg("");
    const d = await post({ guess: input });
    setBusy(false);
    setInput("");
    if (d.error) return setMsg(d.error);
    if (d.unknown) return setMsg(`‘${d.word}’ 은(는) 사전에 없는 단어예요.`);
    addGuess(d);
  }

  async function hint() {
    const best = guesses.filter((g) => g.rank > 0).reduce((m, g) => Math.min(m, g.rank), 1001);
    const target = best > 1000 ? 1000 : Math.max(1, Math.floor(best / 2));
    const d = await post({ hint: target });
    if (d.error) return setMsg(d.error);
    setMsg(`힌트: ${d.rank}위 단어는 ‘${d.word}’`);
    addGuess(d);
  }

  async function giveUp() {
    const d = await post({ giveUp: true });
    setAnswer(d.answer);
    setMsg(`오늘의 정답은 ‘${d.answer}’ 였어요.`);
  }

  const sorted = [...guesses].sort((a, b) => b.similarity - a.similarity);

  return (
    <main>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <span>A · 서맨틀</span>
      </div>
      <div className="page">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", margin: "4px 0 6px" }}>
          <h1 className="display" style={{ fontSize: 30, margin: 0 }}>서맨틀 {info?.ready ? (info.test ? "테스트" : `제${info.no}회`) : ""}</h1>
          <span className="chip">시도 {guesses.length}회</span>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: "0 0 14px" }}>뜻이 가까울수록 유사도가 높아요. 오늘의 비밀 단어를 맞혀 보세요.</p>

        {info && !info.ready ? (
          <p className="empty card">오늘의 퍼즐을 준비 중이에요.<br />조금만 기다려 주세요!</p>
        ) : (
          <>
            {info?.ready && (
              <div className={styles.stats}>
                {(["1위", "10위", "1000위"] as const).map((l, i) => (
                  <div key={l}>
                    <span className="muted">{l}</span>
                    <b>{info.top[i].toFixed(2)}</b>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={guess} className={styles.form}>
              <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="단어 입력" disabled={!info?.ready || solved} />
              <button className="btn sm" style={{ width: 90 }} disabled={busy || !input.trim() || solved}>추측</button>
            </form>
            {msg && <p className={styles.msg}>{msg}</p>}
            {last && (
              <div className={`card ${styles.last}`}>
                <span className="eyebrow">방금 추측</span>
                <div className={styles.row}>
                  <b className="display" style={{ fontSize: 22 }}>{last.word}</b>
                  <span>{last.similarity.toFixed(2)}</span>
                  <RankCell g={last} />
                </div>
              </div>
            )}
            <div className={`scroll ${styles.tableWrap}`}>
              <table className={styles.table}>
                <thead>
                  <tr><th>#</th><th>단어</th><th>유사도</th><th>순위</th></tr>
                </thead>
                <tbody>
                  {sorted.map((g) => (
                    <tr key={g.word} className={last?.word === g.word ? styles.hl : undefined}>
                      <td>{g.n}</td>
                      <td><b>{g.word}</b></td>
                      <td>{g.similarity.toFixed(2)}</td>
                      <td><RankCell g={g} /></td>
                    </tr>
                  ))}
                  {sorted.length === 0 && (
                    <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 20 }}>아직 추측한 단어가 없어요.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {answer && !solved && <p className={styles.answer}>정답: {answer}</p>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
              <button className="btn ghost sm" onClick={hint} disabled={!info?.ready || solved || !!answer}>힌트 보기</button>
              <button className="btn dark sm" onClick={giveUp} disabled={!info?.ready || solved || !!answer}>포기하고 정답 보기</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
