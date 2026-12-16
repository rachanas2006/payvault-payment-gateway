import { useEffect, useMemo, useState } from 'react';
import {
  CARD_BRANDS,
  detectCardBrand,
  formatExpiryInput,
  getExpectedCvvLength,
  stripNonDigits,
} from '../utils/cardUtils';
import { formatCurrency, getCurrencySymbol } from '../utils/formatters';
import { SUPPORTED_CURRENCIES, validatePaymentForm } from '../utils/validation';
import { CardInput } from './CardInput';

const INITIAL_VALUES = {
  cardholderName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
  amount: '',
  currency: 'INR',
};

const INITIAL_TOUCHED = {
  cardholderName: false,
  cardNumber: false,
  expiry: false,
  cvv: false,
  amount: false,
  currency: false,
};

const DEMO_CARDS = [
  {
    label: 'Visa',
    cardholderName: 'Aarav Sharma',
    cardNumber: '4111111111111111',
    expiry: '12/29',
    cvv: '424',
  },
  {
    label: 'Mastercard',
    cardholderName: 'Priya Nair',
    cardNumber: '5500000000000004',
    expiry: '08/28',
    cvv: '842',
  },
  {
    label: 'Amex',
    cardholderName: 'Rohan Mehta',
    cardNumber: '371449635398431',
    expiry: '10/29',
    cvv: '1234',
  },
];

export function PaymentForm({
  isProcessing,
  disabled,
  formResetTrigger,
  onPreviewChange,
  onSubmit,
}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState(INITIAL_TOUCHED);

  const detectedBrand = useMemo(
    () => detectCardBrand(values.cardNumber),
    [values.cardNumber]
  );

  const expectedCvvLength = getExpectedCvvLength(detectedBrand);

  const { isValid, errors } = useMemo(() => validatePaymentForm(values), [values]);

  useEffect(() => {
    onPreviewChange?.({
      cardholderName: values.cardholderName,
      cardNumber: values.cardNumber,
      expiry: values.expiry,
      brand: detectedBrand,
    });
  }, [
    values.cardholderName,
    values.cardNumber,
    values.expiry,
    detectedBrand,
    onPreviewChange,
  ]);

  useEffect(() => {
    if (formResetTrigger > 0) {
      setValues(INITIAL_VALUES);
      setTouched(INITIAL_TOUCHED);
    }
  }, [formResetTrigger]);

  const updateField = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleExpiryChange = (event) => {
    const formatted = formatExpiryInput(event.target.value, values.expiry);
    updateField('expiry', formatted);
  };

  const handleCvvChange = (event) => {
    const digits = stripNonDigits(event.target.value).slice(0, expectedCvvLength);
    updateField('cvv', digits);
  };

  const handleAmountChange = (event) => {
    const cleaned = event.target.value.replace(/[^0-9.]/g, '');
    // Prevent multiple decimals
    const parts = cleaned.split('.');
    const normalized =
      parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    updateField('amount', normalized);
  };

  const applyDemoCard = (demo) => {
    setValues((prev) => ({
      ...prev,
      cardholderName: demo.cardholderName,
      cardNumber: demo.cardNumber,
      expiry: demo.expiry,
      cvv: demo.cvv,
      amount: prev.amount || (prev.currency === 'INR' ? '2499.00' : '49.00'),
    }));
    setTouched({
      cardholderName: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
      amount: true,
      currency: true,
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched({
      cardholderName: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
      amount: true,
      currency: true,
    });

    if (!isValid || isProcessing || disabled) {
      return;
    }

    onSubmit(values);
  };

  const parsedAmount = Number.parseFloat(values.amount);
  const payButtonText =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? `Pay ${formatCurrency(parsedAmount, values.currency)}`
      : 'Pay Now';

  return (
    <form
      className="payment-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Payment details form"
    >
      <div className="form-header">
        <div>
          <h1 className="section-title">Complete Payment</h1>
          <p className="section-caption">
            Enter your card and amount details below to simulate checkout.
          </p>
        </div>

        <div className="demo-cards" role="group" aria-label="Fill sample test card">
          <span className="demo-cards__label">Test cards:</span>
          {DEMO_CARDS.map((demo) => (
            <button
              key={demo.label}
              type="button"
              className="demo-chip"
              onClick={() => applyDemoCard(demo)}
              disabled={isProcessing || disabled}
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>

      {/* Amount and Currency Row */}
      <div className="form-row form-row--amount">
        <div className="form-group">
          <label htmlFor="currency" className="form-label">
            Currency
          </label>
          <div className="currency-toggle">
            <select
              id="currency"
              name="currency"
              value={values.currency}
              onChange={(e) => updateField('currency', e.target.value)}
              onBlur={() => handleBlur('currency')}
              disabled={isProcessing || disabled}
              className="form-select"
              aria-label="Currency"
              aria-invalid={Boolean(touched.currency && errors.currency)}
              aria-describedby={
                touched.currency && errors.currency ? 'currency-error' : undefined
              }
            >
              {SUPPORTED_CURRENCIES.map((curr) => (
                <option key={curr} value={curr}>
                  {curr} ({getCurrencySymbol(curr)})
                </option>
              ))}
            </select>
          </div>
          {touched.currency && errors.currency && (
            <p id="currency-error" className="field-error" role="alert">
              {errors.currency}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="amount" className="form-label">
            Amount
          </label>
          <div
            className={`input-wrapper ${
              touched.amount && errors.amount ? 'input-wrapper--error' : ''
            }`}
          >
            <span className="input-prefix" aria-hidden="true">
              {getCurrencySymbol(values.currency)}
            </span>
            <input
              id="amount"
              name="amount"
              type="text"
              inputMode="decimal"
              placeholder={values.currency === 'INR' ? '1500.00' : '25.00'}
              value={values.amount}
              onChange={handleAmountChange}
              onBlur={() => handleBlur('amount')}
              disabled={isProcessing || disabled}
              aria-label="Payment Amount"
              aria-invalid={Boolean(touched.amount && errors.amount)}
              aria-describedby={
                touched.amount && errors.amount ? 'amount-error' : undefined
              }
              className="form-input form-input--with-prefix form-input--mono"
            />
          </div>
          {touched.amount && errors.amount && (
            <p id="amount-error" className="field-error" role="alert">
              {errors.amount}
            </p>
          )}
        </div>
      </div>

      {/* Cardholder Name */}
      <div className="form-group">
        <label htmlFor="cardholderName" className="form-label">
          Cardholder Name
        </label>
        <div
          className={`input-wrapper ${
            touched.cardholderName && errors.cardholderName
              ? 'input-wrapper--error'
              : ''
          }`}
        >
          <input
            id="cardholderName"
            name="cardholderName"
            type="text"
            autoComplete="cc-name"
            placeholder="Aarav Sharma"
            value={values.cardholderName}
            onChange={(e) => updateField('cardholderName', e.target.value)}
            onBlur={() => handleBlur('cardholderName')}
            disabled={isProcessing || disabled}
            aria-label="Cardholder Name"
            aria-invalid={Boolean(touched.cardholderName && errors.cardholderName)}
            aria-describedby={
              touched.cardholderName && errors.cardholderName
                ? 'cardholderName-error'
                : undefined
            }
            className="form-input"
          />
        </div>
        {touched.cardholderName && errors.cardholderName && (
          <p id="cardholderName-error" className="field-error" role="alert">
            {errors.cardholderName}
          </p>
        )}
      </div>

      {/* Card Number */}
      <CardInput
        id="cardNumber"
        valueDigits={values.cardNumber}
        brand={detectedBrand}
        error={errors.cardNumber}
        showError={touched.cardNumber}
        disabled={isProcessing || disabled}
        onChangeDigits={(digits) => updateField('cardNumber', digits)}
        onBlur={() => handleBlur('cardNumber')}
      />

      {/* Expiry and CVV */}
      <div className="form-row form-row--two">
        <div className="form-group">
          <label htmlFor="expiry" className="form-label">
            Expiry Date (MM/YY)
          </label>
          <div
            className={`input-wrapper ${
              touched.expiry && errors.expiry ? 'input-wrapper--error' : ''
            }`}
          >
            <input
              id="expiry"
              name="expiry"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              maxLength={5}
              value={values.expiry}
              onChange={handleExpiryChange}
              onBlur={() => handleBlur('expiry')}
              disabled={isProcessing || disabled}
              aria-label="Expiry Date"
              aria-invalid={Boolean(touched.expiry && errors.expiry)}
              aria-describedby={
                touched.expiry && errors.expiry ? 'expiry-error' : undefined
              }
              className="form-input form-input--mono"
            />
          </div>
          {touched.expiry && errors.expiry && (
            <p id="expiry-error" className="field-error" role="alert">
              {errors.expiry}
            </p>
          )}
        </div>

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="cvv" className="form-label">
              CVV
            </label>
            <span className="field-hint">
              {detectedBrand === CARD_BRANDS.AMEX ? '4 digits' : '3 digits'}
            </span>
          </div>
          <div
            className={`input-wrapper ${
              touched.cvv && errors.cvv ? 'input-wrapper--error' : ''
            }`}
          >
            <input
              id="cvv"
              name="cvv"
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder={expectedCvvLength === 4 ? '••••' : '•••'}
              maxLength={expectedCvvLength}
              value={values.cvv}
              onChange={handleCvvChange}
              onBlur={() => handleBlur('cvv')}
              disabled={isProcessing || disabled}
              aria-label="CVV Security Code"
              aria-invalid={Boolean(touched.cvv && errors.cvv)}
              aria-describedby={touched.cvv && errors.cvv ? 'cvv-error' : undefined}
              className="form-input form-input--mono"
            />
          </div>
          {touched.cvv && errors.cvv && (
            <p id="cvv-error" className="field-error" role="alert">
              {errors.cvv}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        className="btn btn--primary btn--full pay-submit-btn"
        disabled={!isValid || isProcessing || disabled}
      >
        {isProcessing ? (
          <>
            <span className="spinner spinner--sm" aria-hidden="true" />
            <span>Processing Payment...</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 1.5a4.5 4.5 0 00-4.5 4.5v2H4a1.5 1.5 0 00-1.5 1.5v7A1.5 1.5 0 004 18h12a1.5 1.5 0 001.5-1.5v-7A1.5 1.5 0 0016 8h-1.5V6A4.5 4.5 0 0010 1.5zm-2.5 4.5a2.5 2.5 0 015 0v2h-5V6z"
                clipRule="evenodd"
              />
            </svg>
            <span>{payButtonText}</span>
          </>
        )}
      </button>
    </form>
  );
}
