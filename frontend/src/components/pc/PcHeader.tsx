"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/Brand";
import { StockSearch } from "@/components/StockSearch";

type PcHeaderProps = {
  title: string;
  stocksTape?: ReactNode;
  backHref?: string;
};

export function PcHeader({ title, stocksTape, backHref }: PcHeaderProps) {
  return (
    <header className="relative shrink-0 border-b border-white/10">
      <div className="flex items-center justify-between gap-8 px-6 py-4">
        <div className="flex min-w-0 items-center gap-5">
          <Brand href="/" />
          <div className="hidden h-10 w-px bg-white/10 xl:block" />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">PC desk</p>
            <h1 className="truncate text-lg font-semibold tracking-tight text-white">{title}</h1>
          </div>
        </div>
        <div className="flex w-[28rem] shrink-0 items-center gap-4">
          <StockSearch />
          {backHref ? (
            <Link href={backHref} className="shrink-0 text-sm text-slate-400 hover:text-white">
              Back to market
            </Link>
          ) : null}
        </div>
      </div>
      {stocksTape}
    </header>
  );
}
