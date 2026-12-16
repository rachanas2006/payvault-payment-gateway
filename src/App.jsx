import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CardPreview } from './components/CardPreview';
import { Header } from './components/Header';
import { PaymentForm } from './components/PaymentForm';
import { StatusScreen } from './components/StatusScreen';
import { TransactionDetails } from './components/TransactionDetails';
import { TransactionHistory } from './components/TransactionHistory';
import { usePayment } from './hooks/usePayment';
import { PAYMENT_STATUS, usePaymentStore } from './store/paymentStore';
import { CARD_BRANDS } from './utils/cardUtils';

function CheckoutDashboard({ payment, preview, onPreviewChange, formResetTrigger }) {
  const showStatusScreen = payment.status !== PAYMENT_STATUS.IDLE;

  return (
    <>
      <section className="checkout-grid" aria-label="Payment checkout workspace">
        <div className="surface-card">
          {showStatusScreen ? (
            <StatusScreen
              status={payment.status}
              transaction={payment.currentTransaction}
              attemptNumber={payment.attemptNumber}
              maxAttempts={payment.maxAttempts}
              errorMessage={payment.errorMessage}
              canRetry={payment.canRetry}
              isMaxAttemptsReached={payment.isMaxAttemptsReached}
              onRetry={payment.retryPayment}
              onStartNew={payment.startNewPayment}
            />
          ) : (
            <PaymentForm
              isProcessing={payment.isProcessing}
              disabled={showStatusScreen}
              formResetTrigger={formResetTrigger}
              onPreviewChange={onPreviewChange}
              onSubmit={payment.submitPayment}
            />
          )}
        </div>

        <div className="surface-card">
          <CardPreview
            cardNumber={preview.cardNumber}
            cardholderName={preview.cardholderName}
            expiry={preview.expiry}
            brand={preview.brand}
          />
        </div>
      </section>

      <TransactionHistory />
    </>
  );
}

export function AppContent() {
  const payment = usePayment();
  const formResetTrigger = usePaymentStore((s) => s.formResetTrigger);

  const [preview, setPreview] = useState({
    cardNumber: '',
    cardholderName: '',
    expiry: '',
    brand: CARD_BRANDS.UNKNOWN,
  });

  const handlePreviewChange = useCallback((nextPreview) => {
    setPreview(nextPreview);
  }, []);

  return (
    <div className="app-shell">
      <Header />

      <main className="container main-content">
        <Routes>
          <Route
            path="/"
            element={
              <CheckoutDashboard
                payment={payment}
                preview={preview}
                onPreviewChange={handlePreviewChange}
                formResetTrigger={formResetTrigger}
              />
            }
          />
          <Route path="/transactions" element={<TransactionHistory />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>PayVault Simulated Payment Gateway</span>
          <span>For demonstration only — does not process real financial transactions.</span>
        </div>
      </footer>

      <TransactionDetails />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
