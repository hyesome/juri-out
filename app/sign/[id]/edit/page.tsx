import { notFound, redirect } from "next/navigation";
import { getSignature } from "@/lib/signatures";
import { deviceId } from "@/lib/device-server";
import WriteForm from "../../write/WriteForm";

export const dynamic = "force-dynamic";

export default async function SignEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const num = Number(id);
  if (!Number.isInteger(num)) notFound();
  const found = await getSignature(num, await deviceId());
  if (!found) notFound();
  if (!found.hasPassword && !found.mine) redirect(`/sign/${num}`);
  return <WriteForm edit={{ id: num, name: found.sig.name, message: found.sig.message, photos: found.photoItems, needsPassword: found.hasPassword }} />;
}
