"use client";

import { useCallback, useMemo } from "react";
import { zeroAddress } from "viem";
import { useAccount, useReadContract } from "wagmi";
import { useAuth } from "@/components/auth-provider";
import { useChainAddresses } from "@/components/chain-provider";
import {
  BANK_REFETCH_MS,
  getPromotionRewardRankIds,
  parsePromotionRewards,
} from "@/features/families/lib/family-bank";
import { isBankContractAdmin } from "@/features/families/lib/family-bank-math";
import { FAMILY_GAME_CASH_BANK, INGAME_CURRENCY_ABI, ERC20_ABI } from "@/lib/contract";

function toOptionalBigInt(value: unknown): bigint | undefined {
  return value != null ? BigInt(value as bigint) : undefined;
}

/** Contract reads backing the family game-cash bank UI. */
export function useFamilyBank(familyId: number) {
  const addresses = useChainAddresses();
  const { address, isConnected } = useAccount();
  const { authData } = useAuth();

  const bankAddress = addresses.familyGameCashBank;
  const bankConfigured = bankAddress !== zeroAddress;
  const familyReadsEnabled = bankConfigured && familyId > 0;
  const familyArgs = [BigInt(familyId)] as const;

  const { data: balanceRaw, refetch: refetchBalance } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "familyBalance",
    args: familyArgs,
    query: { enabled: familyReadsEnabled, refetchInterval: BANK_REFETCH_MS },
  });

  const { data: nativeBalanceRaw, refetch: refetchNativeBalance } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "familyNativeBalance",
    args: familyArgs,
    query: { enabled: familyReadsEnabled, refetchInterval: BANK_REFETCH_MS },
  });

  const { data: mafiaBalanceRaw, refetch: refetchMafiaBalance } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "familyMafiaBalance",
    args: familyArgs,
    query: { enabled: familyReadsEnabled, refetchInterval: BANK_REFETCH_MS },
  });

  const { data: nativeWithdrawFeeRaw, refetch: refetchNativeWithdrawFee } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "nativeWithdrawFeeBP",
    query: { enabled: bankConfigured, refetchInterval: BANK_REFETCH_MS },
  });

  const { data: bankOwnerRaw } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "owner",
    query: { enabled: bankConfigured },
  });

  const { data: myMafiaBalanceRaw, refetch: refetchMyMafiaBalance } = useReadContract({
    address: addresses.mafia,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address && isConnected },
  });

  const { data: mafiaAllowanceRaw, refetch: refetchMafiaAllowance } = useReadContract({
    address: addresses.mafia,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address ? [address, bankAddress] : undefined,
    query: { enabled: !!address && bankConfigured && isConnected },
  });

  const { data: maxRankRaw } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "MAX_RANK",
    query: { enabled: bankConfigured },
  });

  const { data: promotionRewardsRaw, refetch: refetchPromotionRewards } = useReadContract({
    address: bankAddress,
    abi: FAMILY_GAME_CASH_BANK,
    functionName: "getPromotionRewards",
    args: familyArgs,
    query: { enabled: familyReadsEnabled, refetchInterval: BANK_REFETCH_MS },
  });

  const { data: allowanceRaw, refetch: refetchAllowance } = useReadContract({
    address: addresses.ingameCurrency,
    abi: INGAME_CURRENCY_ABI,
    functionName: "allowances",
    args: address && bankConfigured ? [address, bankAddress] : undefined,
    query: {
      enabled: !!address && bankConfigured && isConnected,
      refetchInterval: BANK_REFETCH_MS,
    },
  });

  const { data: cashBalanceRaw, refetch: refetchCashBalance } = useReadContract({
    address: addresses.ingameCurrency,
    abi: INGAME_CURRENCY_ABI,
    functionName: "balanceOfWithSignMsg",
    args:
      authData && address && bankConfigured
        ? [address, authData.message, authData.signature]
        : undefined,
    query: { enabled: !!authData && !!address && bankConfigured && isConnected },
  });

  /** Index 0 is a placeholder so the contract's rank-1 reward sits at index 1. */
  const promotionRewardsWei = useMemo(
    () => [BigInt(0), ...parsePromotionRewards(promotionRewardsRaw)],
    [promotionRewardsRaw],
  );

  const promotionRewardRankIds = useMemo(
    () => getPromotionRewardRankIds(maxRankRaw != null ? Number(maxRankRaw) : undefined),
    [maxRankRaw],
  );

  const refetchBalances = useCallback(async () => {
    await Promise.all([
      refetchBalance(),
      refetchNativeBalance(),
      refetchMafiaBalance(),
      refetchMyMafiaBalance(),
      refetchMafiaAllowance(),
      refetchNativeWithdrawFee(),
      refetchAllowance(),
      refetchCashBalance(),
    ]);
  }, [refetchBalance, refetchNativeBalance, refetchMafiaBalance, refetchMyMafiaBalance, refetchMafiaAllowance, refetchNativeWithdrawFee, refetchAllowance, refetchCashBalance]);

  const refetchRewards = useCallback(async () => {
    await Promise.all([refetchPromotionRewards(), refetchBalance()]);
  }, [refetchPromotionRewards, refetchBalance]);

  return {
    bankAddress,
    bankConfigured,
    balanceWei: toOptionalBigInt(balanceRaw),
    nativeBalanceWei: toOptionalBigInt(nativeBalanceRaw),
    mafiaBalanceWei: toOptionalBigInt(mafiaBalanceRaw),
    myMafiaBalanceWei: toOptionalBigInt(myMafiaBalanceRaw),
    mafiaAllowanceWei: toOptionalBigInt(mafiaAllowanceRaw),
    nativeWithdrawFeeBP: toOptionalBigInt(nativeWithdrawFeeRaw),
    isBankAdmin: isBankContractAdmin(typeof bankOwnerRaw === "string" ? bankOwnerRaw : undefined, address),
    allowance: toOptionalBigInt(allowanceRaw),
    myCashBalanceWei: toOptionalBigInt(cashBalanceRaw),
    promotionRewardsLoaded: promotionRewardsRaw !== undefined,
    promotionRewardsWei,
    promotionRewardRankIds,
    refetchBalances,
    refetchRewards,
  };
}

export type FamilyBankState = ReturnType<typeof useFamilyBank>;
