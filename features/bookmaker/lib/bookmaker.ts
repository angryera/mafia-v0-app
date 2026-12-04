import { zeroAddress, type Address, type PublicClient } from "viem";
import { bookmakerAbi } from "../../../lib/constants/abi/bookmaker.ts";
import { currencyIndex, type Currency } from "./bookmaker-rules.ts";
export { currencyIndex, amountText, parseAmount, oddsText, parseOdds, betQuote, isBookmakerOwner } from "./bookmaker-rules.ts";
export type { Currency } from "./bookmaker-rules.ts";

export type BookmakerEvent = {
  id: bigint;
  city: number;
  status: number;
  winningOption: number;
  closeTime: number;
  createdAt: number;
  title: string;
  description: string;
  options: string[];
  odds: number[];
  slipCount: bigint;
  stakes: [bigint, bigint];
};
export type Bookie = {
  city: number;
  owner: Address;
  itemId: bigint;
  name: string;
  logoUrl: string;
  backgroundUrl: string;
  colors: [string, string, string];
  openEventCount: bigint;
  cashEnabled: boolean;
  mafiaEnabled: boolean;
  min: [bigint, bigint];
  max: [bigint, bigint];
  liquidity: [bigint, bigint];
  openStake: [bigint, bigint];
  events: BookmakerEvent[];
};
export type Slip = {
  id: bigint;
  city: number;
  currency: Currency;
  status: number;
  stake: bigint;
  potentialPayout: bigint;
  paidOut: bigint;
  placedAt: number;
  legs: { eventId: bigint; option: number; odds: number }[];
};

function decodeSlip(id: bigint, row: any): Slip {
  return {
    id, city: Number(row.city), currency: row.currency === 1 ? "mafia" : "cash", status: Number(row.status),
    stake: row.stake, potentialPayout: row.potentialPayout, paidOut: row.paidOut, placedAt: Number(row.placedAt),
    legs: row.legs.map((leg: any) => ({ eventId: leg.eventId, option: Number(leg.option), odds: Number(leg.odds) })),
  };
}

export const BOOKMAKER_EVENT_STATUSES = ["Open", "Completed", "Canceled", "Stolen"] as const;
export const BOOKMAKER_SLIP_STATUSES = ["Active", "Won", "Lost", "Refunded", "Stolen", "Voided"] as const;

export function decodeEvent(row: any): BookmakerEvent {
  if (row.options.length !== row.odds.length || row.options.length !== row.cashStakes.length || row.options.length !== row.mafiaStakes.length) throw new Error("Invalid bookmaker event data.");
  return {
    id: row.eventId, city: Number(row.city), status: Number(row.status), winningOption: Number(row.winningOption),
    closeTime: Number(row.closeTime), createdAt: Number(row.createdAt), title: row.title, description: row.description,
    options: [...row.options], odds: row.odds.map(Number), slipCount: row.slipCount,
    stakes: [row.cashStakes.reduce((a: bigint, b: bigint) => a + b, 0n), row.mafiaStakes.reduce((a: bigint, b: bigint) => a + b, 0n)],
  };
}

export async function readBookies(client: PublicClient, contract: Address): Promise<Bookie[]> {
  const rows = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "getBookies" }) as any[];
  if (rows.length !== 11) throw new Error("Incomplete bookmaker directory.");
  return Promise.all(rows.map(async (row) => {
    const owner = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "bookieOwner", args: [row.city] }) as Address;
    const settings = row.settings;
    const events: BookmakerEvent[] = [];
    if (owner !== zeroAddress) {
      for (let start = 0n; start < row.openEventCount; start += 20n) {
        const [total, list] = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "getOpenEvents", args: [row.city, start, 20n] }) as [bigint, any[]];
        if (list.length === 0 && start < total) throw new Error("Incomplete bookmaker events.");
        events.push(...list.map(decodeEvent));
      }
    }
    return {
      city: row.city, owner, itemId: row.itemId,
      name: row.branding.name || `City ${row.city} Bookmaker`,
      logoUrl: row.branding.logoUrl, backgroundUrl: row.branding.backgroundUrl,
      colors: [row.branding.bgColor, row.branding.elementColor, row.branding.detailColor],
      openEventCount: row.openEventCount,
      cashEnabled: settings.cashEnabled, mafiaEnabled: settings.mafiaEnabled,
      min: [settings.minCashBet, settings.minMafiaBet], max: [settings.maxCashBet, settings.maxMafiaBet],
      liquidity: [settings.liquidity[0], settings.liquidity[1]], openStake: [settings.openStake[0], settings.openStake[1]], events,
    };
  }));
}

export async function readSlips(client: PublicClient, contract: Address, account: Address): Promise<Slip[]> {
  const slips: Slip[] = [];
  for (let start = 0n; ; start += 20n) {
    const [total, ids, list] = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "getUserSlips", args: [account, start, 20n] }) as [bigint, bigint[], any[]];
    if (ids.length !== list.length) throw new Error("Incomplete bookmaker slip page.");
    slips.push(...ids.flatMap((id, index) => list[index].bettor.toLowerCase() === account.toLowerCase() ? [decodeSlip(id, list[index])] : []));
    if (start + BigInt(ids.length) >= total) return slips.sort((a, b) => b.placedAt - a.placedAt);
    if (!ids.length) throw new Error("Incomplete bookmaker slip history.");
  }
}

export async function assertLiveBet(client: PublicClient, contract: Address, bookie: Bookie, selections: { eventId: bigint; option: number; odds: number }[], amount: bigint, currency: Currency) {
  const index = currencyIndex(currency);
  const fresh = (await readBookies(client, contract))[bookie.city];
  if (!fresh || fresh.owner === zeroAddress || !(index === 0 ? fresh.cashEnabled : fresh.mafiaEnabled) || amount < fresh.min[index] || amount > fresh.max[index]) throw new Error("Bookmaker ownership, currency, or stake limits changed. Refresh the page.");
  const ids = selections.map((selection) => selection.eventId);
  if (ids.length < 1 || ids.length > 5 || new Set(ids.map(String)).size !== ids.length) throw new Error("Choose one to five distinct events.");
  const rows = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "getBetEvents", args: [ids] }) as any[];
  const maxSlips = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "maxSlipsPerEvent" }) as bigint;
  if (rows.length !== selections.length || rows.some((row, i) => Number(row.city) !== bookie.city || Number(row.status) !== 0 || Number(row.closeTime) * 1000 <= Date.now() || row.slipCount >= maxSlips || row.odds[selections[i].option] !== selections[i].odds)) throw new Error("An event or its odds changed. Refresh before betting.");
}

export type EventTicket = { bettor: Address; slip: Slip; option: number; odds: number };

/** The event view includes current bettors, including slips inherited after a kill. */
export async function readEventTickets(client: PublicClient, contract: Address, event: BookmakerEvent): Promise<EventTicket[]> {
  const tickets: EventTicket[] = [];
  for (let start = 0n; ; start += 20n) {
    const [total, ids, list] = await client.readContract({ address: contract, abi: bookmakerAbi, functionName: "getEventSlips", args: [event.id, start, 20n] }) as [bigint, bigint[], any[]];
    if (ids.length !== list.length) throw new Error("Incomplete bookmaker ticket page.");
    for (let index = 0; index < ids.length; index++) {
      const row = list[index];
      const slip = decodeSlip(ids[index], row);
      const leg = slip.legs.find((candidate) => candidate.eventId === event.id);
      if (!leg || !row.bettor || slip.city !== event.city) throw new Error("Invalid bookmaker event ticket.");
      tickets.push({ bettor: row.bettor, slip, option: leg.option, odds: leg.odds });
    }
    if (start + BigInt(ids.length) >= total) break;
    if (!ids.length) throw new Error("Incomplete bookmaker ticket history.");
  }
  return tickets.sort((a, b) => b.slip.placedAt - a.slip.placedAt);
}
