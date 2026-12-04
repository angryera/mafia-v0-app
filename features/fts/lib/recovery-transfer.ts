import { getAddress, isAddress, zeroAddress, type Address, type Hash } from "viem";

export interface RecoveryTransferRequest {
  owner: string | undefined;
  recipient: string;
  amount: bigint;
}

export function recoveryTransferError(
  { owner, recipient, amount }: RecoveryTransferRequest,
  balance: bigint | null = null,
): string | null {
  if (!owner || !isAddress(owner, { strict: false })) return "Connect your wallet.";
  if (!isAddress(recipient, { strict: false }) || getAddress(recipient) === zeroAddress) {
    return "Enter a valid recipient wallet.";
  }
  if (owner.toLowerCase() === recipient.toLowerCase()) {
    return "You cannot transfer founder shares to yourself.";
  }
  if (amount <= 0n) return "Enter an amount greater than zero.";
  if (balance !== null && amount > balance) {
    return "Liquid founder-share balance changed. Review the transfer again.";
  }
  return null;
}

export async function executeRecoveryTransfer(
  request: RecoveryTransferRequest,
  operations: {
    readBalance: () => Promise<bigint>;
    write: (recipient: Address, amount: bigint) => Promise<Hash>;
    waitForReceipt: (hash: Hash) => Promise<{ status: string }>;
    refresh: () => Promise<unknown>;
  },
): Promise<{ hash: Hash; refreshError: Error | null }> {
  const initialError = recoveryTransferError(request);
  if (initialError) throw new Error(initialError);

  const balance = await operations.readBalance();
  const freshError = recoveryTransferError(request, balance);
  if (freshError) throw new Error(freshError);

  const hash = await operations.write(getAddress(request.recipient), request.amount);
  const receipt = await operations.waitForReceipt(hash);
  if (receipt.status !== "success") throw new Error("Transaction reverted.");

  // The transfer is final once the receipt succeeds. A failed balance refresh
  // must never make the caller report the confirmed transfer as failed.
  let refreshError: Error | null = null;
  try {
    await operations.refresh();
  } catch (error) {
    refreshError = error instanceof Error ? error : new Error(String(error));
  }
  return { hash, refreshError };
}
