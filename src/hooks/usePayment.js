import { useCallback, useEffect, useRef } from 'react';
import { processPayment } from '../services/mockGateway';
import { PAYMENT_STATUS, usePaymentStore } from '../store/paymentStore';
import { detectCardBrand, stripNonDigits } from '../utils/cardUtils';

export const REQUEST_TIMEOUT_MS = 6000;

export function usePayment() {
  const status = usePaymentStore((s) => s.status);
  const currentTransaction = usePaymentStore((s) => s.currentTransaction);
  const attemptNumber = usePaymentStore((s) => s.attemptNumber);
  const maxAttempts = usePaymentStore((s) => s.maxAttempts);
  const errorMessage = usePaymentStore((s) => s.errorMessage);
  const beginPaymentAttempt = usePaymentStore((s) => s.beginPaymentAttempt);
  const completePaymentSuccess = usePaymentStore((s) => s.completePaymentSuccess);
  const completePaymentFailure = usePaymentStore((s) => s.completePaymentFailure);
  const resetPayment = usePaymentStore((s) => s.resetPayment);

  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);
  const timeoutIdRef = useRef(null);
  const lastSubmissionRef = useRef(null);

  const cleanupPendingRequest = useCallback(() => {
    if (timeoutIdRef.current !== null) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupPendingRequest();
    };
  }, [cleanupPendingRequest]);

  const executeAttempt = useCallback(
    async (formValues) => {
      if (inFlightRef.current) {
        return;
      }

      const digits = stripNonDigits(formValues.cardNumber);
      const cardBrand = detectCardBrand(digits);
      const cardLast4 = digits.slice(-4);
      const sanitizedAmount = Number.parseFloat(formValues.amount);

      const attemptInfo = beginPaymentAttempt({
        amount: sanitizedAmount,
        currency: formValues.currency,
        cardholderName: formValues.cardholderName.trim(),
        cardBrand,
        cardLast4,
        expiry: formValues.expiry,
      });

      if (!attemptInfo) {
        return;
      }

      inFlightRef.current = true;
      lastSubmissionRef.current = { ...formValues };

      const controller = new AbortController();
      abortControllerRef.current = controller;

      let didTimeout = false;
      timeoutIdRef.current = setTimeout(() => {
        didTimeout = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      const gatewayPayload = {
        transactionId: attemptInfo.transactionId,
        attemptNumber: attemptInfo.attemptNumber,
        amount: sanitizedAmount,
        currency: formValues.currency,
        cardholderName: formValues.cardholderName.trim(),
        cardLast4,
        cardBrand,
        expiry: formValues.expiry,
      };

      try {
        const response = await processPayment(gatewayPayload, controller.signal);

        if (timeoutIdRef.current !== null) {
          clearTimeout(timeoutIdRef.current);
          timeoutIdRef.current = null;
        }
        abortControllerRef.current = null;

        if (response?.status === PAYMENT_STATUS.SUCCESS) {
          completePaymentSuccess({
            authCode: response.authCode,
            timestamp: response.timestamp,
          });
        } else {
          completePaymentFailure({
            status: PAYMENT_STATUS.FAILED,
            reason:
              response?.reason ||
              'The payment was declined by the gateway. Please verify your card details or try again.',
            timestamp: response?.timestamp,
          });
        }
      } catch (err) {
        if (timeoutIdRef.current !== null) {
          clearTimeout(timeoutIdRef.current);
          timeoutIdRef.current = null;
        }
        abortControllerRef.current = null;

        if (err?.name === 'AbortError' || didTimeout) {
          completePaymentFailure({
            status: PAYMENT_STATUS.TIMEOUT,
            reason:
              'The gateway did not respond within 6 seconds. The payment outcome may be uncertain—please check your transaction history before retrying.',
          });
        } else if (err?.isGatewayFailure) {
          completePaymentFailure({
            status: PAYMENT_STATUS.FAILED,
            reason:
              err.reason ||
              'Payment declined by the processing gateway.',
          });
        } else {
          // Network or unexpected client error: never expose raw JS errors
          completePaymentFailure({
            status: PAYMENT_STATUS.FAILED,
            reason:
              'Unable to reach the payment network right now. Please check your connection and try again.',
          });
        }
      } finally {
        inFlightRef.current = false;
      }
    },
    [beginPaymentAttempt, completePaymentFailure, completePaymentSuccess]
  );

  const submitPayment = useCallback(
    async (formValues) => {
      if (status !== PAYMENT_STATUS.IDLE) {
        return;
      }
      await executeAttempt(formValues);
    },
    [executeAttempt, status]
  );

  const retryPayment = useCallback(async () => {
    const canRetry =
      (status === PAYMENT_STATUS.FAILED || status === PAYMENT_STATUS.TIMEOUT) &&
      attemptNumber < maxAttempts &&
      Boolean(lastSubmissionRef.current);

    if (!canRetry) {
      return;
    }

    await executeAttempt(lastSubmissionRef.current);
  }, [attemptNumber, executeAttempt, maxAttempts, status]);

  const startNewPayment = useCallback(() => {
    cleanupPendingRequest();
    inFlightRef.current = false;
    lastSubmissionRef.current = null;
    resetPayment({ clearForm: true });
  }, [cleanupPendingRequest, resetPayment]);

  return {
    status,
    currentTransaction,
    attemptNumber,
    maxAttempts,
    errorMessage,
    isProcessing: status === PAYMENT_STATUS.PROCESSING,
    canRetry:
      (status === PAYMENT_STATUS.FAILED || status === PAYMENT_STATUS.TIMEOUT) &&
      attemptNumber < maxAttempts,
    isMaxAttemptsReached:
      (status === PAYMENT_STATUS.FAILED || status === PAYMENT_STATUS.TIMEOUT) &&
      attemptNumber >= maxAttempts,
    submitPayment,
    retryPayment,
    startNewPayment,
  };
}
