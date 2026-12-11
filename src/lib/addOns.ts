/**
 * The add-ons a shopper can attach to a saree. This is the single source of
 * truth for their prices: the storefront shows them from here and checkout
 * re-prices every selected add-on by `code` from here, so a price sent by the
 * browser is never trusted.
 */
export type AddOnOption = {
  id: string;
  code: string;
  name: string;
  price: number;
  desc: string;
};

export const ADD_ONS: readonly AddOnOption[] = [
  { id: '1', code: 'BLOUSE_STITCH', name: 'Custom Blouse Stitching', price: 999, desc: 'Tailored to your body measurements with soft cotton lining' },
  { id: '2', code: 'FALL_PICO', name: 'Fall & Pico Hemming', price: 150, desc: 'Soft matching cotton fall with precision pico hem' },
  { id: '3', code: 'PETTICOAT', name: 'Matching Pure Cotton Petticoat', price: 450, desc: '100% breathable combed cotton with drawstring' },
  { id: '4', code: 'GIFT_WRAP', name: 'Luxury Gift Box & Note', price: 250, desc: 'Gold-embossed rigid keepsake box and handwritten calligraphy card' },
];

const BY_CODE = new Map(ADD_ONS.map((a) => [a.code, a]));

/** Resolves client-sent add-ons to trusted { code, name, price } entries, dropping unknown codes and duplicates. */
export function resolveAddOns(selected: unknown): { code: string; name: string; price: number }[] {
  if (!Array.isArray(selected)) return [];
  const seen = new Set<string>();
  const out: { code: string; name: string; price: number }[] = [];
  for (const entry of selected) {
    const code = entry && typeof entry === 'object' ? (entry as { code?: unknown }).code : undefined;
    if (typeof code !== 'string' || seen.has(code)) continue;
    const addOn = BY_CODE.get(code);
    if (!addOn) continue;
    seen.add(code);
    out.push({ code: addOn.code, name: addOn.name, price: addOn.price });
  }
  return out;
}
