"use client";

import { useEffect, useMemo, useRef } from "react";
import { useWaitForTransactionReceipt } from "wagmi";
import { useChainWriteContract } from "@/hooks/use-chain-write-contract";
import { receiptOutcome } from "@/hooks/contract-transaction-state";

interface UseContractTransactionOptions {
  /** Runs once per transaction hash after its receipt is confirmed. */
  onSuccess?: () => void;
  /** Runs once per write error, such as a wallet rejection. */
  onWriteError?: (error: Error) => void;
  /** Runs once per failed receipt. */
  onReceiptError?: (error: Error) => void;
  /** Blocks to wait before the receipt counts as confirmed. Defaults to 1. */
  confirmations?: number;
}

/**
 * Write + receipt lifecycle for a single contract transaction.
 * Callbacks may change identity between renders without re-firing.
 * `writeAsync` is the same chain-aware write used when the caller must await the hash.
 */
export function useContractTransaction({
  onSuccess,
  onWriteError,
  onReceiptError,
  confirmations,
}: UseContractTransactionOptions = {}) {
  const {
    writeContract,
    writeContractAsync,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useChainWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash, confirmations });
  const outcome = receiptOutcome(receipt.isSuccess, receipt.data?.status);
  const revertedError = useMemo(
    () => outcome === "reverted" ? new Error("Transaction reverted") : null,
    [outcome],
  );
  const receiptError = receipt.error ?? revertedError;

  const onSuccessRef = useRef(onSuccess);
  const onWriteErrorRef = useRef(onWriteError);
  const onReceiptErrorRef = useRef(onReceiptError);
  const firedSuccessHash = useRef<typeof hash>(undefined);
  const firedWriteError = useRef<unknown>(undefined);
  const firedReceiptError = useRef<{ hash: typeof hash; error: unknown }>({ hash: undefined, error: undefined });

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onWriteErrorRef.current = onWriteError;
    onReceiptErrorRef.current = onReceiptError;
  });

  useEffect(() => {
    if (outcome !== "confirmed" || !hash) return;
    if (firedSuccessHash.current === hash) return;
    firedSuccessHash.current = hash;
    onSuccessRef.current?.();
  }, [outcome, hash]);

  useEffect(() => {
    if (!writeError) return;
    if (firedWriteError.current === writeError) return;
    firedWriteError.current = writeError;
    onWriteErrorRef.current?.(writeError);
  }, [writeError]);

  useEffect(() => {
    if (!receiptError) return;
    if (firedReceiptError.current.hash === hash && firedReceiptError.current.error === receiptError) return;
    firedReceiptError.current = { hash, error: receiptError };
    onReceiptErrorRef.current?.(receiptError);
  }, [hash, receiptError]);

  return {
    write: writeContract,
    writeAsync: writeContractAsync,
    reset,
    hash,
    error: writeError ?? receiptError,
    writeError,
    receiptError,
    isPending,
    isConfirming: receipt.isLoading,
    isSuccess: outcome === "confirmed",
    isLoading: isPending || receipt.isLoading,
    receipt,
  };
}
