import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type InventoryEditorBackLinkProps = {
  href?: string;
};

export function InventoryEditorBackLink({
  href = "/dashboard/inventory",
}: InventoryEditorBackLinkProps) {
  return (
    <Link
      href={href}
      className="group mb-6 flex items-center gap-2 text-slate-500 transition-colors hover:text-blue-600"
    >
      <ChevronLeft size={18} className="transition-transform group-hover:-translate-x-1" />
      <span className="text-sm font-medium">Back to Inventory</span>
    </Link>
  );
}

type InventoryEditorHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function InventoryEditorHeader({
  eyebrow,
  title,
  description,
}: InventoryEditorHeaderProps) {
  return (
    <header className="mb-10">
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blue-600">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 text-lg text-slate-500">{description}</p>
    </header>
  );
}

type InventoryEditorCardProps = {
  children: ReactNode;
};

export function InventoryEditorCard({ children }: InventoryEditorCardProps) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
      {children}
    </div>
  );
}

type InventoryEditorStepLabelProps = {
  children: ReactNode;
  accent?: boolean;
  className?: string;
};

export function InventoryEditorStepLabel({
  children,
  accent = false,
  className = "",
}: InventoryEditorStepLabelProps) {
  return (
    <label
      className={`mb-3 block text-[11px] font-bold uppercase tracking-widest ${
        accent ? "text-blue-600" : "text-slate-400"
      } ${className}`.trim()}
    >
      {children}
    </label>
  );
}

type InventoryEditorHelperTextProps = {
  children: ReactNode;
};

export function InventoryEditorHelperText({ children }: InventoryEditorHelperTextProps) {
  return <p className="mt-4 text-center text-xs text-slate-400">{children}</p>;
}
