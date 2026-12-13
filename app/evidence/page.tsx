import Link from "next/link";
import { listEvidence } from "@/lib/signatures";
import Gallery from "./Gallery";

export const dynamic = "force-dynamic";

export default async function EvidencePage() {
  const photos = await listEvidence();
  return (
    <main>
      <div className="topbar">
        <Link href="/">← 본부로</Link>
        <span className="chip">근거 {photos.length}장</span>
      </div>
      <div className="page">
        <p className="eyebrow">02 · 갤러리</p>
        <h1 className="display" style={{ fontSize: 30, margin: "6px 0 10px" }}>퇴임 촉구 근거 모음집</h1>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 18px" }}>
          촉구 서명에 첨부된 사진을 모았습니다. 사진을 누르면 그 촉구문으로 이동해요.
        </p>
        <Gallery
          photos={photos.map((p) => ({
            ...p,
            date: new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(p.createdAt)),
          }))}
        />
      </div>
      <div className="cta-bar">
        <Link href="/sign/write" className="btn">사진 보내러 가기 →</Link>
      </div>
    </main>
  );
}
