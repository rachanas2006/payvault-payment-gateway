import { useEffect, useRef, useState } from 'react';
import { PAYMENT_STATUS } from '../store/paymentStore';
import { formatCurrency, formatTimestamp } from '../utils/formatters';

export function StatusScreen({
  status,
  transaction,
  attemptNumber,
  maxAttempts,
  errorMessage,
  canRetry,
  isMaxAttemptsReached,
  onRetry,
  onStartNew,
}) {
  const containerRef = useRef(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (status !== PAYMENT_STATUS.IDLE && containerRef.current) {
      containerRef.current.focus();
    }
  }, [status, attemptNumber]);

  if (status === PAYMENT_STATUS.IDLE || !transaction) {
    return null;
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard?.writeText(transaction.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <section
      ref={containerRef}
      tabIndex={-1}
      className={`status-screen status-screen--${status.toLowerCase()}`}
      role={status === PAYMENT_STATUS.PROCESSING ? 'status' : 'region'}
      aria-live="polite"
      aria-label={`Payment ${status}`}
      data-testid="status-screen"
    >
      {status === PAYMENT_STATUS.PROCESSING && (
        <div className="status-body">
          <div className="status-icon-wrap status-icon-wrap--processing" aria-hidden="true">
            <span className="spinner spinner--lg" />
          </div>
          <span className="attempt-pill">
            Attempt {attemptNumber} of {maxAttempts}
          </span>
          <h2 className="status-title">Processing Your Payment</h2>
          <p className="status-subtitle">
            Securing authorization with the simulated gateway. Please wait...
          </p>

          <div className="status-meta-grid">
            <div className="meta-row">
              <span className="meta-label">Amount</span>
              <span className="meta-value">
                {formatCurrency(transaction.amount, transaction.currency)}{' '}
                {transaction.currency}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Transaction ID</span>
              <span className="meta-value meta-value--mono">{transaction.id}</span>
            </div>
          </div>
        </div>
      )}

      {status === PAYMENT_STATUS.SUCCESS && (
        <div className="status-body">
          <div className="status-icon-wrap status-icon-wrap--success" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none">
              <path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="status-badge status-badge--success">Payment Confirmed</span>
          <h2 className="status-title">Payment Successful</h2>
          <p className="status-subtitle">
            Your simulated payment has been authorized and recorded in transaction history.
          </p>

          <div className="status-meta-grid">
            <div className="meta-row">
              <span className="meta-label">Amount Paid</span>
              <span className="meta-value meta-value--highlight">
                {formatCurrency(transaction.amount, transaction.currency)}{' '}
                {transaction.currency}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Transaction ID</span>
              <span className="meta-value meta-value--mono meta-value--with-copy">
                <span>{transaction.id}</span>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={handleCopyId}
                  aria-label="Copy transaction ID"
                >
                  {copiedId ? 'Copied' : 'Copy'}
                </button>
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Card Used</span>
              <span className="meta-value">
                {transaction.cardBrand} •••• {transaction.cardLast4}
              </span>
            </div>
            {transaction.authCode && (
              <div className="meta-row">
                <span className="meta-label">Auth Code</span>
                <span className="meta-value meta-value--mono">
                  {transaction.authCode}
                </span>
              </div>
            )}
            <div className="meta-row">
              <span className="meta-label">Timestamp</span>
              <span className="meta-value">
                {formatTimestamp(transaction.updatedAt)}
              </span>
            </div>
          </div>

          <div className="status-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={onStartNew}
            >
              Make Another Payment
            </button>
          </div>
        </div>
      )}

      {status === PAYMENT_STATUS.FAILED && (
        <div className="status-body">
          <div className="status-icon-wrap status-icon-wrap--failed" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
              <path
                d="M15 9l-6 6M9 9l6 6"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="attempt-pill attempt-pill--failed">
            Attempt {attemptNumber} of {maxAttempts}
          </span>
          <h2 className="status-title">Payment Failed</h2>
          <p className="status-subtitle status-subtitle--error">
            {errorMessage || 'The payment could not be completed.'}
          </p>

          {isMaxAttemptsReached && (
            <div className="alert-box alert-box--danger" role="alert">
              Maximum retry limit reached ({maxAttempts} of {maxAttempts} attempts).
              This transaction has failed permanently. Please start a new payment with
              different card details.
            </div>
          )}

          <div className="status-meta-grid">
            <div className="meta-row">
              <span className="meta-label">Transaction ID</span>
              <span className="meta-value meta-value--mono">{transaction.id}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Amount</span>
              <span className="meta-value">
                {formatCurrency(transaction.amount, transaction.currency)}{' '}
                {transaction.currency}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Attempt Count</span>
              <span className="meta-value">
                Attempt {attemptNumber} of {maxAttempts}
              </span>
            </div>
          </div>

          <div className="status-actions">
            {canRetry && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={onRetry}
              >
                Retry Payment (Attempt {attemptNumber + 1} of {maxAttempts})
              </button>
            )}
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onStartNew}
            >
              {isMaxAttemptsReached ? 'Start New Payment' : 'Cancel & New Payment'}
            </button>
          </div>
        </div>
      )}

      {status === PAYMENT_STATUS.TIMEOUT && (
        <div className="status-body">
          <div className="status-icon-wrap status-icon-wrap--timeout" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path
                d="M12 7v5l3 2"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="attempt-pill attempt-pill--timeout">
            Attempt {attemptNumber} of {maxAttempts}
          </span>
          <h2 className="status-title">Payment Request Timed Out</h2>
          <p className="status-subtitle">
            The payment gateway took longer than 6 seconds to respond, so the request
            was safely cancelled.
          </p>

          <div className="alert-box alert-box--warning" role="alert">
            <strong>Uncertain Outcome:</strong> Because the gateway response timed out,
            the final transaction status may be uncertain. Please check your
            Transaction History below before retrying.
          </div>

          {isMaxAttemptsReached && (
            <div className="alert-box alert-box--danger" role="alert">
              Maximum retry limit reached ({maxAttempts} of {maxAttempts} attempts).
              Retry is disabled for this transaction. Please start a new payment.
            </div>
          )}

          <div className="status-meta-grid">
            <div className="meta-row">
              <span className="meta-label">Transaction ID</span>
              <span className="meta-value meta-value--mono">{transaction.id}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Amount</span>
              <span className="meta-value">
                {formatCurrency(transaction.amount, transaction.currency)}{' '}
                {transaction.currency}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Attempt Count</span>
              <span className="meta-value">
                Attempt {attemptNumber} of {maxAttempts}
              </span>
            </div>
          </div>

          <div className="status-actions">
            {canRetry && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={onRetry}
              >
                Retry Payment (Attempt {attemptNumber + 1} of {maxAttempts})
              </button>
            )}
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onStartNew}
            >
              {isMaxAttemptsReached ? 'Start New Payment' : 'Cancel & New Payment'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
