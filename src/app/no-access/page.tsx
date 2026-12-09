import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "No access" };

export default function NoAccess() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-4 text-center">
      <div className="text-4xl">🔒</div>
      <h1 className="text-xl font-semibold">No access yet</h1>
      <p className="text-sm text-muted-foreground">This email isn&apos;t on the team list. Ask the owner to invite you from Settings → Team, then sign in again.</p>
      <form action={signOut}><Button variant="outline">Sign out</Button></form>
    </main>
  );
}
