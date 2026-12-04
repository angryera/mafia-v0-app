import type { Slip } from "./bookmaker.ts";

const readError = (cause: unknown) => cause instanceof Error ? cause.message : "Contract read failed.";

/** A failed private read must not discard successful wallet reads. */
export async function settleBookmakerWalletReads(
  slipsRead: Promise<Slip[]>,
  mafiaRead: Promise<bigint>,
  cashRead: Promise<bigint | null>,
) {
  const [slips, mafia, cash] = await Promise.allSettled([slipsRead, mafiaRead, cashRead]);
  return {
    slips: slips.status === "fulfilled" ? slips.value : [],
    slipsError: slips.status === "rejected" ? readError(slips.reason) : null,
    mafia: mafia.status === "fulfilled" ? mafia.value : null,
    mafiaError: mafia.status === "rejected" ? readError(mafia.reason) : null,
    cash: cash.status === "fulfilled" ? cash.value : null,
    cashError: cash.status === "rejected" ? readError(cash.reason) : null,
  };
}
