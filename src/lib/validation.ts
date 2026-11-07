/**
 * A phone number may use spaces, dashes and brackets for readability, so only the digits are
 * counted: 7 to 15 of them, with an optional leading "+". "+234 801 234 5678" is valid.
 */
export function isValidPhone(value: string): boolean {
  return /^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, ''));
}

export const PHONE_MESSAGE = 'Enter a valid phone number';