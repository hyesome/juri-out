"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./sign.module.css";

type Item = { id: number; name: string; message: string; photos: string[]; date: string };

export default function SignBoard({ items, mineId }: { items: Item[]; mineId: number | null }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <main className={styles.wrap}>
      <div className="topbar">
        <Link href="/">← 본부로</Link>
        <span className="chip">서명 {items.length}명</span>
      </div>

      <header className={`${styles.head} ${collapsed ? styles.collapsed : ""}`}>
        <div className={styles.headText}>
          <p className={`eyebrow ${styles.eyebrow}`}>01 · 롤링페이퍼</p>
          <h1 className={`display ${styles.title}`}>퇴임 촉구 서명부</h1>
        </div>
        <span className="chip">{items.length}명 촉구 중</span>
      </header>
      <div className={styles.sortRow}>
        <span>접수된 촉구문</span>
        <span className="muted">최신순</span>
      </div>

      <div className={`scroll ${styles.list}`} onScroll={(e) => setCollapsed(e.currentTarget.scrollTop > 24)}>
        {items.length === 0 ? (
          <p className="empty">아직 접수된 촉구문이 없습니다.<br />첫 번째로 서명해 주세요!</p>
        ) : (
          <div className={styles.grid}>
            {items.map((it) => (
              <Link key={it.id} href={`/sign/${it.id}`} className={`card ${styles.card}`}>
                <p className={styles.msg} style={{ WebkitLineClamp: it.photos.length ? 2 : 4 }}>{it.message}</p>
                {it.photos.length > 0 && (
                  <div className={styles.thumbs}>
                    {it.photos.slice(0, 4).map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={src} alt="" className={styles.thumb} loading="lazy" />
                    ))}
                    {it.photos.length > 4 && <span className={styles.more}>+{it.photos.length - 4}</span>}
                  </div>
                )}
                <div className={styles.foot}>
                  <span>
                    <b className={styles.name}>{it.name}</b>
                    <span className={styles.date}>{it.date}</span>
                  </span>
                  <span className="stamp">촉구</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="cta-bar">
        <Link href="/sign/write" className="btn">{mineId ? "내 촉구문 수정하기" : "서명하러 가기"}</Link>
      </div>
    </main>
  );
}
