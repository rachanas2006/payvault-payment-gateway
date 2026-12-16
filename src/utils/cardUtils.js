export const CARD_BRANDS = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  AMEX: 'American Express',
  UNKNOWN: 'Unknown',
};

/**
 * Remove all non-digit characters from an input string.
 */
export function stripNonDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/**
 * Detect Visa, Mastercard, or American Express from card number prefixes.
 */
export function detectCardBrand(cardNumber) {
  const digits = stripNonDigits(cardNumber);
  if (!digits) return CARD_BRANDS.UNKNOWN;

  if (/^4/.test(digits)) {
    return CARD_BRANDS.VISA;
  }

  if (/^3[47]/.test(digits)) {
    return CARD_BRANDS.AMEX;
  }

  if (
    /^5[1-5]/.test(digits) ||
    /^(222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)
  ) {
    return CARD_BRANDS.MASTERCARD;
  }

  return CARD_BRANDS.UNKNOWN;
}

/**
 * Return allowed card digit lengths for a detected brand.
 */
export function getCardLengthRules(brand) {
  switch (brand) {
    case CARD_BRANDS.AMEX:
      return { validLengths: [15], maxLength: 15 };
    case CARD_BRANDS.MASTERCARD:
      return { validLengths: [16], maxLength: 16 };
    case CARD_BRANDS.VISA:
      return { validLengths: [13, 16, 19], maxLength: 16 };
    default:
      return { validLengths: [13, 14, 15, 16, 17, 18, 19], maxLength: 19 };
  }
}

/**
 * Return required CVV length (4 for American Express, 3 for other cards).
 */
export function getExpectedCvvLength(brand) {
  return brand === CARD_BRANDS.AMEX ? 4 : 3;
}

/**
 * Format card number digits with spaces after every four digits.
 */
export function formatCardNumber(value) {
  const digits = stripNonDigits(value);
  const brand = detectCardBrand(digits);
  const { maxLength } = getCardLengthRules(brand);
  const clamped = digits.slice(0, maxLength);
  return clamped.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Format card number for the live preview with bullet placeholders for remaining slots.
 */
export function formatCardPreviewNumber(digits, brand) {
  const cleanDigits = stripNonDigits(digits);
  const targetLength = brand === CARD_BRANDS.AMEX ? 15 : 16;
  const padded = cleanDigits.slice(0, targetLength).padEnd(targetLength, '•');
  return padded.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Return a safe masked representation showing only the last 4 digits.
 */
export function maskCardLast4(digitsOrLast4) {
  const clean = stripNonDigits(digitsOrLast4);
  const last4 = clean.slice(-4);
  if (!last4) return '•••• ••••';
  return `•••• ${last4}`;
}

/**
 * Validate a card number using the Luhn algorithm.
 */
export function luhnCheck(cardNumber) {
  const digits = stripNonDigits(cardNumber);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number.parseInt(digits[i], 10);
    if (Number.isNaN(digit)) return false;

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Format expiry input automatically as MM/YY.
 */
export function formatExpiryInput(value, previousValue = '') {
  const raw = String(value ?? '');
  // Allow user to backspace over the slash cleanly
  if (previousValue.endsWith('/') && raw === previousValue.slice(0, -1)) {
    return raw.slice(0, 1);
  }

  const digits = stripNonDigits(raw).slice(0, 4);
  if (digits.length === 0) return '';
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
