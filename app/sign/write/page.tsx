import { deviceId } from "@/lib/device-server";
import { mySignature } from "@/lib/signatures";
import WriteForm from "./WriteForm";

export const dynamic = "force-dynamic";

// 1인(기기) 1개: 이미 쓴 촉구문이 있으면 수정 화면으로 보여 줌
export default async function SignWritePage() {
  const mine = await mySignature(await deviceId()).catch(() => null);
  return <WriteForm existing={mine} />;
}
