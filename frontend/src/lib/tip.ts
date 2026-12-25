/** Public Stripe Payment Link for donations. Not a secret. */
export const TIP_PAYMENT_LINK_URL =
  "https://buy.stripe.com/4gM14gfth2m69EO6B93ZK00";

const POPUP_WIDTH = 480;
const POPUP_HEIGHT = 760;

/** Open the existing Stripe donations checkout. Falls back to the current tab if popups are blocked. */
export function openDonationWindow() {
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
