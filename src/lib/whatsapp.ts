import { normalizeIndianPhone, toWaNumber } from "./phone";

/** Build a wa.me link. `phone` may be 10-digit Indian or already with country code. */
export function buildWhatsAppLink(phone: string, text: string): string {
  const ten = normalizeIndianPhone(phone);
  const num = ten ? toWaNumber(ten) : phone.replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

/** Replace {placeholders}. Unknown placeholders are left untouched so mistakes are visible. */
export function fillTemplate(template: string, vars: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => {
    const v = vars[key];
    return v === undefined || v === null ? m : String(v);
  });
}
