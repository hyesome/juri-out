import Link from "next/link";

// 완성 전인 게임은 ready: false 로 목록에서 숨김 (주소로는 들어갈 수 있음)
const GAMES = [
  { href: "/games/semantle", no: "A", title: "서맨틀", desc: "오늘의 비밀 단어를 의미 유사도로 맞혀 보세요.", ready: true },
  { href: "/games/face", no: "B", title: "얘야 얼굴이 왜그러니", desc: "눈·코·입 룰렛을 멈춰 서주리 얼굴을 완성!", ready: false },
  { href: "/games/slingshot", no: "C", title: "날려라 서듈 (가제)", desc: "새총으로 서듈을 날려 퇴임 서류 탑을 무너뜨리세요.", ready: false },
];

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
          {GAMES.filter((g) => g.ready).map((g) => (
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
