import { currentUser, displayName } from "@/lib/auth-server";
import MakeParts from "./MakeParts";

export const dynamic = "force-dynamic";

export default async function MakePartsPage() {
  const user = await currentUser();
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
  return (
    <MakeParts
      loggedIn={!!user}
      defaultName={user ? displayName(user) : ""}
      isAdmin={!!user?.email && admins.includes(user.email.toLowerCase())}
    />
  );
}
