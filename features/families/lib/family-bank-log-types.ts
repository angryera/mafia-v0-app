/** Mirrors the deployed MafiaFamilyCashBank.LogType enum. */
export const BANK_LOG_TYPES = {
  Deposit: 0, Withdraw: 1, Promotion: 2, Tax: 3, NativeTax: 4,
  NativeWithdraw: 5, NativeSwap: 6, Seed: 7, AdminNativeDeposit: 8,
  NativeWithdrawMafia: 9, MafiaTax: 10, MafiaWithdraw: 11, AdminMafiaDeposit: 12,
} as const;

const LABELS: Readonly<Record<number, string>> = {
  0: "Deposit", 1: "Withdraw", 2: "Promotion", 3: "Tax", 4: "Native Tax",
  5: "Native Withdraw", 6: "Native Swap", 7: "Seed", 8: "Admin native deposit",
  9: "Native → MAFIA withdraw", 10: "MAFIA tax", 11: "MAFIA withdraw", 12: "Admin MAFIA deposit",
};
const NATIVE = new Set<number>([4, 5, 6, 8, 9]);
const MAFIA = new Set<number>([10, 11, 12]);

export const bankLogTypeLabel = (logType: number) => LABELS[logType] ?? `Type ${logType}`;
export const bankLogIsNative = (logType: number) => NATIVE.has(logType);
export const bankLogIsMafia = (logType: number) => MAFIA.has(logType);
