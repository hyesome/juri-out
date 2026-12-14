import Link from "next/link";
import { listFaces, parseSort } from "@/lib/faces";
import styles from "./gallery.module.css";

export const dynamic = "force-dynamic";

export default async function FaceGalleryPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const sort = parseSort((await searchParams).sort);
  const faces = await listFaces(sort);
  const q = sort === "new" ? "?sort=new" : "";
  return (
    <main>
      <div className="topbar">
        <Link href="/games">← 게임 목록</Link>
        <span>얘야 얼굴이 왜그러니</span>
      </div>
      <div className={styles.head}>
        <p className="eyebrow" style={{ margin: 0 }}>얼굴 모음집 · {faces.length}장</p>
        <h1 className={`display ${styles.title}`}>
          얘야 얼굴이
          <br />
          왜그러니 <span style={{ color: "var(--red)" }}>모음집</span>
        </h1>
        <nav className={styles.toggle} aria-label="정렬">
          <Link href="/games/face/gallery" className={sort === "popular" ? styles.on : undefined} replace>인기순</Link>
          <Link href="/games/face/gallery?sort=new" className={sort === "new" ? styles.on : undefined} replace>최신순</Link>
        </nav>
      </div>
      {faces.length === 0 ? (
        <p className={styles.empty}>
          아직 걸린 얼굴이 없어요.
          <br />첫 번째 서주리를 만들어 주세요!
        </p>
      ) : (
        <div className={styles.grid}>
          {faces.map((f, i) => (
            <Link key={f.id} href={`/games/face/gallery/${f.id}${q}`} className={styles.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`${f.nickname} 님의 얼굴`} loading={i < 4 ? "eager" : "lazy"} />
              {sort === "popular" && i === 0 && f.likes > 0 && <span className={styles.rank}>1위</span>}
              <div className={styles.meta}>
                <b>{f.nickname} 님</b>
                <span className={styles.heart}>♥ {f.likes}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <div className="cta-bar">
        <Link href="/games/face" className="btn">나도 만들러 가기</Link>
      </div>
    </main>
  );
}
