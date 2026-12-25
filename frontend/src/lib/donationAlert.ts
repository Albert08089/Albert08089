/** Last time this browser was shown the donation alert. Shared across tabs and pages. */
export const DONATION_ALERT_STORAGE_KEY = "moderntrades.donationAlert.lastShownAt";

export const DONATION_ALERT_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000;

const COOKIE_MAX_AGE_SECS = 365 * 24 * 60 * 60;

type DocumentClaim = "none" | "showing" | "suppressed";

let documentClaim: DocumentClaim = "none";

function parseTimestamp(value: string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function readLocalStorageTimestamp(): number | null {
  try {
    return parseTimestamp(window.localStorage.getItem(DONATION_ALERT_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readCookieTimestamp(): number | null {
  try {
    const prefix = `${DONATION_ALERT_STORAGE_KEY}=`;
    const parts = document.cookie.split(";");
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return parseTimestamp(decodeURIComponent(trimmed.slice(prefix.length)));
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Newest stored last-shown time from localStorage or the cookie fallback. */
export function readDonationAlertLastShownAt(): number | null {
  if (typeof window === "undefined") return null;
  const fromStorage = readLocalStorageTimestamp();
  const fromCookie = readCookieTimestamp();
  if (fromStorage == null) return fromCookie;
  if (fromCookie == null) return fromStorage;
  return Math.max(fromStorage, fromCookie);
}

function writeLocalStorageTimestamp(timestamp: number): boolean {
  try {
    window.localStorage.setItem(DONATION_ALERT_STORAGE_KEY, String(timestamp));
    return window.localStorage.getItem(DONATION_ALERT_STORAGE_KEY) === String(timestamp);
  } catch {
    return false;
  }
}

function writeCookieTimestamp(timestamp: number): boolean {
  try {
    document.cookie = `${DONATION_ALERT_STORAGE_KEY}=${encodeURIComponent(String(timestamp))}; path=/; max-age=${COOKIE_MAX_AGE_SECS}; SameSite=Lax`;
    return readCookieTimestamp() === timestamp;
  } catch {
    return false;
  }
}

function persistLastShownAt(timestamp: number): boolean {
  const stored = writeLocalStorageTimestamp(timestamp);
  const cookied = writeCookieTimestamp(timestamp);
  return stored || cookied;
}

export function donationAlertIsCoolingDown(now = Date.now()): boolean {
  const lastShownAt = readDonationAlertLastShownAt();
  if (lastShownAt == null) return false;
  return now - lastShownAt < DONATION_ALERT_INTERVAL_MS;
}

/**
 * Decide whether this document may show the donation alert.
 * Writes the last-shown time before returning true so reloads, new tabs, and other pages stay quiet.
 * React Strict Mode remounts keep the same document claim, so the first show is not lost.
 */
export function consumeDonationAlertDisplay(now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  if (documentClaim === "showing") return true;
  if (documentClaim === "suppressed") return false;

  if (donationAlertIsCoolingDown(now)) {
    documentClaim = "suppressed";
    return false;
  }

  if (!persistLastShownAt(now)) {
    documentClaim = "suppressed";
    return false;
  }

  if (donationAlertIsCoolingDown(now) && readDonationAlertLastShownAt() !== now) {
    documentClaim = "suppressed";
    return false;
  }

  documentClaim = "showing";
  return true;
}

export function markDonationAlertClosed() {
  documentClaim = "suppressed";
}
