import { currentUser, displayName } from "@/lib/auth-server";
import WriteForm from "./WriteForm";
import LoginCard from "./LoginCard";

export const dynamic = "force-dynamic";

export default async function SignWritePage({ searchParams }: { searchParams: Promise<{ login?: string }> }) {
  const user = await currentUser();
  if (!user) {
    const { login } = await searchParams;
    return <LoginCard failed={login === "failed"} />;
  }
  return <WriteForm defaultName={displayName(user)} email={user.email ?? ""} />;
}
