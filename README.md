# PayVault — Simulated Payment Gateway UI

> **Disclaimer:** This is a **frontend-only simulated payment gateway** built for demonstration and internship evaluation purposes. It **does not** connect to any payment processor (no Stripe, Razorpay, PayPal, or banking network) and **does not process real payments or store sensitive credentials**.

## Overview

PayVault is a responsive, fintech-grade Payment Gateway checkout and transaction management application built with **React.js (Vite)**, **JavaScript**, **Zustand**, **React Router**, and **CSS3**. It models a realistic payment lifecycle—including Luhn card validation, brand detection, live virtual card rendering, `AbortController`-enforced request timeouts, idempotent retry logic, and persistent browser transaction history.

## Features

- **Payment Form with Real-Time & On-Blur Validation**
  - Fields: Cardholder Name, Card Number, Expiry Date (`MM/YY`), CVV, Amount, and Currency (`INR` / `USD`).
  - Luhn algorithm verification for card numbers.
  - Internal digits-only card handling with automatic 4-digit space formatting in the UI.
  - Prefix detection for **Visa**, **Mastercard**, and **American Express**.
  - Brand-aware CVV validation (3 digits for Visa/Mastercard, 4 digits for Amex).
  - Past-date rejection for card expiry (`MM/YY`).
  - One-click sample test card chips (`Visa`, `Mastercard`, `Amex`) for quick evaluation.
  - Submit button remains disabled until every field is valid and no request is in flight.
- **Live Virtual Card Preview**
  - Updates immediately as you type Card Number, Cardholder Name, Expiry Date, and Card Brand.
  - Dynamically shifts card theme by detected brand.
  - **Never** displays CVV in the card preview or stores CVV/full card numbers in history.
- **Simulated Payment Gateway & AbortController Timeout**
  - Asynchronous mock gateway (`src/services/mockGateway.js`) with probabilistic outcomes.
  - 6-second frontend timeout enforced via `AbortController` that cancels pending gateway timers cleanly.
- **Idempotent Retry Logic (Max 3 Attempts)**
  - Tracks `Attempt 1 of 3`, `Attempt 2 of 3`, and `Attempt 3 of 3`.
  - Allows retries only after `Failed` or `Timeout`.
  - Reuses the exact `crypto.randomUUID()` transaction ID across retries and updates the existing transaction record instead of creating duplicate entries.
  - Permanently disables retry after 3 failed/timed-out attempts.
- **Persistent Transaction History & Details Modal**
  - Persists safe transaction metadata in `localStorage` and restores on refresh.
  - Displays newest transactions first with status filtering (`All`, `Success`, `Failed`, `Timeout`).
  - Clicking or pressing Enter on any row opens a `TransactionDetails` modal.
- **Accessibility & Responsive Design**
  - Visible labels, `aria-label`, `aria-describedby`, `aria-invalid`, and `aria-live="polite"`.
  - Automatic focus management on state transitions and modal open/close.
  - Responsive layout tested for both `375px` mobile (stacked history cards) and `1280px` desktop.

## Technology Stack

- **Framework:** React 19 + Vite 6
- **Language:** JavaScript (ES Modules)
- **State Management:** Zustand 5
- **Routing:** React Router DOM 7
- **Styling:** Vanilla CSS3 (`global.css` + `components.css`)
- **Browser APIs:** `localStorage`, `AbortController`, `crypto.randomUUID()`, `Intl.NumberFormat`
- **Testing:** Vitest + React Testing Library + jsdom

## Folder Structure

```text
payment-gateway/
├── .gitignore
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
├── README.md
└── src/
    ├── components/
    │   ├── CardInput.jsx
    │   ├── CardPreview.jsx
    │   ├── Header.jsx
    │   ├── PaymentForm.jsx
    │   ├── StatusScreen.jsx
    │   ├── TransactionDetails.jsx
    │   └── TransactionHistory.jsx
    ├── hooks/
    │   └── usePayment.js
    ├── services/
    │   └── mockGateway.js
    ├── store/
    │   └── paymentStore.js
    ├── styles/
    │   ├── components.css
    │   └── global.css
    ├── test/
    │   ├── paymentFlow.test.jsx
    │   └── setup.js
    │   └── validation.test.js
    ├── utils/
    │   ├── cardUtils.js
    │   ├── formatters.js
    │   └── validation.js
    ├── App.jsx
    └── main.jsx
```

## Installation & Local Development

1. Navigate to the project directory:
   ```bash
   cd payment-gateway
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

5. Preview the production build locally:
   ```bash
   npm run preview
   ```

## Payment Simulation & Gateway Probabilities

When you click **Pay**, `usePayment` generates a unique transaction ID with `crypto.randomUUID()` before the first attempt, transitions the UI to `Processing`, and invokes `processPayment(payload, signal)` in `src/services/mockGateway.js`:

| Outcome | Probability | Simulated Delay | Behavior |
| :--- | :---: | :---: | :--- |
| **Success** | 60% | ~2 seconds | Resolves with authorization code and updates history to `Success`. |
| **Gateway Failure** | 25% | ~2 seconds | Returns a readable decline reason (e.g., *"Insufficient funds in the account."*). |
| **Delayed Response** | 15% | 8 seconds | Exceeds the frontend's 6-second `AbortController` timeout, triggering `Timeout`. |

## Retry & Timeout Logic

- **6-Second Timeout (`AbortController`):** Every payment attempt starts a 6,000 ms timer. If the gateway does not respond within 6 seconds (as occurs in the 15% 8-second delay scenario), `controller.abort()` fires, cancels the mock gateway's `setTimeout`, sets status to `Timeout`, and warns the user that the outcome may be uncertain and to review Transaction History before retrying.
- **Idempotency Across Retries:** Retrying a `Failed` or `Timeout` transaction reuses the original `transactionId` and updates the existing record in Zustand and `localStorage` rather than inserting a duplicate entry.
- **Maximum 3 Attempts:** After 3 unsuccessful attempts, the retry button is removed/disabled and a permanent failure message is displayed.
- **Duplicate Submission Guard:** An in-flight ref guard and disabled submit button prevent concurrent payment requests.

## Testing

Run the automated test suite (Vitest + React Testing Library):

```bash
npm test
```

The test suite covers:
- Empty form & on-blur validation
- Luhn validation, Visa/Mastercard/Amex prefix detection, and 4-digit spacing
- Expiry date format and past-month rejection
- 3-digit vs 4-digit (Amex) CVV rules
- Zero, negative, and malformed amount rejection
- Currency switching (`INR` / `USD`) and live card preview (verifying CVV is never displayed)
- Full `Idle -> Processing -> Success` lifecycle and `localStorage` persistence
- 6-second `AbortController` timeout cancelling 8-second delayed responses
- Retry up to 3 attempts preserving the same Transaction ID and avoiding duplicate history records
- Friendly network error handling without exposing raw JavaScript errors
- Transaction History restoration and `TransactionDetails` modal inspection

## Assumptions and Limitations

- Because this is a pure frontend simulation, card numbers are validated syntactically (prefix + length + Luhn) and never transmitted over a network.
- `localStorage` persistence is browser- and origin-scoped; clearing browser site data resets transaction history.
- Sensitive values (`cvv` and full `cardNumber`) are kept strictly in ephemeral component memory during active checkout and are never persisted to `localStorage`, Zustand history, or console output.

## Deployment Instructions (GitHub & Vercel)

1. Push the `payment-gateway` folder as the root of a public GitHub repository.
2. Go to [Vercel](https://vercel.com/), click **Add New Project**, and import your GitHub repository.
3. Keep the framework preset as **Vite** (`Build Command: npm run build`, `Output Directory: dist`). The included `vercel.json` handles SPA routing rewrites.
4. Click **Deploy**.
