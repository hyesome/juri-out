import { deviceId } from "@/lib/device-server";
import { listSignatures, mySignatureId } from "@/lib/signatures";
import SignBoard from "./SignBoard";

export const dynamic = "force-dynamic";

export default async function SignPage() {
  const [sigs, mine] = await Promise.all([listSignatures(), deviceId().then(mySignatureId).catch(() => null)]);
  return (
    <SignBoard
      mineId={mine}
      items={sigs.map((s) => ({
        id: s.id,
        name: s.name,
        message: s.message,
        photos: s.photos,
        date: new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(s.createdAt)),
      }))}
    />
  );
}
