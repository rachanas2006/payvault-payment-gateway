import { NavLink } from 'react-router-dom';
import { usePaymentStore } from '../store/paymentStore';

export function Header() {
  const transactionCount = usePaymentStore((s) => s.transactionHistory.length);

  return (
    <header className="app-header">
      <div className="container header-inner">
        <NavLink to="/" className="brand" aria-label="PayVault Home">
          <span className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
              <defs>
                <linearGradient id="pvGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="9" fill="url(#pvGrad)" />
              <path
                d="M10 16.5L14 20.5L22.5 11.5"
                stroke="white"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-text-group">
            <span className="brand-name">PayVault</span>
            <span className="brand-badge">Sandbox Gateway</span>
          </span>
        </NavLink>

        <nav className="header-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? 'nav-link--active' : ''}`
            }
          >
            Checkout
          </NavLink>
          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'nav-link--active' : ''}`
            }
          >
            <span>Transactions</span>
            {transactionCount > 0 && (
              <span className="nav-count" aria-label={`${transactionCount} transactions`}>
                {transactionCount}
              </span>
            )}
          </NavLink>
        </nav>

        <div className="header-status" aria-label="Simulated encryption status">
          <span className="status-dot" aria-hidden="true" />
          <span className="header-status-text">Simulated TLS 1.3</span>
        </div>
      </div>
    </header>
  );
}
