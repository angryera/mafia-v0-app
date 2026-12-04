export function formatMafiaTax(raw: bigint): string {
  if (raw < 0n) throw new Error("Invalid tax rate");
  const whole = raw / 10n;
  const tenths = raw % 10n;
  return tenths === 0n ? `${whole}%` : `${whole}.${tenths}%`;
}

export function taxSnapshotKey(chain: string, tokenAddress: string, revision = 0): string {
  return `${chain}:${tokenAddress.toLowerCase()}:${revision}`;
}

export function isTaxSnapshotCurrent(snapshotKey: string, chain: string, tokenAddress: string, revision = 0): boolean {
  return snapshotKey === taxSnapshotKey(chain, tokenAddress, revision);
}
