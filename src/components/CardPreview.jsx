import { CARD_BRANDS, formatCardPreviewNumber } from '../utils/cardUtils';

function BrandBadge({ brand }) {
  if (brand === CARD_BRANDS.VISA) {
    return (
      <span className="card-brand-logo card-brand-logo--visa" aria-label="Visa">
        VISA
      </span>
    );
  }
  if (brand === CARD_BRANDS.MASTERCARD) {
    return (
      <span className="card-brand-logo card-brand-logo--mc" aria-label="Mastercard">
        <svg viewBox="0 0 36 22" width="36" height="22" aria-hidden="true">
          <circle cx="13" cy="11" r="9" fill="#EB001B" fillOpacity="0.92" />
          <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.92" />
        </svg>
        <span>Mastercard</span>
      </span>
    );
  }
  if (brand === CARD_BRANDS.AMEX) {
    return (
      <span className="card-brand-logo card-brand-logo--amex" aria-label="American Express">
        AMEX
      </span>
    );
  }
  return (
    <span className="card-brand-logo card-brand-logo--unknown" aria-label="Card">
      CARD
    </span>
  );
}

export function CardPreview({
  cardNumber = '',
  cardholderName = '',
  expiry = '',
  brand = CARD_BRANDS.UNKNOWN,
}) {
  const formattedPreviewNumber = formatCardPreviewNumber(cardNumber, brand);
  const displayName = cardholderName.trim()
    ? cardholderName.trim().toUpperCase()
    : 'CARDHOLDER NAME';
  const displayExpiry = expiry.trim() ? expiry.trim() : 'MM/YY';

  const themeClass =
    brand === CARD_BRANDS.VISA
      ? 'virtual-card--visa'
      : brand === CARD_BRANDS.MASTERCARD
        ? 'virtual-card--mastercard'
        : brand === CARD_BRANDS.AMEX
          ? 'virtual-card--amex'
          : 'virtual-card--default';

  return (
    <aside className="preview-panel" aria-label="Live payment card preview">
      <div className="preview-header">
        <h2 className="section-subtitle">Live Card Preview</h2>
        <span className="preview-pill">
          {brand !== CARD_BRANDS.UNKNOWN ? brand : 'Auto-detect'}
        </span>
      </div>

      <div className={`virtual-card ${themeClass}`} data-testid="card-preview">
        <div className="virtual-card__shine" aria-hidden="true" />
        <div className="virtual-card__top">
          <div className="virtual-card__chip-row">
            <span className="card-chip" aria-hidden="true">
              <span className="card-chip__line" />
              <span className="card-chip__line" />
            </span>
            <svg
              className="contactless-icon"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8.5 14.5C9.8 13.2 9.8 10.8 8.5 9.5M11.5 16.5C13.8 14.2 13.8 9.8 11.5 7.5M14.5 18.5C17.8 15.2 17.8 8.8 14.5 5.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <BrandBadge brand={brand} />
        </div>

        <div className="virtual-card__number" aria-label="Formatted card number preview">
          {formattedPreviewNumber}
        </div>

        <div className="virtual-card__bottom">
          <div className="virtual-card__field">
            <span className="virtual-card__label">Cardholder</span>
            <span className="virtual-card__value virtual-card__name">
              {displayName}
            </span>
          </div>
          <div className="virtual-card__field virtual-card__field--right">
            <span className="virtual-card__label">Expires</span>
            <span className="virtual-card__value">{displayExpiry}</span>
          </div>
        </div>
      </div>

      <div className="security-notes">
        <div className="security-note">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M10 1.5a4.5 4.5 0 00-4.5 4.5v2H4a1.5 1.5 0 00-1.5 1.5v7A1.5 1.5 0 004 18h12a1.5 1.5 0 001.5-1.5v-7A1.5 1.5 0 0016 8h-1.5V6A4.5 4.5 0 0010 1.5zm-2.5 4.5a2.5 2.5 0 015 0v2h-5V6z"
              clipRule="evenodd"
            />
          </svg>
          <span>CVV is never displayed in preview or saved in history.</span>
        </div>
        <div className="security-note">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <span>Simulated gateway: 60% success, 25% decline, 15% 8s delay (6s timeout).</span>
        </div>
      </div>
    </aside>
  );
}
