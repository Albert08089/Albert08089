"use client";

import { TIP_PAYMENT_LINK_URL } from "@/lib/tip";

const POPUP_WIDTH = 480;
const POPUP_HEIGHT = 760;

function openDonationWindow() {
  const left = Math.max(0, window.screenX + (window.outerWidth - POPUP_WIDTH) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2);
  const popup = window.open(
    TIP_PAYMENT_LINK_URL,
    "modern-trades-donations",
    `popup=yes,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${Math.round(left)},top=${Math.round(top)}`,
  );

  if (popup) {
    popup.focus();
    return;
  }

  window.location.assign(TIP_PAYMENT_LINK_URL);
}

export function TipButton() {
  return (
    <button
      type="button"
      onClick={openDonationWindow}
      aria-label="Donations to build a better app"
      className="fixed z-40 inline-flex min-h-11 items-center justify-center rounded-full border border-cyan-300/30 bg-[#101624]/95 px-3.5 text-sm font-medium text-cyan-200 shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur hover:bg-cyan-300/10 bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))]"
    >
      Donations 🙏
    </button>
  );
}
