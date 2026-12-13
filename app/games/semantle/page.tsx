import { todayRound } from "@/lib/semantle";
import Semantle from "./Semantle";

export const dynamic = "force-dynamic";

export default function SemantlePage() {
  // 제목(서맨틀 테스트 / 제N회)은 서버에서 정해 두어 로딩 중에도 바뀌지 않게 함
  const r = todayRound();
  return <Semantle round={r.test ? "테스트" : `제${r.no}회`} />;
}
