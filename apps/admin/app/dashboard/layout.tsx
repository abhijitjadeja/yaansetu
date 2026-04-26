import type { ReactNode } from "react";

import { ChevronRight, LogOut } from "lucide-react";

import { logout } from "./actions";
import { DashboardHeaderTitle, DashboardSidebarNav } from "./dashboard-chrome";
import { MobileNav } from "./mobile-nav";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fff7ed_0%,#fffdf8_26%,#f8fafc_100%)] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px] gap-6 px-4 py-4 lg:px-6">
        <aside className="hidden w-72 shrink-0 rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur xl:flex xl:flex-col">
          <div className="rounded-[1.5rem] bg-[linear-gradient(135deg,#ea580c_0%,#fb923c_55%,#fdba74_100%)] p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-lg font-semibold">
                Y
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-orange-100/90">
                  Yaansetu
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                  Dealer Hub
                </h1>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-orange-50/90">
              One workspace for inventory, customer demand, and dealer ops.
            </p>
          </div>

          <DashboardSidebarNav />

          <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
              Quick Note
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Keep featured inventory fresh to improve storefront conversion.
            </p>
          </div>

          <form action={logout} className="mt-auto">
            <button className="flex w-full items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
              <span className="flex items-center gap-3">
                <LogOut className="h-4 w-4" />
                Sign Out
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </form>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
          <header className="border-b border-slate-100 px-6 py-5 lg:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <DashboardHeaderTitle />
              <div className="flex items-center gap-3">
                <form action={logout}>
                  <button className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </form>
              </div>
            </div>
            <div className="mt-4">
              <MobileNav />
            </div>
          </header>

          <main className="flex-1 px-6 py-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
