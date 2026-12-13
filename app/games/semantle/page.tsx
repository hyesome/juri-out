import { todayRound } from "@/lib/semantle";
import Semantle from "./Semantle";

export const dynamic = "force-dynamic";

export default function SemantlePage() {
  // 제목은 서버에서 정해 두어 로딩 중에도 바뀌지 않게 함. 회차 대신 오늘 날짜(KST)만 보여 줌
  const r = todayRound();
  const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date());
  return <Semantle round={r.test ? "테스트" : date} />;
}
