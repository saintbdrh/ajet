// Mongolian phone numbers for SMS: always stored and sent as +976 followed by 8 digits.

/**
 * "+976 9911-2233", "976 99112233", "0097699112233" and "99112233" all become "+97699112233".
 * Anything that is not a Mongolian 8-digit number returns null.
 */
export function normalizeMnPhone(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, "");
  const match = /^(?:\+976|00976|976)?(\d{8})$/.exec(compact);
  return match ? `+976${match[1]}` : null;
}

export const isMnPhone = (value: string): boolean => /^\+976\d{8}$/.test(value);
