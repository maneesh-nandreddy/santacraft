import Image from "next/image";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { AdminNav } from "./admin-nav";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStaff();
  const isAdmin = profile.role === "admin";
  return (
    <div className="flex min-h-dvh flex-1 md:grid md:grid-cols-[220px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card md:flex">
        <Link href="/admin" className="flex items-center gap-2 px-4 py-4 font-bold">
          <Image src="/icons/icon-192.png" alt="" width={32} height={32} className="rounded-lg" /> SantaCraft
        </Link>
        <AdminNav isAdmin={isAdmin} variant="sidebar" />
        <div className="mt-auto border-t p-3">
          <p className="truncate px-1 pb-2 text-xs text-muted-foreground">{profile.email} · {profile.role}</p>
          <form action={signOut}><Button variant="ghost" size="sm" className="w-full justify-start"><LogOut /> Sign out</Button></form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
          <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-md" />
          <span className="font-bold">SantaCraft</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:pb-8">{children}</main>
        <AdminNav isAdmin={isAdmin} variant="bottom" />
      </div>
    </div>
  );
}
