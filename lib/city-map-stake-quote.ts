/** MAFIA map stakes are wei amounts. Keep the quote and top-up in bigint throughout. */
export type StakeWeiInput = bigint | string | number;

const BASIS_POINTS = 10_000n;
const SAFETY_BUFFER_BPS = 200n;
const WEI_PER_8_DECIMAL_UNIT = 10n ** 10n;

function parseStakeWei(value: StakeWeiInput): bigint {
  let wei: bigint;
  if (typeof value === "bigint") {
    wei = value;
  } else if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new Error("Invalid staking amount");
    }
    wei = BigInt(value);
  } else if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    wei = BigInt(value.trim());
  } else {
    throw new Error("Invalid staking amount");
  }

  if (wei < 0n) throw new Error("Invalid staking amount");
  return wei;
}

/**
 * Additional wei to deposit for a live on-chain requirement.
 * Add a 2% price buffer, subtract exact current stake,
 * then round a positive top-up up to 8 decimal places of MAFIA.
 */
export function getMafiaTileTopUpWei(
  requirementWei: StakeWeiInput,
  currentStakeWei: StakeWeiInput,
): bigint {
  const requirement = parseStakeWei(requirementWei);
  const currentStake = parseStakeWei(currentStakeWei);
  const bufferedRequirement =
    (requirement * (BASIS_POINTS + SAFETY_BUFFER_BPS) + BASIS_POINTS - 1n) /
    BASIS_POINTS;

  if (currentStake >= bufferedRequirement) return 0n;

  const deficit = bufferedRequirement - currentStake;
  return (
    ((deficit + WEI_PER_8_DECIMAL_UNIT - 1n) / WEI_PER_8_DECIMAL_UNIT) *
    WEI_PER_8_DECIMAL_UNIT
  );
}
