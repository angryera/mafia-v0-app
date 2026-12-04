import { formatUnits, type Hash } from "viem";

export const VAULT_SCHEDULE_PATH = "/vault/countdown";

export function vaultBalanceText(amount: bigint, decimals = 18): string {
  return formatUnits(amount, decimals);
}

/** A partial read must not be shown as the balance of both vault addresses. */
export function combinedVaultBalance(first: bigint | null, second: bigint | null): bigint | null {
  return first === null || second === null ? null : first + second;
}

export function vaultCanConvert(routerHasCode: boolean | null, connected: boolean, busy: boolean): boolean {
  return routerHasCode === true && connected && !busy;
}

export type VaultConversionStage = "simulating" | "wallet" | "confirming" | "confirmed";

/** Completion is reported only after a successful receipt on the submitting chain. */
export async function runVaultConversion({
  simulate,
  isCurrent,
  write,
  wait,
  onProgress,
  onConfirmed,
}: {
  simulate: () => Promise<unknown>;
  isCurrent: () => boolean;
  write: () => Promise<Hash>;
  wait: (hash: Hash) => Promise<"success" | "reverted">;
  onProgress: (stage: VaultConversionStage, hash?: Hash) => void;
  onConfirmed: () => void;
}): Promise<Hash> {
  onProgress("simulating");
  await simulate();
  if (!isCurrent()) throw new Error("Network changed before the transaction was submitted.");

  onProgress("wallet");
  const hash = await write();
  onProgress("confirming", hash);
  if ((await wait(hash)) !== "success") throw new Error("Vault conversion transaction reverted.");

  onProgress("confirmed", hash);
  onConfirmed();
  return hash;
}
