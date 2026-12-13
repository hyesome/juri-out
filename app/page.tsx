import Link from "next/link";
import { cookies } from "next/headers";
import { NICK_COOKIE } from "@/lib/device";
import { OPEN_GAMES } from "@/lib/games";
import { countSignatures } from "@/lib/signatures";

export const dynamic = "force-dynamic";

const NAV = [
  { no: "01", href: "/sign", title: "퇴임 촉구 서명", desc: "회장에게 남기고 싶은 말과 사진들을 남겨주세요" },
  { no: "02", href: "/evidence", title: "퇴임 촉구 근거 모음집", desc: "촉구 서명에 담긴 서주리 사진 모음" },
  { no: "03", href: "/games", title: "미니게임", desc: OPEN_GAMES.map((g) => g.title).join(" · ") },
];

export default async function Home() {
  const count = await countSignatures().catch(() => null);
  let nickname = "";
  try {
    nickname = decodeURIComponent((await cookies()).get(NICK_COOKIE)?.value ?? "");
  } catch {}
  return (
    <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <div className="topbar">
        <span>서주리 회장 퇴임 촉구 본부</span>
        {count !== null && <span className="chip">서명 {count}명</span>}
      </div>
      <section style={{ padding: "28px 16px 20px", borderBottom: "3px solid var(--ink)" }}>
        {nickname && (
          <p style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 700 }}>
            <b style={{ color: "var(--red)" }}>{nickname}</b> 님, 어서 오세요 ·{" "}
            <Link href="/nickname?next=/" style={{ textDecoration: "underline" }}>닉네임 바꾸기</Link>
          </p>
        )}
        <p className="eyebrow">함께 마음을 모아요</p>
        <h1 className="display" style={{ fontSize: "min(7.6vw, 36px)", margin: "10px 0 14px", whiteSpace: "nowrap" }}>
          서주리 <span style={{ color: "var(--red)" }}>회장 퇴임</span> 촉구한다!
        </h1>
        <p style={{ fontWeight: 700, lineHeight: 1.6, margin: 0 }}>
          그동안 정말 수고 많으셨습니다.
          <br />
          고마운 마음을 모아 전달합니다.
        </p>
      </section>
      <nav>
        {NAV.map((n) => (
          <Link key={n.no} href={n.href} style={{ display: "flex", gap: 14, alignItems: "center", padding: "18px 16px", borderBottom: "2px solid var(--ink)" }}>
            <span className="display" style={{ fontSize: 28, color: "var(--red)", width: 40 }}>{n.no}</span>
            <span style={{ flex: 1 }}>
              <span className="display" style={{ fontSize: 22, display: "block" }}>{n.title}</span>
              <span className="muted" style={{ fontSize: 13 }}>{n.desc}</span>
            </span>
            <span style={{ fontWeight: 900 }}>→</span>
          </Link>
        ))}
      </nav>
      <div style={{ padding: "24px 16px 32px", marginTop: "auto" }}>
        <Link href="/sign/write" className="btn">지금 서명하기</Link>
      </div>
    </main>
  );
}
