"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { zeroAddress, type Address } from "viem";
import { useChain } from "@/components/chain-provider";
import { useAuth } from "@/components/auth-provider";
import { ERC20_ABI, INGAME_CURRENCY_ABI } from "@/lib/constants/abi/tokens";
import { readBookies, readSlips, type Bookie } from "../lib/bookmaker";
import { settleBookmakerWalletReads } from "../lib/bookmaker-wallet";

type BoardState = { key: string; error: string | null; bookies: Bookie[] };
type WalletState = Awaited<ReturnType<typeof settleBookmakerWalletReads>> & { key: string };

const readError = (cause: unknown) => cause instanceof Error ? cause.message : "Contract read failed.";

/** Public bookmaker data stays available even when a wallet-specific read fails. */
export function useBookmakerData() {
  const { chainConfig } = useChain();
  const { address } = useAccount();
  const { authData } = useAuth();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const [revision, setRevision] = useState(0);
  const [boardState, setBoardState] = useState<BoardState | null>(null);
  const [walletState, setWalletState] = useState<WalletState | null>(null);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const boardKey = `${chainConfig.id}:${revision}`;
  const walletKey = `${boardKey}:${address ?? "guest"}:${authData?.signature ?? "unsigned"}`;
  const unavailable = !client || chainConfig.addresses.bookmaker === zeroAddress;

  useEffect(() => {
    if (!client || chainConfig.addresses.bookmaker === zeroAddress) return;
    let canceled = false;
    readBookies(client, chainConfig.addresses.bookmaker)
      .then((bookies) => { if (!canceled) setBoardState({ key: boardKey, bookies, error: null }); })
      .catch((cause) => { if (!canceled) setBoardState({ key: boardKey, bookies: [], error: readError(cause) }); });
    return () => { canceled = true; };
  }, [client, chainConfig.addresses.bookmaker, boardKey]);

  useEffect(() => {
    if (!client || !address || unavailable) return;
    let canceled = false;
    void settleBookmakerWalletReads(
      readSlips(client, chainConfig.addresses.bookmaker, address),
      client.readContract({ address: chainConfig.addresses.mafia, abi: ERC20_ABI, functionName: "balanceOf", args: [address] }) as Promise<bigint>,
      authData
        ? client.readContract({ address: chainConfig.addresses.ingameCurrency, abi: INGAME_CURRENCY_ABI, functionName: "balanceOfWithSignMsg", args: [address, authData.message, authData.signature] }) as Promise<bigint>
        : Promise.resolve(null),
    ).then((snapshot) => { if (!canceled) setWalletState({ key: walletKey, ...snapshot }); });
    return () => { canceled = true; };
  }, [client, address, unavailable, chainConfig.addresses.bookmaker, chainConfig.addresses.mafia, chainConfig.addresses.ingameCurrency, authData, walletKey]);

  const board = boardState?.key === boardKey && !unavailable ? boardState : null;
  const wallet = walletState?.key === walletKey && !unavailable ? walletState : null;
  return {
    bookies: board?.bookies ?? [],
    error: unavailable ? "Bookmaker is unavailable on this chain." : board?.error ?? null,
    loading: !unavailable && !board,
    slips: wallet?.slips ?? [],
    slipsError: wallet?.slipsError ?? null,
    walletLoading: !!address && !unavailable && !wallet,
    cash: wallet?.cash ?? null,
    cashError: wallet?.cashError ?? null,
    mafia: wallet?.mafia ?? null,
    mafiaError: wallet?.mafiaError ?? null,
    client, chainConfig, address: address as Address | undefined, refresh,
  };
}
