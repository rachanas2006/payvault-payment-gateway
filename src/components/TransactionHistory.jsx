import { useMemo, useState } from 'react';
import { PAYMENT_STATUS, usePaymentStore } from '../store/paymentStore';
import { formatCurrency, formatTimestamp } from '../utils/formatters';

const FILTER_OPTIONS = ['All', 'Success', 'Failed', 'Timeout'];

export function TransactionHistory({ limit = null }) {
  const transactionHistory = usePaymentStore((s) => s.transactionHistory);
  const selectTransaction = usePaymentStore((s) => s.selectTransaction);
  const clearHistory = usePaymentStore((s) => s.clearHistory);
  const currentStatus = usePaymentStore((s) => s.status);

  const [filter, setFilter] = useState('All');

  const filtered = useMemo(() => {
    const items =
      filter === 'All'
        ? transactionHistory
        : transactionHistory.filter((tx) => tx.status === filter);
    return limit ? items.slice(0, limit) : items;
  }, [filter, limit, transactionHistory]);

  return (
    <section
      className="history-card"
      aria-labelledby="history-heading"
      data-testid="transaction-history"
    >
      <div className="history-header">
        <div>
          <h2 id="history-heading" className="section-title">
            Transaction History
          </h2>
          <p className="section-caption">
            Saved locally in your browser. Click any transaction to inspect full details.
          </p>
        </div>

        <div className="history-controls">
          <div className="filter-pills" role="group" aria-label="Filter transactions by status">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-pill ${filter === option ? 'filter-pill--active' : ''}`}
                onClick={() => setFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>

          {transactionHistory.length > 0 && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={clearHistory}
              disabled={currentStatus === PAYMENT_STATUS.PROCESSING}
            >
              Clear History
            </button>
          )}
        </div>
      </div>

      {transactionHistory.length === 0 ? (
        <div className="empty-state" data-testid="history-empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
              <rect
                x="3"
                y="5"
                width="18"
                height="14"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </div>
          <h3 className="empty-state__title">No transactions yet</h3>
          <p className="empty-state__text">
            Submit a simulated payment above to see real-time transaction tracking,
            idempotent retries, and persisted history.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state__title">No {filter.toLowerCase()} transactions</h3>
          <p className="empty-state__text">
            Try selecting another filter to view your recorded transactions.
          </p>
        </div>
      ) : (
        <div className="history-table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th scope="col">Transaction ID</th>
                <th scope="col">Card</th>
                <th scope="col">Amount</th>
                <th scope="col">Currency</th>
                <th scope="col">Status</th>
                <th scope="col">Attempts</th>
                <th scope="col">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => (
                <tr
                  key={tx.id}
                  className="history-row"
                  tabIndex={0}
                  onClick={() => selectTransaction(tx.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectTransaction(tx.id);
                    }
                  }}
                  aria-label={`View details for transaction ${tx.id}`}
                >
                  <td className="mono-cell" data-label="Transaction ID" title={tx.id}>
                    {tx.id}
                  </td>
                  <td data-label="Card">
                    {tx.cardBrand} •••• {tx.cardLast4}
                  </td>
                  <td className="amount-cell" data-label="Amount">
                    {formatCurrency(tx.amount, tx.currency)}
                  </td>
                  <td data-label="Currency">{tx.currency}</td>
                  <td data-label="Status">
                    <span className={`status-badge status-badge--${tx.status.toLowerCase()}`}>
                      {tx.status}
                    </span>
                  </td>
                  <td data-label="Attempts">
                    {tx.attemptNumber} / {tx.maxAttempts}
                  </td>
                  <td data-label="Timestamp">
                    {formatTimestamp(tx.updatedAt || tx.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
