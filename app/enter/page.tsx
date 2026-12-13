import EnterForm from "./EnterForm";

export default async function EnterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <main className="page" style={{ paddingTop: 80 }}>
      <p className="eyebrow">관계자 외 출입 금지</p>
      <h1 className="display" style={{ fontSize: 40, margin: "8px 0 12px" }}>
        퇴임 촉구 본부
        <br />
        <span style={{ color: "var(--red)" }}>입장 코드</span>
      </h1>
      <p className="muted" style={{ marginBottom: 28 }}>단톡방에 공유된 코드를 입력하세요.</p>
      <EnterForm next={safeNext} />
    </main>
  );
}
