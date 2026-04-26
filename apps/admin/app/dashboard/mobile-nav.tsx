"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Car, Globe2, LayoutDashboard, MessageSquareMore, Settings } from "lucide-react";

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Inventory", href: "/dashboard/inventory", icon: Car },
  { label: "Leads", href: "/dashboard/leads", icon: MessageSquareMore },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Domains", href: "/dashboard/domains", icon: Globe2 },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="xl:hidden">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex min-w-fit items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? "bg-orange-500 text-white shadow-[0_14px_30px_rgba(249,115,22,0.22)]"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
