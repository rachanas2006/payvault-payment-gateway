import { useEffect, useRef } from 'react';
import { usePaymentStore } from '../store/paymentStore';
import { formatCurrency, formatTimestamp } from '../utils/formatters';

export function TransactionDetails() {
  const selectedId = usePaymentStore((s) => s.selectedTransactionId);
  const transactionHistory = usePaymentStore((s) => s.transactionHistory);
  const clearSelectedTransaction = usePaymentStore(
    (s) => s.clearSelectedTransaction
  );

  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  const transaction = transactionHistory.find((tx) => tx.id === selectedId);

  useEffect(() => {
    if (!transaction) return undefined;

    previousFocusRef.current = document.activeElement;
    closeBtnRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        clearSelectedTransaction();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [transaction, clearSelectedTransaction]);

  if (!transaction) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          clearSelectedTransaction();
        }
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
        data-testid="transaction-details-modal"
      >
        <div className="modal-header">
          <div>
            <span
              className={`status-badge status-badge--${transaction.status.toLowerCase()}`}
            >
              {transaction.status}
            </span>
            <h2 id="tx-modal-title" className="modal-title">
              Transaction Details
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close-btn"
            onClick={clearSelectedTransaction}
            aria-label="Close transaction details"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-amount-banner">
            <span className="detail-amount-label">Transaction Amount</span>
            <span className="detail-amount-value">
              {formatCurrency(transaction.amount, transaction.currency)}{' '}
              <small>{transaction.currency}</small>
            </span>
          </div>

          <dl className="detail-list">
            <div className="detail-item">
              <dt>Transaction ID</dt>
              <dd className="mono-text">{transaction.id}</dd>
            </div>
            <div className="detail-item">
              <dt>Cardholder</dt>
              <dd>{transaction.cardholderName}</dd>
            </div>
            <div className="detail-item">
              <dt>Card</dt>
              <dd>
                {transaction.cardBrand} •••• {transaction.cardLast4} (Exp{' '}
                {transaction.expiry})
              </dd>
            </div>
            <div className="detail-item">
              <dt>Attempts</dt>
              <dd>
                Attempt {transaction.attemptNumber} of {transaction.maxAttempts}
              </dd>
            </div>
            {transaction.authCode && (
              <div className="detail-item">
                <dt>Authorization Code</dt>
                <dd className="mono-text">{transaction.authCode}</dd>
              </div>
            )}
            {transaction.failureReason && (
              <div className="detail-item detail-item--full">
                <dt>Gateway Note</dt>
                <dd className="detail-error-text">{transaction.failureReason}</dd>
              </div>
            )}
            <div className="detail-item">
              <dt>Created At</dt>
              <dd>{formatTimestamp(transaction.createdAt)}</dd>
            </div>
            <div className="detail-item">
              <dt>Last Updated</dt>
              <dd>{formatTimestamp(transaction.updatedAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--primary"
            onClick={clearSelectedTransaction}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
