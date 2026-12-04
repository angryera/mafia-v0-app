type TransactionLock = { current: boolean };

/** One bookmaker action owns the pending state until its receipt has been handled. */
export async function runBookmakerTransaction(options: {
  lock: TransactionLock;
  check?: () => Promise<void>;
  send: () => Promise<`0x${string}`>;
  refresh: () => void;
  setPending: (pending: boolean) => void;
  setError: (error: string | null) => void;
  clearHash: () => void;
}): Promise<boolean> {
  if (options.lock.current) return false;
  options.lock.current = true;
  options.setPending(true);
  options.setError(null);
  options.clearHash();
  let finalSendStarted = false;
  try {
    await options.check?.();
    // An allowance check may have submitted an approval transaction.
    options.clearHash();
    finalSendStarted = true;
    await options.send();
    options.refresh();
    return true;
  } catch (cause) {
    if (!finalSendStarted) options.clearHash();
    options.setError(cause instanceof Error ? cause.message : "Bookmaker transaction failed.");
    return false;
  } finally {
    options.lock.current = false;
    options.setPending(false);
  }
}
