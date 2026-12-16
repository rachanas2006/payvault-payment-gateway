import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as mockGateway from '../services/mockGateway';
import { STORAGE_KEY, usePaymentStore } from '../store/paymentStore';

function fillValidVisaForm({ amount = '1500.00', currency = 'INR' } = {}) {
  fireEvent.change(screen.getByLabelText(/Currency/i), {
    target: { value: currency },
  });
  fireEvent.change(screen.getByLabelText(/Payment Amount/i), {
    target: { value: amount },
  });
  fireEvent.change(screen.getByLabelText(/Cardholder Name/i), {
    target: { value: 'Aarav Sharma' },
  });
  fireEvent.change(screen.getByLabelText(/^Card Number$/i), {
    target: { value: '4111111111111111' },
  });
  fireEvent.change(screen.getByLabelText(/Expiry Date/i), {
    target: { value: '1229' },
  });
  fireEvent.change(screen.getByLabelText(/CVV Security Code/i), {
    target: { value: '424' },
  });
}

describe('Mock Gateway & Full Payment Lifecycle Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('shows individual field error messages on blur when empty and keeps submit disabled', () => {
    render(<App />);

    const nameInput = screen.getByLabelText(/Cardholder Name/i);
    const cardInput = screen.getByLabelText(/^Card Number$/i);
    const expiryInput = screen.getByLabelText(/Expiry Date/i);
    const cvvInput = screen.getByLabelText(/CVV Security Code/i);
    const amountInput = screen.getByLabelText(/Payment Amount/i);

    fireEvent.blur(nameInput);
    fireEvent.blur(cardInput);
    fireEvent.blur(expiryInput);
    fireEvent.blur(cvvInput);
    fireEvent.blur(amountInput);

    expect(screen.getByText(/Cardholder name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Card number is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Expiry date is required/i)).toBeInTheDocument();
    expect(screen.getByText(/CVV is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Amount is required/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pay/i })).toBeDisabled();
  });

  it('updates live card preview immediately, formats card number, switches currency, and never shows CVV', () => {
    render(<App />);

    const submitBtn = screen.getByRole('button', { name: /Pay/i });
    expect(submitBtn).toBeDisabled();

    fillValidVisaForm({ amount: '99.50', currency: 'USD' });

    expect(screen.getByLabelText(/^Card Number$/i)).toHaveValue(
      '4111 1111 1111 1111'
    );
    expect(screen.getByTestId('detected-card-brand')).toHaveTextContent('Visa');

    const preview = screen.getByTestId('card-preview');
    expect(preview).toHaveTextContent('4111 1111 1111 1111');
    expect(preview).toHaveTextContent('AARAV SHARMA');
    expect(preview).toHaveTextContent('12/29');
    expect(preview).not.toHaveTextContent('424');

    expect(submitBtn).toBeEnabled();
    expect(submitBtn).toHaveTextContent('$99.50');

    fireEvent.change(screen.getByLabelText(/Currency/i), {
      target: { value: 'INR' },
    });
    expect(submitBtn).toHaveTextContent('₹99.50');
  });

  it('handles a successful payment lifecycle and persists to localStorage', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);

    render(<App />);
    fillValidVisaForm({ amount: '2500', currency: 'INR' });

    fireEvent.click(screen.getByRole('button', { name: /Pay/i }));

    expect(screen.getByText(/Processing Your Payment/i)).toBeInTheDocument();
    expect(screen.getByText(/Attempt 1 of 3/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.getByText(/Payment Successful/i)).toBeInTheDocument();

    const tbody = screen.getByTestId('transaction-history').querySelector('tbody');
    expect(within(tbody).getByText('Success')).toBeInTheDocument();
    expect(within(tbody).getByText(/Visa •••• 1111/i)).toBeInTheDocument();

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('Success');
    expect(stored[0].cvv).toBeUndefined();
    expect(stored[0].cardNumber).toBeUndefined();
  });

  it('triggers 6-second AbortController timeout on 8-second delayed gateway response and allows retry', async () => {
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.92) // Attempt 1 => 8s delay -> 6s timeout
      .mockReturnValueOnce(0.15); // Attempt 2 => 2s success

    render(<App />);
    fillValidVisaForm({ amount: '49.00', currency: 'USD' });

    fireEvent.click(screen.getByRole('button', { name: /Pay/i }));
    expect(screen.getByText(/Processing Your Payment/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5900);
    });
    expect(screen.getByText(/Processing Your Payment/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(screen.getByText(/Payment Request Timed Out/i)).toBeInTheDocument();
    expect(
      screen.getByText(/final transaction status may be uncertain/i)
    ).toBeInTheDocument();

    const txIdAfterTimeout = usePaymentStore.getState().currentTransaction.id;

    fireEvent.click(
      screen.getByRole('button', { name: /Retry Payment \(Attempt 2 of 3\)/i })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.getByText(/Payment Successful/i)).toBeInTheDocument();
    expect(usePaymentStore.getState().currentTransaction.id).toBe(txIdAfterTimeout);
    expect(usePaymentStore.getState().transactionHistory).toHaveLength(1);
    expect(usePaymentStore.getState().transactionHistory[0].attemptNumber).toBe(2);
  });

  it('retries failed payments up to 3 attempts using the exact same transaction ID without duplicate history records', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);

    render(<App />);
    fillValidVisaForm({ amount: '1200', currency: 'INR' });

    // Attempt 1
    fireEvent.click(screen.getByRole('button', { name: /Pay/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.getByText(/Payment Failed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Attempt 1 of 3/i).length).toBeGreaterThan(0);

    const firstTxId = usePaymentStore.getState().currentTransaction.id;

    // Attempt 2 (Retry 1)
    fireEvent.click(
      screen.getByRole('button', { name: /Retry Payment \(Attempt 2 of 3\)/i })
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.getAllByText(/Attempt 2 of 3/i).length).toBeGreaterThan(0);
    expect(usePaymentStore.getState().currentTransaction.id).toBe(firstTxId);
    expect(usePaymentStore.getState().transactionHistory).toHaveLength(1);

    // Attempt 3 (Retry 2)
    fireEvent.click(
      screen.getByRole('button', { name: /Retry Payment \(Attempt 3 of 3\)/i })
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.getAllByText(/Attempt 3 of 3/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Maximum retry limit reached/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Retry Payment/i })
    ).not.toBeInTheDocument();
    expect(usePaymentStore.getState().currentTransaction.id).toBe(firstTxId);
    expect(usePaymentStore.getState().transactionHistory).toHaveLength(1);
    expect(usePaymentStore.getState().transactionHistory[0].attemptNumber).toBe(3);
  });

  it('handles unexpected network errors with a friendly message and never exposes raw JS errors', async () => {
    vi.spyOn(mockGateway, 'processPayment').mockRejectedValueOnce(
      new Error('TypeError: internal socket reset at 0x8421')
    );

    render(<App />);
    fillValidVisaForm({ amount: '500', currency: 'INR' });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Pay/i }));
    });

    const statusScreen = screen.getByTestId('status-screen');
    expect(statusScreen).toHaveTextContent(
      /Unable to reach the payment network right now/i
    );
    expect(statusScreen).not.toHaveTextContent(/0x8421/i);
    expect(statusScreen).not.toHaveTextContent(/socket reset/i);
  });

  it('restores transaction history from localStorage and opens TransactionDetails modal on click', () => {
    const persistedTx = [
      {
        id: '11111111-2222-4333-8444-555555555555',
        amount: 3450,
        currency: 'INR',
        cardholderName: 'Priya Nair',
        cardBrand: 'Mastercard',
        cardLast4: '0004',
        expiry: '08/28',
        status: 'Success',
        attemptNumber: 1,
        maxAttempts: 3,
        failureReason: '',
        authCode: 'AUTH-TEST99',
        createdAt: '2026-12-16T10:00:00.000Z',
        updatedAt: '2026-12-16T10:00:02.000Z',
      },
    ];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedTx));
    usePaymentStore.getState().hydrateHistoryFromStorage();

    render(<App />);

    const row = screen.getByLabelText(
      /View details for transaction 11111111-2222-4333-8444-555555555555/i
    );
    fireEvent.click(row);

    const modal = screen.getByTestId('transaction-details-modal');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('Priya Nair');
    expect(modal).toHaveTextContent('Mastercard •••• 0004');
    expect(modal).toHaveTextContent('AUTH-TEST99');

    fireEvent.click(screen.getByRole('button', { name: /Close transaction details/i }));
    expect(screen.queryByTestId('transaction-details-modal')).not.toBeInTheDocument();
  });

  it('mockGateway rejects with AbortError immediately when signal aborts', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.95);
    const controller = new AbortController();

    const promise = mockGateway.processPayment(
      { transactionId: 'tx-abort-test', amount: 100, currency: 'USD' },
      controller.signal
    );

    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });
});
