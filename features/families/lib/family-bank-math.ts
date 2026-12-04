/** `amount` is the treasury debit; fee is deducted from the native payout. */
export function quoteNativeWithdrawal(amount: bigint, feeBP: bigint) {
  if (amount < 0n || feeBP < 0n || feeBP > 10000n) throw new RangeError("Invalid native withdrawal quote.");
  const fee = amount * feeBP / 10000n;
  return { debit: amount, fee, payout: amount - fee };
}

export function isBankContractAdmin(owner: string | undefined, account: string | undefined) {
  return !!owner && !!account && owner.toLowerCase() === account.toLowerCase();
}
