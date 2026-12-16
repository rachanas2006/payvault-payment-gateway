import {
  detectCardBrand,
  getCardLengthRules,
  getExpectedCvvLength,
  luhnCheck,
  stripNonDigits,
} from './cardUtils';

export const SUPPORTED_CURRENCIES = ['INR', 'USD'];

export function validateCardholderName(name) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) {
    return 'Cardholder name is required.';
  }
  if (trimmed.length < 2) {
    return 'Enter the full name shown on the card.';
  }
  if (!/^[a-zA-Z\s.'-]+$/.test(trimmed)) {
    return 'Name can only contain letters, spaces, periods, hyphens, and apostrophes.';
  }
  return '';
}

export function validateCardNumber(cardDigits) {
  const digits = stripNonDigits(cardDigits);
  if (!digits) {
    return 'Card number is required.';
  }

  const brand = detectCardBrand(digits);
  const { validLengths } = getCardLengthRules(brand);

  if (!validLengths.includes(digits.length)) {
    const expectedText =
      validLengths.length === 1
        ? `${validLengths[0]} digits`
        : `${validLengths[0]}–${validLengths[validLengths.length - 1]} digits`;
    return `${brand === 'Unknown' ? 'Card' : brand} number must be ${expectedText}.`;
  }

  if (!luhnCheck(digits)) {
    return 'Invalid card number. Please check the digits and try again.';
  }

  return '';
}

export function validateExpiry(expiry, now = new Date()) {
  const value = String(expiry ?? '').trim();
  if (!value) {
    return 'Expiry date is required.';
  }

  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) {
    return 'Enter expiry date in MM/YY format.';
  }

  const month = Number.parseInt(match[1], 10);
  const yearTwoDigits = Number.parseInt(match[2], 10);

  if (month < 1 || month > 12) {
    return 'Expiry month must be between 01 and 12.';
  }

  const fullYear = 2000 + yearTwoDigits;
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (fullYear < currentYear || (fullYear === currentYear && month < currentMonth)) {
    return 'This card has expired. Use a valid future expiry date.';
  }

  return '';
}

export function validateCvv(cvv, cardDigits) {
  const digits = stripNonDigits(cvv);
  const brand = detectCardBrand(cardDigits);
  const expectedLength = getExpectedCvvLength(brand);

  if (!digits) {
    return 'CVV is required.';
  }

  if (digits.length !== expectedLength) {
    return brand === 'American Express'
      ? 'American Express requires a 4-digit security code.'
      : `CVV must be ${expectedLength} digits.`;
  }

  return '';
}

export function validateAmount(amount) {
  const raw = String(amount ?? '').trim();
  if (!raw) {
    return 'Amount is required.';
  }

  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return 'Enter a valid amount with up to 2 decimal places.';
  }

  const numeric = Number.parseFloat(raw);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 'Amount must be greater than zero.';
  }

  if (numeric > 10000000) {
    return 'Amount cannot exceed 10,000,000.';
  }

  return '';
}

export function validateCurrency(currency) {
  if (!SUPPORTED_CURRENCIES.includes(currency)) {
    return 'Select a supported currency (INR or USD).';
  }
  return '';
}

export function validatePaymentForm(values, now = new Date()) {
  const errors = {
    cardholderName: validateCardholderName(values.cardholderName),
    cardNumber: validateCardNumber(values.cardNumber),
    expiry: validateExpiry(values.expiry, now),
    cvv: validateCvv(values.cvv, values.cardNumber),
    amount: validateAmount(values.amount),
    currency: validateCurrency(values.currency),
  };

  const isValid = Object.values(errors).every((msg) => msg === '');
  return { isValid, errors };
}
