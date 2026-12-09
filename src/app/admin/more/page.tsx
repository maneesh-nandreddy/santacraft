import Link from "next/link";
import { ChevronRight, LogOut, Settings, Truck, Users } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/actions/auth";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const metadata = { title: "More" };

export default async function MorePage() {
  const { profile } = await requireStaff();
  const links = [
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/suppliers", label: "Suppliers", icon: Truck },
    ...(profile.role === "admin" ? [{ href: "/admin/settings", label: "Settings", icon: Settings }] : []),
  ];
  return (
    <>
      <PageHeader title="More" description={`${profile.email} · ${profile.role}`} />
      <div className="divide-y rounded-xl border bg-card">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium"><Icon className="size-4 text-muted-foreground" />{label}<ChevronRight className="ml-auto size-4 text-muted-foreground" /></Link>
        ))}
      </div>
      <form action={signOut} className="mt-4"><Button variant="outline" className="w-full"><LogOut /> Sign out</Button></form>
    </>
  );
}
