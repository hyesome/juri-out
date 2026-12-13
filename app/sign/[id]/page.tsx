import Link from "next/link";
import { notFound } from "next/navigation";
import { getSignature } from "@/lib/signatures";
import { deviceId } from "@/lib/device-server";
import OwnerActions from "./OwnerActions";
import styles from "./detail.module.css";

export const dynamic = "force-dynamic";

export default async function SignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const num = Number(id);
  if (!Number.isInteger(num)) notFound();
  const found = await getSignature(num, await deviceId());
  if (!found) notFound();
  const { sig, no, prevId, nextId, mine, hasPassword } = found;
  const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" }).format(new Date(sig.createdAt));

  return (
    <main className={styles.wrap}>
      <div className="topbar">
        <Link href="/sign">← 목록으로</Link>
        <span className={styles.topRight}>
          <span>촉구문 제{no}호</span>
          {(hasPassword || mine) && <OwnerActions id={sig.id} needsPassword={hasPassword} />}
        </span>
      </div>
      <div className="page">
        <h2 className="display" style={{ fontSize: 34, margin: "8px 0 22px" }}>
          서주리의 회장 퇴임을
          <br />
          <span style={{ color: "var(--red)" }}>촉구합니다!</span>
        </h2>
        <article className={`card ${styles.msgCard}`}>
          <span className={`stamp big ${styles.stamp}`}>촉구 접수</span>
          <p className={styles.msg}>{sig.message}</p>
        </article>
        {sig.photos.length > 0 && (
          <section className={styles.photos}>
            <p className="eyebrow">첨부된 근거 {sig.photos.length}장</p>
            {sig.photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt={`첨부 사진 ${i + 1}`} className={styles.photo} />
            ))}
          </section>
        )}
        <footer className={styles.signer}>
          <span className="muted">{date}</span>
          <span>
            <b className="display" style={{ fontSize: 24 }}>{sig.name}</b> 님
          </span>
        </footer>
        <nav className={styles.pager}>
          {prevId ? <Link href={`/sign/${prevId}`} className="btn ghost sm">← 이전 촉구문</Link> : <span />}
          {nextId ? <Link href={`/sign/${nextId}`} className="btn ghost sm">다음 촉구문 →</Link> : <span />}
        </nav>
      </div>
    </main>
  );
}
