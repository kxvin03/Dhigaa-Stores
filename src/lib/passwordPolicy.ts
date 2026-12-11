import { InputError } from './formInput';

export const PASSWORD_MIN = 8;
// bcrypt only uses the first 72 bytes, so longer passwords add nothing.
export const PASSWORD_MAX = 72;

/** Validates a new password; throws InputError with a message safe to show. */
export function passwordText(value: unknown, label = 'Password'): string {
  if (typeof value !== 'string' || !value) throw new InputError(`${label} is required`);
  if (value.length < PASSWORD_MIN) throw new InputError(`${label} must be at least ${PASSWORD_MIN} characters`);
  if (Buffer.byteLength(value, 'utf8') > PASSWORD_MAX) throw new InputError(`${label} is too long (max ${PASSWORD_MAX} characters)`);
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    throw new InputError(`${label} must include at least one letter and one number`);
  }
  return value;
}
