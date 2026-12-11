/**
 * Turns a stored phone number into the digits wa.me expects (country code, no +).
 * Indian numbers saved without a country code ("98765 43210", "098765 43210")
 * get 91 prefixed. Returns null when the number can't be used.
 */
export function whatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}

/** wa.me link with a prefilled message, or null if the phone number is unusable. */
export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}
