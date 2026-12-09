/** Normalise an Indian mobile number to 10 digits, or null if invalid. */
export function normalizeIndianPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** wa.me wants country code + number, no plus. */
export const toWaNumber = (tenDigit: string): string => `91${tenDigit}`;
