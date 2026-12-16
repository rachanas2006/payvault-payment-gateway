const FAILURE_REASONS = [
  'Insufficient funds in the account.',
  'Payment declined by the issuing bank.',
  'Card security verification failed.',
  'Transaction limit exceeded for this card.',
];

export const GATEWAY_CONFIG = {
  SUCCESS_PROBABILITY: 0.6,
  FAILURE_PROBABILITY: 0.25,
  DELAYED_PROBABILITY: 0.15,
  NORMAL_DELAY_MS: 2000,
  DELAYED_RESPONSE_MS: 8000,
};

function createAbortError(message = 'Payment request was aborted.') {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

function generateAuthCode() {
  return `AUTH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

/**
 * Asynchronous mock payment gateway service.
 * Simulates network latency and probabilistic outcomes without processing real payments.
 *
 * Outcomes:
 * - 60% Success (~2s)
 * - 25% Gateway-declared Failure (~2s)
 * - 15% Delayed response (8s, triggers frontend 6s AbortController timeout)
 */
export function processPayment(payload, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError('Payment request aborted before dispatch.'));
      return;
    }

    const roll = Math.random();
    const isDelayed =
      roll >= GATEWAY_CONFIG.SUCCESS_PROBABILITY + GATEWAY_CONFIG.FAILURE_PROBABILITY;
    const isSuccess = roll < GATEWAY_CONFIG.SUCCESS_PROBABILITY;

    const delayMs = isDelayed
      ? GATEWAY_CONFIG.DELAYED_RESPONSE_MS
      : GATEWAY_CONFIG.NORMAL_DELAY_MS;

    let timerId = null;

    const onAbort = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      signal?.removeEventListener('abort', onAbort);
      reject(createAbortError('Payment request timed out.'));
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    timerId = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      timerId = null;

      if (signal?.aborted) {
        reject(createAbortError('Payment request timed out.'));
        return;
      }

      const timestamp = new Date().toISOString();

      if (isSuccess || isDelayed) {
        resolve({
          status: 'Success',
          transactionId: payload.transactionId,
          amount: payload.amount,
          currency: payload.currency,
          timestamp,
          authCode: generateAuthCode(),
          message: 'Payment authorized and settled successfully.',
        });
        return;
      }

      const reason =
        FAILURE_REASONS[Math.floor(Math.random() * FAILURE_REASONS.length)];

      resolve({
        status: 'Failed',
        transactionId: payload.transactionId,
        amount: payload.amount,
        currency: payload.currency,
        timestamp,
        reason,
      });
    }, delayMs);
  });
}
