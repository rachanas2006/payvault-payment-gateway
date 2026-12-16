import { create } from 'zustand';

export const STORAGE_KEY = 'payvault_transactions_v1';
export const MAX_ATTEMPTS = 3;

export const PAYMENT_STATUS = {
  IDLE: 'Idle',
  PROCESSING: 'Processing',
  SUCCESS: 'Success',
  FAILED: 'Failed',
  TIMEOUT: 'Timeout',
};

export function generateTransactionId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = Math.floor(Math.random() * 16);
    const v = char === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadHistoryFromStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      // Strip any sensitive keys and finalize any interrupted Processing state from prior session
      const { cvv: _cvv, cardNumber: _cardNumber, ...safeItem } = item;
      if (safeItem.status === PAYMENT_STATUS.PROCESSING) {
        return {
          ...safeItem,
          status: PAYMENT_STATUS.TIMEOUT,
          failureReason:
            safeItem.failureReason ||
            'Session was interrupted before gateway response completed.',
        };
      }
      return safeItem;
    });
  } catch {
    return [];
  }
}

function saveHistoryToStorage(history) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

function upsertTransaction(history, updatedTx) {
  const index = history.findIndex((tx) => tx.id === updatedTx.id);
  if (index === -1) {
    return [updatedTx, ...history];
  }
  const next = [...history];
  next[index] = updatedTx;
  // Move updated transaction to top so latest activity appears first
  const [item] = next.splice(index, 1);
  return [item, ...next];
}

export const usePaymentStore = create((set, get) => ({
  status: PAYMENT_STATUS.IDLE,
  currentTransaction: null,
  transactionHistory: loadHistoryFromStorage(),
  attemptNumber: 0,
  maxAttempts: MAX_ATTEMPTS,
  errorMessage: '',
  selectedTransactionId: null,
  formResetTrigger: 0,

  /**
   * Begin a new transaction or start a retry for the current transaction.
   * Preserves the same transaction ID across retries and prevents duplicate history entries.
   */
  beginPaymentAttempt: (metadata) => {
    const state = get();
    if (state.status === PAYMENT_STATUS.PROCESSING) {
      return null;
    }

    const isRetry =
      Boolean(state.currentTransaction) &&
      (state.status === PAYMENT_STATUS.FAILED ||
        state.status === PAYMENT_STATUS.TIMEOUT);

    if (isRetry && state.attemptNumber >= state.maxAttempts) {
      return null;
    }

    const now = new Date().toISOString();
    const nextAttempt = isRetry ? state.attemptNumber + 1 : 1;
    const transactionId = isRetry
      ? state.currentTransaction.id
      : generateTransactionId();

    const transactionRecord = isRetry
      ? {
          ...state.currentTransaction,
          status: PAYMENT_STATUS.PROCESSING,
          attemptNumber: nextAttempt,
          failureReason: '',
          updatedAt: now,
        }
      : {
          id: transactionId,
          amount: Number(metadata.amount),
          currency: metadata.currency,
          cardholderName: metadata.cardholderName,
          cardBrand: metadata.cardBrand,
          cardLast4: metadata.cardLast4,
          expiry: metadata.expiry,
          status: PAYMENT_STATUS.PROCESSING,
          attemptNumber: nextAttempt,
          maxAttempts: state.maxAttempts,
          failureReason: '',
          authCode: '',
          createdAt: now,
          updatedAt: now,
        };

    const nextHistory = upsertTransaction(
      state.transactionHistory,
      transactionRecord
    );
    saveHistoryToStorage(nextHistory);

    set({
      status: PAYMENT_STATUS.PROCESSING,
      currentTransaction: transactionRecord,
      transactionHistory: nextHistory,
      attemptNumber: nextAttempt,
      errorMessage: '',
    });

    return {
      transactionId,
      attemptNumber: nextAttempt,
    };
  },

  completePaymentSuccess: ({ authCode = '', timestamp } = {}) => {
    const state = get();
    if (!state.currentTransaction) return;

    const updatedAt = timestamp || new Date().toISOString();
    const updatedTx = {
      ...state.currentTransaction,
      status: PAYMENT_STATUS.SUCCESS,
      authCode,
      failureReason: '',
      updatedAt,
    };

    const nextHistory = upsertTransaction(state.transactionHistory, updatedTx);
    saveHistoryToStorage(nextHistory);

    set({
      status: PAYMENT_STATUS.SUCCESS,
      currentTransaction: updatedTx,
      transactionHistory: nextHistory,
      errorMessage: '',
    });
  },

  completePaymentFailure: ({ status, reason, timestamp }) => {
    const state = get();
    if (!state.currentTransaction) return;

    const resolvedStatus =
      status === PAYMENT_STATUS.TIMEOUT
        ? PAYMENT_STATUS.TIMEOUT
        : PAYMENT_STATUS.FAILED;

    const updatedAt = timestamp || new Date().toISOString();
    const updatedTx = {
      ...state.currentTransaction,
      status: resolvedStatus,
      failureReason: reason,
      updatedAt,
    };

    const nextHistory = upsertTransaction(state.transactionHistory, updatedTx);
    saveHistoryToStorage(nextHistory);

    set({
      status: resolvedStatus,
      currentTransaction: updatedTx,
      transactionHistory: nextHistory,
      errorMessage: reason,
    });
  },

  resetPayment: ({ clearForm = false } = {}) => {
    set((state) => ({
      status: PAYMENT_STATUS.IDLE,
      currentTransaction: null,
      attemptNumber: 0,
      errorMessage: '',
      formResetTrigger: clearForm
        ? state.formResetTrigger + 1
        : state.formResetTrigger,
    }));
  },

  selectTransaction: (id) => {
    set({ selectedTransactionId: id });
  },

  clearSelectedTransaction: () => {
    set({ selectedTransactionId: null });
  },

  clearHistory: () => {
    saveHistoryToStorage([]);
    set({
      transactionHistory: [],
      selectedTransactionId: null,
    });
  },

  hydrateHistoryFromStorage: () => {
    const loaded = loadHistoryFromStorage();
    set({ transactionHistory: loaded });
  },
}));
