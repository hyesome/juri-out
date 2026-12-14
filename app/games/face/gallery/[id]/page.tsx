import Link from "next/link";
import { notFound } from "next/navigation";
import { getFace, parseSort } from "@/lib/faces";
import { deviceId } from "@/lib/device-server";
import FaceActions, { LikeButton } from "./FaceActions";
import styles from "../gallery.module.css";

export const dynamic = "force-dynamic";

export default async function FaceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const num = Number((await params).id);
  if (!Number.isInteger(num)) notFound();
  const sort = parseSort((await searchParams).sort);
  const found = await getFace(num, sort, await deviceId());
  if (!found) notFound();
  const { face, no, prevId, nextId, mine, liked } = found;
  const q = sort === "new" ? "?sort=new" : "";
  const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(face.createdAt));

  return (
    <main>
      <div className="topbar">
        <Link href={`/games/face/gallery${q}`}>← 모음집</Link>
        {mine ? <FaceActions id={face.id} back={`/games/face/gallery${q}`} /> : <span />}
      </div>
      <div className={styles.detail}>
        <p className="eyebrow" style={{ margin: "0 0 4px" }}>얼굴 모음집 제{no}호</p>
        <h1 className="display" style={{ fontSize: 26, margin: "0 0 14px" }}>{face.nickname} 님의 서주리</h1>
        <div className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={face.url} alt={`${face.nickname} 님이 만든 서주리 얼굴`} />
        </div>
        <div className={styles.row}>
          <span className="muted" style={{ fontSize: 13 }}>{date}</span>
          <LikeButton key={face.id} id={face.id} liked={liked} likes={face.likes} />
        </div>
        <nav className={styles.pager}>
          {prevId ? <Link href={`/games/face/gallery/${prevId}${q}`} className="btn ghost sm">← 이전 얼굴</Link> : <span />}
          {nextId ? <Link href={`/games/face/gallery/${nextId}${q}`} className="btn ghost sm">다음 얼굴 →</Link> : <span />}
        </nav>
      </div>
    </main>
  );
}
