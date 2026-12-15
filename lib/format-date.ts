/**
 * Shared DD/MM/YYYY date formatting, input masking, and validation helpers.
 */

export function parseFlexibleDate(input?: string | Date | null): Date | null {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const s = String(input).trim();
  if (!s) return null;

  // Match DD/MM/YYYY
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    if (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    ) {
      return d;
    }
    return null;
  }

  // Match YYYY-MM-DD prefix cleanly at UTC midnight
  const isoPrefix = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (isoPrefix && s.length === 10) {
    const year = Number(isoPrefix[1]);
    const month = Number(isoPrefix[2]);
    const day = Number(isoPrefix[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    if (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    ) {
      return d;
    }
    return null;
  }

  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateDMY(
  value?: string | Date | null,
  options?: { utc?: boolean }
): string {
  const d = parseFlexibleDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(options?.utc ? { timeZone: "UTC" } : {}),
  });
}

export function formatDmyInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function isoToDmyInput(iso?: string | Date | null): string {
  if (!iso) return "";
  const str = typeof iso === "string" ? iso : iso.toISOString();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (!m) return "";
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function dmyToIsoDate(
  input: string
): { ok: true; iso: string } | { ok: false; error: string } {
  const trimmed = String(input || "").trim();
  if (!trimmed) return { ok: true, iso: "" };

  // Also accept YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const d = parseFlexibleDate(trimmed);
    if (!d) return { ok: false, error: "Please enter a valid date in DD/MM/YYYY format." };
    if (d > new Date()) return { ok: false, error: "Birthday cannot be in the future." };
    return { ok: true, iso: trimmed };
  }

  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!m) {
    return { ok: false, error: "Please enter birthday in DD/MM/YYYY format (e.g. 25/05/1995)." };
  }

  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const currentYear = new Date().getFullYear();

  if (year < 1900 || year > currentYear) {
    return { ok: false, error: `Please enter a valid birth year (1900–${currentYear}).` };
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return { ok: false, error: "Please enter a valid calendar date in DD/MM/YYYY format." };
  }

  if (d > new Date()) {
    return { ok: false, error: "Birthday cannot be in the future." };
  }

  return {
    ok: true,
    iso: `${m[3]}-${m[2]}-${m[1]}`,
  };
}
