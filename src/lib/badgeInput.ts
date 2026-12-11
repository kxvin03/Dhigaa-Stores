import { InputError, reqText } from './formInput';

const HEX = /^#[0-9a-f]{6}$/i;

/** Validates a card badge from the admin; only sent keys are returned. */
export function parseBadgeInput(body: Record<string, unknown>, creating: boolean) {
  const has = (k: string) => k in body;
  const data: Record<string, unknown> = {};
  if (creating || has('label')) data.label = reqText(body.label, 'Badge text', { max: 24 });
  for (const key of ['bgColor', 'textColor'] as const) {
    if (has(key)) {
      const v = String(body[key] ?? '');
      if (!HEX.test(v)) throw new InputError('Colours must look like #8B1E2E');
      data[key] = v;
    }
  }
  if (has('isActive')) data.isActive = Boolean(body.isActive);
  if (has('displayOrder')) {
    const n = Number(body.displayOrder);
    if (!Number.isInteger(n)) throw new InputError('Order must be a whole number');
    data.displayOrder = n;
  }
  return data;
}
