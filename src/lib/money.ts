/** All money is stored as integer paise. Display with formatINR. */
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const inrPrecise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const rupeesToPaise = (rupees: number): number => Math.round(rupees * 100);
export const paiseToRupees = (paise: number): number => paise / 100;

/** ₹1,299 (whole rupees) – falls back to 2 decimals if there are paise. */
export function formatINR(paise: number): string {
  const n = Math.round(paise);
  return n % 100 === 0 ? inr.format(n / 100) : inrPrecise.format(n / 100);
}

/** Parse a user-typed rupee string ("1,299", "₹ 50.5") to paise. Returns null if invalid. */
export function parseRupees(input: string | number): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? rupeesToPaise(input) : null;
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return rupeesToPaise(Number(cleaned));
}

export function percentOf(paise: number, percent: number): number {
  return Math.round((paise * percent) / 100);
}

/** Advance = percent of total, rounded to the nearest rupee (never over total). */
export function advanceAmount(totalPaise: number, percent: number): number {
  const raw = percentOf(totalPaise, percent);
  const rounded = Math.round(raw / 100) * 100;
  return Math.min(totalPaise, Math.max(0, rounded));
}
