import { describe, expect, it } from 'vitest';
import {
  CARD_BRANDS,
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  luhnCheck,
  maskCardLast4,
} from '../utils/cardUtils';
import {
  validateAmount,
  validateCardNumber,
  validateCardholderName,
  validateCurrency,
  validateCvv,
  validateExpiry,
  validatePaymentForm,
} from '../utils/validation';

describe('Card utilities and brand detection', () => {
  it('detects Visa, Mastercard, and American Express prefixes', () => {
    expect(detectCardBrand('4111111111111111')).toBe(CARD_BRANDS.VISA);
    expect(detectCardBrand('5500000000000004')).toBe(CARD_BRANDS.MASTERCARD);
    expect(detectCardBrand('2221000000000009')).toBe(CARD_BRANDS.MASTERCARD);
    expect(detectCardBrand('371449635398431')).toBe(CARD_BRANDS.AMEX);
    expect(detectCardBrand('340000000000009')).toBe(CARD_BRANDS.AMEX);
    expect(detectCardBrand('6011000000000004')).toBe(CARD_BRANDS.UNKNOWN);
  });

  it('formats card numbers with spaces after every four digits', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111');
    expect(formatCardNumber('371449635398431')).toBe('3714 4963 5398 431');
    expect(formatCardNumber('4111-1111 abc 2222')).toBe('4111 1111 2222');
  });

  it('validates Luhn checksums accurately', () => {
    expect(luhnCheck('4111111111111111')).toBe(true);
    expect(luhnCheck('5500000000000004')).toBe(true);
    expect(luhnCheck('371449635398431')).toBe(true);
    expect(luhnCheck('4111111111111112')).toBe(false);
    expect(luhnCheck('1234')).toBe(false);
  });

  it('masks card numbers to last 4 digits only', () => {
    expect(maskCardLast4('4111111111111234')).toBe('•••• 1234');
  });

  it('formats expiry input cleanly as MM/YY', () => {
    expect(formatExpiryInput('1229')).toBe('12/29');
    expect(formatExpiryInput('08')).toBe('08');
    expect(formatExpiryInput('08', '08/')).toBe('0');
  });
});

describe('Payment form validation scenarios', () => {
  const fixedNow = new Date('2026-12-16T10:00:00Z');

  it('fails validation on empty form fields', () => {
    const result = validatePaymentForm(
      {
        cardholderName: '',
        cardNumber: '',
        expiry: '',
        cvv: '',
        amount: '',
        currency: 'INR',
      },
      fixedNow
    );

    expect(result.isValid).toBe(false);
    expect(result.errors.cardholderName).toBeTruthy();
    expect(result.errors.cardNumber).toBeTruthy();
    expect(result.errors.expiry).toBeTruthy();
    expect(result.errors.cvv).toBeTruthy();
    expect(result.errors.amount).toBeTruthy();
  });

  it('rejects invalid Luhn card numbers and invalid lengths', () => {
    expect(validateCardNumber('4111111111111112')).toMatch(/Invalid card number/i);
    expect(validateCardNumber('411111')).toMatch(/13–19 digits/i);
  });

  it('accepts valid Visa, Mastercard, and American Express cards', () => {
    expect(validateCardNumber('4111111111111111')).toBe('');
    expect(validateCardNumber('5500000000000004')).toBe('');
    expect(validateCardNumber('371449635398431')).toBe('');
  });

  it('rejects invalid and expired expiry dates', () => {
    expect(validateExpiry('13/29', fixedNow)).toMatch(/between 01 and 12/i);
    expect(validateExpiry('1229', fixedNow)).toMatch(/MM\/YY/i);
    expect(validateExpiry('11/26', fixedNow)).toMatch(/expired/i);
    expect(validateExpiry('01/25', fixedNow)).toMatch(/expired/i);
    // Current month is valid
    expect(validateExpiry('12/26', fixedNow)).toBe('');
    expect(validateExpiry('01/27', fixedNow)).toBe('');
  });

  it('enforces 3-digit CVV for Visa/Mastercard and 4-digit CVV for Amex', () => {
    expect(validateCvv('12', '4111111111111111')).toMatch(/3 digits/i);
    expect(validateCvv('123', '4111111111111111')).toBe('');
    expect(validateCvv('123', '371449635398431')).toMatch(/4-digit/i);
    expect(validateCvv('1234', '371449635398431')).toBe('');
  });

  it('rejects zero, negative, or malformed amounts and supports INR/USD', () => {
    expect(validateAmount('0')).toMatch(/greater than zero/i);
    expect(validateAmount('-50')).toMatch(/valid amount/i);
    expect(validateAmount('10.999')).toMatch(/2 decimal places/i);
    expect(validateAmount('1499.50')).toBe('');
    expect(validateCurrency('INR')).toBe('');
    expect(validateCurrency('USD')).toBe('');
    expect(validateCurrency('EUR')).toMatch(/supported currency/i);
    expect(validateCardholderName('  ')).toMatch(/required/i);
  });
});
