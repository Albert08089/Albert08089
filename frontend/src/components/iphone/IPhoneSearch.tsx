"use client";

import { useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { searchStocks } from "@/lib/api";
import type { SearchHit } from "@/lib/types";

export function IPhoneSearch() {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const needle = query.trim();
    if (needle.length === 0) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const payload = await searchStocks(needle);
        if (cancelled) return;
        setResults(payload.results);
        setActiveIndex(0);
        setError(null);
        setOpen(true);
      } catch (err) {
        if (cancelled) return;
        setResults([]);
        setError(err instanceof Error ? err.message : "Unable to search stocks");
        setOpen(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function goTo(symbol: string) {
    const next = symbol.trim().toUpperCase();
    if (!next) return;
    setOpen(false);
    setQuery("");
    router.push(`/stocks/${encodeURIComponent(next)}`);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = results[activeIndex];
    if (selected) {
      goTo(selected.symbol);
      return;
    }
    if (query.trim()) goTo(query);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    }
  }

  const showPanel = open && query.trim().length > 0;

  return (
    <form ref={rootRef} role="search" onSubmit={onSubmit} className="relative w-full">
      <label htmlFor={listId} className="sr-only">
        Search stocks
      </label>
      <div className="flex items-center gap-2">
        <input
          id={listId}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setResults([]);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search ticker or company"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={`${listId}-results`}
          className="h-11 w-full rounded-2xl border border-white/10 bg-black/35 px-4 text-base text-white outline-none ring-[#14a3a1]/45 placeholder:text-slate-500 focus:ring"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
            className="h-11 shrink-0 rounded-2xl px-3 text-sm text-[#7ad4d2]"
          >
            Cancel
          </button>
        ) : null}
      </div>
      {showPanel ? (
        <div
          id={`${listId}-results`}
          role="listbox"
          className="absolute inset-x-0 z-40 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-[#14a3a1]/25 bg-[#0b1220] shadow-2xl shadow-black/70"
        >
          {loading ? (
            <p className="px-4 py-4 text-sm text-slate-400">Searching…</p>
          ) : error ? (
            <p className="px-4 py-4 text-sm text-rose-200">{error}</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-4 text-sm text-slate-400">
              No matching stocks. Press Search to open {query.trim().toUpperCase()}.
            </p>
          ) : (
            <ul>
              {results.map((hit, index) => (
                <li key={hit.symbol}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    onClick={() => goTo(hit.symbol)}
                    className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left ${
                      index === activeIndex ? "bg-[#14a3a1]/10" : ""
                    }`}
                  >
                    <span>
                      <span className="block text-base font-medium text-white">{hit.symbol}</span>
                      <span className="block text-sm text-slate-400">{hit.name}</span>
                    </span>
                    <span className="text-xs text-slate-500">
                      {hit.exchange ?? hit.sector ?? "Stock"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </form>
  );
}
