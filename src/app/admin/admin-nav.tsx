"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, Gift, Home, Lightbulb, MoreHorizontal, Settings, Truck, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const ALL = [
  { href: "/admin", label: "Home", icon: Home, exact: true },
  { href: "/admin/orders", label: "Orders", icon: Gift },
  { href: "/admin/products", label: "Products", icon: Boxes },
  { href: "/admin/money", label: "Money", icon: Wallet, admin: true },
  { href: "/admin/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/admin/customers", label: "Customers", icon: Users, sidebarOnly: true },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck, sidebarOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings, admin: true, sidebarOnly: true },
];

export function AdminNav({ isAdmin, variant }: { isAdmin: boolean; variant: "sidebar" | "bottom" }) {
  const path = usePathname();
  const active = (href: string, exact?: boolean) => (exact ? path === href : path.startsWith(href));
  const items = ALL.filter((i) => !i.admin || isAdmin);

  if (variant === "sidebar")
    return (
      <nav aria-label="Main" className="flex flex-col gap-0.5 px-2">
        {items.map(({ href, label, icon: Icon, exact }) => (
          <Link key={href} href={href} aria-current={active(href, exact) ? "page" : undefined}
            className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted", active(href, exact) && "bg-primary/10 text-primary")}>
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </nav>
    );

  const bottom = [...items.filter((i) => !i.sidebarOnly), { href: "/admin/more", label: "More", icon: MoreHorizontal }];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" style={{ gridTemplateColumns: `repeat(${bottom.length}, 1fr)` }}>
      {bottom.map(({ href, label, icon: Icon }) => {
        const on = active(href, href === "/admin");
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", on ? "text-primary" : "text-muted-foreground")}>
            <Icon className="size-5" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

