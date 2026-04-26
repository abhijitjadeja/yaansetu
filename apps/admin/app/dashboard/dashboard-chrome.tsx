"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Car,
  ChevronRight,
  Globe2,
  LayoutDashboard,
  MessageSquareMore,
  Settings,
} from "lucide-react";

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Inventory", href: "/dashboard/inventory", icon: Car },
  { label: "Leads", href: "/dashboard/leads", icon: MessageSquareMore },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Domains", href: "/dashboard/domains", icon: Globe2 },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
}

function getCurrentPageLabel(pathname: string) {
  const matchedItem = navItems
    .filter((item) => isActivePath(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return matchedItem?.label ?? "Dashboard";
}

export function DashboardSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-6 space-y-2">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = isActivePath(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between rounded-2xl px-4 py-3 transition ${
              isActive
                ? "bg-orange-50 text-orange-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
            }`}
          >
            <span className="flex items-center gap-3">
              <span
                className={`rounded-xl p-2 ${
                  isActive
                    ? "bg-orange-100 text-orange-600"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="font-medium">{item.label}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-slate-300" />
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardHeaderTitle() {
  const pathname = usePathname();

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-orange-500">
        Dashboard
      </p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
        {getCurrentPageLabel(pathname)}
      </h2>
    </div>
  );
}
