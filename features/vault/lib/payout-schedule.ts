/** Published game payout boundary, shared by BNB and Pulse. */
export const FIRST_VAULT_PAYOUT_DATE_UTC = "2026-12-05T22:00:00Z";
export const VAULT_PAYOUT_CYCLE_DAYS = 30;
const CYCLE_MS = VAULT_PAYOUT_CYCLE_DAYS * 24 * 60 * 60 * 1000;

export function nextVaultPayoutDate(nowMs: number): Date {
  const firstMs = Date.parse(FIRST_VAULT_PAYOUT_DATE_UTC);
  if (nowMs < firstMs) return new Date(firstMs);
  return new Date(firstMs + (Math.floor((nowMs - firstMs) / CYCLE_MS) + 1) * CYCLE_MS);
}

export function payoutTimeRemaining(nowMs: number): [number, number, number, number] {
  let seconds = Math.max(0, Math.floor((nextVaultPayoutDate(nowMs).getTime() - nowMs) / 1000));
  const days = Math.floor(seconds / 86400);
  seconds %= 86400;
  const hours = Math.floor(seconds / 3600);
  seconds %= 3600;
  const minutes = Math.floor(seconds / 60);
  return [days, hours, minutes, seconds % 60];
}
