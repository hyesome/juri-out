"use client";

import Link from "next/link";
import { useState } from "react";

type Photo = { url: string; signatureId: number; name: string; date: string };

export default function Gallery({ photos }: { photos: Photo[] }) {
  const [order, setOrder] = useState<"new" | "old">("new");
  const list = order === "new" ? photos : [...photos].reverse();

  if (photos.length === 0) return <p className="empty">아직 모인 근거가 없습니다.<br />서명할 때 사진을 첨부해 주세요.</p>;

  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {(["new", "old"] as const).map((o) => (
          <button
            key={o}
            onClick={() => setOrder(o)}
            style={{ border: "2px solid var(--ink)", padding: "6px 12px", fontWeight: 900, fontSize: 13, background: order === o ? "var(--ink)" : "transparent", color: order === o ? "var(--paper)" : "var(--ink)" }}
          >
            {o === "new" ? "최신순" : "오래된순"}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {list.map((p, i) => (
          <Link key={`${p.url}-${i}`} href={`/sign/${p.signatureId}`} className="card" style={{ padding: 6 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`${p.name}님이 보낸 근거`} loading="lazy" style={{ width: "100%", aspectRatio: "1", objectFit: "cover" }} />
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 2px 0", fontSize: 12 }}>
              <b>{p.name}</b>
              <span className="muted">{p.date}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
