import {
  CARD_BRANDS,
  detectCardBrand,
  formatCardNumber,
  getCardLengthRules,
  stripNonDigits,
} from '../utils/cardUtils';

export function CardInput({
  id = 'cardNumber',
  valueDigits,
  brand,
  error,
  showError,
  disabled,
  onChangeDigits,
  onBlur,
}) {
  const formattedValue = formatCardNumber(valueDigits);
  const errorId = `${id}-error`;
  const brandId = `${id}-brand`;

  const handleChange = (event) => {
    const rawDigits = stripNonDigits(event.target.value);
    const detected = detectCardBrand(rawDigits);
    const { maxLength } = getCardLengthRules(detected);
    onChangeDigits(rawDigits.slice(0, maxLength));
  };

  const brandLabel =
    brand === CARD_BRANDS.AMEX
      ? 'AMEX'
      : brand === CARD_BRANDS.VISA
        ? 'VISA'
        : brand === CARD_BRANDS.MASTERCARD
          ? 'MC'
          : '';

  return (
    <div className="form-group">
      <div className="label-row">
        <label htmlFor={id} className="form-label">
          Card Number
        </label>
        {brand !== CARD_BRANDS.UNKNOWN && (
          <span
            id={brandId}
            className="detected-brand-tag"
            data-testid="detected-card-brand"
          >
            {brand}
          </span>
        )}
      </div>

      <div className={`input-wrapper ${showError && error ? 'input-wrapper--error' : ''}`}>
        <input
          id={id}
          name="cardNumber"
          type="text"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="4111 1111 1111 1111"
          value={formattedValue}
          onChange={handleChange}
          onBlur={onBlur}
          disabled={disabled}
          aria-label="Card Number"
          aria-invalid={Boolean(showError && error)}
          aria-describedby={
            [showError && error ? errorId : null, brand !== CARD_BRANDS.UNKNOWN ? brandId : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className="form-input form-input--mono form-input--with-addon"
        />

        {brandLabel && (
          <span className="input-addon-badge" aria-hidden="true">
            {brandLabel}
          </span>
        )}
      </div>

      {showError && error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
