import { cookies } from "next/headers";
import { NICK_COOKIE } from "@/lib/device";
import NicknameForm from "./NicknameForm";

export const dynamic = "force-dynamic";

export default async function NicknamePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/nickname") ? next : "/";
  const raw = (await cookies()).get(NICK_COOKIE)?.value;
  let current = "";
  try {
    current = raw ? decodeURIComponent(raw) : "";
  } catch {}
  return (
    <main className="page" style={{ paddingTop: 72 }}>
      <p className="eyebrow">{current ? "닉네임 바꾸기" : "처음 오셨군요"}</p>
      <h1 className="display" style={{ fontSize: 40, margin: "8px 0 12px" }}>
        촉구인 등록
        <br />
        <span style={{ color: "var(--red)" }}>닉네임을 정해 주세요</span>
      </h1>
      <p className="muted" style={{ lineHeight: 1.6, marginBottom: 24 }}>
        서명부와 얼굴 게임에 이 이름으로 남아요.
        <br />
        로그인은 없고, 이 기기에만 기억해 둬요.
      </p>
      <NicknameForm next={safeNext} initial={current} />
    </main>
  );
}
