"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
  consumeDonationAlertDisplay,
  DONATION_ALERT_STORAGE_KEY,
  markDonationAlertClosed,
} from "@/lib/donationAlert";
import { openDonationWindow } from "@/lib/tip";

export function DonationAlert() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const donateRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!consumeDonationAlertDisplay()) return;
    setOpen(true);
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== DONATION_ALERT_STORAGE_KEY) return;
      if (event.newValue == null) return;
      setOpen(false);
      markDonationAlertClosed();
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!open) return;

    donateRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeAlert();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function closeAlert() {
    markDonationAlertClosed();
    setOpen(false);
  }

  function donate() {
    openDonationWindow();
    closeAlert();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
      role="presentation"
      onClick={closeAlert}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101624] p-5 text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.45)] sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-200/90">Donations 🙏</p>
        <h2 id={titleId} className="mt-2 text-xl font-semibold tracking-tight text-white">
          Donations to build a better app
        </h2>
        <p id={descriptionId} className="mt-3 text-sm leading-6 text-slate-300">
          These are donations to build a better app. A donation helps keep modern trades improving
          for everyone who uses it.
        </p>
        <p className="mt-3 text-sm leading-6 text-slate-200">
          Would you like to make a donation?
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={closeAlert}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-sm font-medium text-slate-200 hover:bg-white/5"
          >
            Not now
          </button>
          <button
            ref={donateRef}
            type="button"
            onClick={donate}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 text-sm font-medium text-cyan-100 hover:bg-cyan-300/20"
          >
            Donate
          </button>
        </div>
      </div>
    </div>
  );
}
