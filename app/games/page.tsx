import Link from "next/link";
import { OPEN_GAMES } from "@/lib/games";


export default function GamesPage() {
  return (
    <main>
      <div className="topbar">
        <Link href="/">← 본부로</Link>
        <span>03 · 미니게임</span>
      </div>
      <div className="page">
        <h1 className="display" style={{ fontSize: 34, margin: "6px 0 20px" }}>
          쉬어가는
          <br />
          <span style={{ color: "var(--red)" }}>미니게임</span>
        </h1>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {OPEN_GAMES.map((g) => (
            <Link key={g.href} href={g.href} className="card" style={{ display: "flex", gap: 14, padding: 16, alignItems: "center" }}>
              <span className="display" style={{ fontSize: 34, color: "var(--red)", width: 36 }}>{g.no}</span>
              <span style={{ flex: 1 }}>
                <span className="display" style={{ fontSize: 22, display: "block" }}>{g.title}</span>
                <span className="muted" style={{ fontSize: 13 }}>{g.desc}</span>
              </span>
              <span style={{ fontWeight: 900 }}>→</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
