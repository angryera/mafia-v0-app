"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePublicClient } from "wagmi";
import { formatEther, zeroAddress, type Abi } from "viem";
import { RefreshCw } from "lucide-react";
import { useChain } from "@/components/chain-provider";
import { City, CitySimple } from "@/lib/constants/const/cities";
import {
  BANK_TRANSFER_ABI, BULLET_FACTORY_ABI, CAR_CRUSHER_ABI,
  DETECTIVE_AGENCY_ABI, HOSPITAL_CONTRACT_ABI, ROULETTE_CONTRACT_ABI,
  SHOP_CONTRACT_ABI, SLOT_MACHINE_CONTRACT_ABI, SMUGGLE_MARKET_ABI,
} from "@/lib/constants/abi";
import { bookmakerAbi } from "@/lib/constants/abi/bookmaker";
import { countBettableEvents } from "@/features/business/lib/open-events";
import { slotHasOwner, type ParsedSlotInfo } from "@/lib/city-map-types";
import { useMafiaUtilsScript } from "@/hooks/use-mafia-utils-script";
import { useKillRecordNames } from "@/components/kill-record-parts";
import { formatWalletAddress } from "@/lib/format";
import { bsc, pulsechain } from "viem/chains";

type Metric = { value: string; detail: string; unavailable?: boolean };
type ComparisonState = { key: string; cells: Record<string, Metric> };
type OwnerState = { key: string; addresses: Record<string, string> };
type BusinessType = { id: number; name: string; category: "Casinos" | "Weapons" | "Services" };

const BUSINESS_TYPES: BusinessType[] = [
  { id: 8, name: "Roulette", category: "Casinos" },
  { id: 7, name: "Slot Machine", category: "Casinos" },
  { id: 4, name: "Detective Agency", category: "Services" },
  { id: 9, name: "Bullet Factory", category: "Weapons" },
  { id: 0, name: "Car Crusher", category: "Weapons" },
  { id: 1, name: "Shop", category: "Weapons" },
  { id: 2, name: "Bank", category: "Services" },
  { id: 3, name: "Hospital", category: "Services" },
  { id: 5, name: "Booze Warehouse", category: "Services" },
  { id: 6, name: "Narcotics Warehouse", category: "Services" },
  { id: 11, name: "Bookmaker", category: "Casinos" },
];
const CITIES = Object.entries(City).map(([id, name]) => ({ id: Number(id), name }));
const number = (value: unknown, digits = 0) => Number(value).toLocaleString("en-US", { maximumFractionDigits: digits });
const cash = (value: unknown, digits = 0) => `$${number(formatEther(BigInt(value as bigint)), digits)}`;
const field = (value: unknown, index: number, name: string): unknown => {
  const row = value as Record<string | number, unknown> | null;
  return row?.[name] ?? row?.[index];
};
const range = (value: unknown): Metric => {
  if (!Array.isArray(value)) throw new Error("No city prices returned");
  const prices = value.map((price) => Number(formatEther(BigInt(price)))).filter((price) => price > 0);
  if (prices.length === 0) return { value: "No city quote", detail: "No priced items", unavailable: true };
  return { value: `$${number(Math.min(...prices))} min`, detail: `$${number(Math.max(...prices))} max` };
};

export function BusinessComparison() {
  const { chainConfig } = useChain();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<ComparisonState | null>(null);
  const [mapOwners, setMapOwners] = useState<OwnerState | null>(null);
  const [bookmakerOwners, setBookmakerOwners] = useState<OwnerState | null>(null);
  const mapScript = useMafiaUtilsScript("MafiaMap");
  const mapApiScript = useMafiaUtilsScript("MafiaMapApi");
  const ownerNames = useKillRecordNames();
  const [category, setCategory] = useState("All types");
  const [typeId, setTypeId] = useState(-1);
  const [cityId, setCityId] = useState(-1);
  const key = `${chainConfig.id}:${revision}`;
  const cells = state?.key === key ? state.cells : null;
  const types = BUSINESS_TYPES.filter((type) => (category === "All types" || type.category === category) && (typeId === -1 || type.id === typeId));
  const cities = CITIES.filter((city) => cityId === -1 || city.id === cityId);

  useEffect(() => {
    if (mapScript !== "ready" && mapApiScript !== "ready") return;
    const mapApi = window.MafiaMapApi ?? window.MafiaMap;
    if (!mapApi) return;
    let canceled = false;
    const addresses: Record<string, string> = {};
    const loadOwners = async () => {
      for (let start = 0; start < CITIES.length; start += 3) {
        const rows = await Promise.allSettled(CITIES.slice(start, start + 3).map((city) => mapApi.getSlots({ chain: chainConfig.id, cityId: city.id })));
        if (canceled) return;
        rows.forEach((row, index) => {
          if (row.status !== "fulfilled") return;
          const cityId = CITIES[start + index].id;
          for (const slot of row.value as ParsedSlotInfo[]) {
            if (slot.slotType === 3 && slot.slotSubType >= 0 && slot.slotSubType <= 9 && slotHasOwner(slot)) {
              addresses[`${cityId}:${slot.slotSubType}`] = slot.owner;
            }
          }
        });
        setMapOwners({ key, addresses: { ...addresses } });
      }
    };
    void loadOwners();
    return () => { canceled = true; };
  }, [chainConfig.id, key, mapScript, mapApiScript]);

  useEffect(() => {
    if (!client) return;
    let canceled = false;
    const a = chainConfig.addresses;
    const output: Record<string, Metric> = {};
    const read = async (address: `0x${string}`, abi: Abi, functionName: string, args: readonly unknown[] = []) =>
      client.readContract({ address, abi, functionName, args });

    const readCity = (id: number, type: BusinessType, result: unknown): void => {
      const key = `${id}:${type.id}`;
      try {
        switch (type.id) {
          case 0:
            output[key] = { value: `${number(20 - Number(formatEther(BigInt(field(result, 3, "bulletFeePerCar") as bigint))))} : 1`, detail: `${cash(field(result, 4, "oneTimeCashFee"))} cash fee` };
            break;
          case 1:
            output[key] = range(field(result, 3, "prices"));
            break;
          case 2:
            output[key] = { value: `${number(result, 2)}%`, detail: "Owner fee" };
            break;
          case 3:
            if (BigInt(field(result, 0, "price") as bigint) === 0n && BigInt(field(result, 1, "amountLeft") as bigint) === 0n) {
              output[key] = { value: "No current offer", detail: "0 treatments in stock", unavailable: true };
            } else {
              output[key] = { value: cash(field(result, 0, "price")), detail: `${number(field(result, 1, "amountLeft"))} treatments in stock` };
            }
            break;
          case 4:
            output[key] = { value: cash(result), detail: "Per detective" };
            break;
          case 5:
          case 6:
            output[key] = range(field(result, type.id === 5 ? 0 : 1, type.id === 5 ? "boozePrices" : "narcsPrices"));
            break;
          case 9:
            if (BigInt(field(result, 0, "price") as bigint) === 0n && BigInt(field(result, 1, "amountLeft") as bigint) === 0n) {
              output[key] = { value: "No current offer", detail: "0 bullets in stock", unavailable: true };
            } else {
              output[key] = { value: cash(field(result, 0, "price"), 2), detail: `${number(field(result, 1, "amountLeft"))} bullets in stock` };
            }
            break;
        }
      } catch {
        output[key] = { value: "Unavailable", detail: "Try refreshing", unavailable: true };
      }
    };

    const load = async () => {
      const baseTypes = BUSINESS_TYPES.filter((type) => type.id !== 7 && type.id !== 8 && type.id !== 11);
      const cityRead = (id: number, type: BusinessType) => {
        const contract = (() => {
          switch (type.id) {
            case 0: return { address: a.carCrusher, abi: CAR_CRUSHER_ABI, functionName: "cityCrusherInfo" };
            case 1: return { address: a.shop, abi: SHOP_CONTRACT_ABI, functionName: "getShopItems" };
            case 2: return { address: a.ingameCurrency, abi: BANK_TRANSFER_ABI, functionName: "cityOwnerFee" };
            case 3: return { address: a.hospital, abi: HOSPITAL_CONTRACT_ABI, functionName: "getCityHospitalInfo" };
            case 4: return { address: a.detectiveAgency, abi: DETECTIVE_AGENCY_ABI, functionName: "getCityDetectiveCost" };
            case 5:
            case 6: return { address: a.smuggleMarket, abi: SMUGGLE_MARKET_ABI, functionName: "getCityMarketPrice" };
            default: return { address: a.bulletFactory, abi: BULLET_FACTORY_ABI, functionName: "getCityMarketInfo" };
          }
        })();
        return { id, type, contract: { ...contract, args: [id] } };
      };
      const queries = CITIES.flatMap((city) => baseTypes.map((type) => cityRead(city.id, type)));
      for (let start = 0; start < queries.length; start += 14) {
        if (canceled) return;
        const batch = queries.slice(start, start + 14);
        try {
          const results = await client.multicall({
            contracts: batch.map((query) => query.contract),
            allowFailure: true,
            multicallAddress: chainConfig.id === "bnb" ? bsc.contracts.multicall3.address : pulsechain.contracts.multicall3.address,
          });
          results.forEach((result, index) => {
            const query = batch[index];
            if (result.status === "success") readCity(query.id, query.type, result.result);
            else output[`${query.id}:${query.type.id}`] = { value: "Unavailable", detail: "Try refreshing", unavailable: true };
          });
        } catch {
          batch.forEach((query) => { output[`${query.id}:${query.type.id}`] = { value: "Unavailable", detail: "Try refreshing", unavailable: true }; });
        }
        if (!canceled) setState({ key, cells: { ...output } });
      }
      const [roulette, slot, bookmakers] = await Promise.allSettled([
        read(a.roulette, ROULETTE_CONTRACT_ABI, "getRoulettes"),
        read(a.slotMachine, SLOT_MACHINE_CONTRACT_ABI, "getSlotMachines"),
        read(a.bookmaker, bookmakerAbi, "getBookies"),
      ]);
      const nextBookmakerOwners: Record<string, string> = {};
      for (const city of CITIES) {
        for (const [typeId, response] of [[8, roulette], [7, slot]] as const) {
          const row = response.status === "fulfilled" && Array.isArray(response.value)
            ? response.value.find((item: unknown) => Number(field(item, 0, "id")) === city.id) ?? response.value[city.id]
            : null;
          output[`${city.id}:${typeId}`] = row
            ? { value: `${cash(field(row, 4, "minBet"))} min`, detail: `${cash(field(row, 3, "maxBet"))} max` }
            : { value: "Unavailable", detail: "Try refreshing", unavailable: true };
        }
        const bookie = bookmakers.status === "fulfilled" && Array.isArray(bookmakers.value)
          ? bookmakers.value.find((item: unknown) => Number(field(item, 0, "city")) === city.id)
          : null;
        const owner = bookie ? field(bookie, 3, "owner") : null;
        if (typeof owner === "string" && owner.toLowerCase() !== zeroAddress) nextBookmakerOwners[`${city.id}:11`] = owner;
        output[`${city.id}:11`] = bookie
          ? { value: "Loading...", detail: "Reading event closing times" }
          : { value: "Unavailable", detail: "Try refreshing", unavailable: true };
      }
      if (!canceled) {
        setBookmakerOwners({ key, addresses: nextBookmakerOwners });
        setState({ key, cells: { ...output } });
      }
      const readEventCount = async (cityId: number, totalHint: bigint): Promise<number> => {
        if (totalHint === 0n) return 0;
        let start = 0n;
        let total = totalHint;
        let count = 0;
        const nowSeconds = Math.floor(Date.now() / 1000);
        while (start < total) {
          const page = await read(a.bookmaker, bookmakerAbi, "getOpenEvents", [cityId, start, 20n]);
          total = BigInt(field(page, 0, "total") as bigint);
          const events = field(page, 1, "list");
          if (!Array.isArray(events) || events.length === 0) throw new Error("Incomplete bookmaker events");
          count += countBettableEvents(events.map((event) => ({
            status: Number(field(event, 2, "status")),
            closeTime: Number(field(event, 4, "closeTime")),
          })), nowSeconds);
          start += BigInt(events.length);
        }
        return count;
      };
      for (let start = 0; start < CITIES.length; start += 3) {
        if (canceled) return;
        const batch = CITIES.slice(start, start + 3);
        const counts = await Promise.allSettled(batch.map(async (city) => {
          const bookie = bookmakers.status === "fulfilled" && Array.isArray(bookmakers.value)
            ? bookmakers.value.find((item: unknown) => Number(field(item, 0, "city")) === city.id)
            : null;
          if (!bookie) throw new Error("Bookmaker unavailable");
          return readEventCount(city.id, BigInt(field(bookie, 5, "openEventCount") as bigint));
        }));
        counts.forEach((count, index) => {
          output[`${batch[index].id}:11`] = count.status === "fulfilled"
            ? { value: number(count.value), detail: count.value === 1 ? "Open event" : "Open events" }
            : { value: "Unavailable", detail: "Try refreshing", unavailable: true };
        });
        if (!canceled) setState({ key, cells: { ...output } });
      }
    };
    void load();
    return () => { canceled = true; };
  }, [client, chainConfig.addresses, chainConfig.id, key]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">The businesses / city ledger</p><h1 className="mt-2 text-2xl font-bold">Business comparison</h1><p className="mt-2 text-sm text-muted-foreground">Compare live prices and operating settings across {CITIES.length} cities and {BUSINESS_TYPES.length} business types.</p></div>
        <button type="button" onClick={() => setRevision((value) => value + 1)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-primary"><RefreshCw className="h-4 w-4" />Refresh</button>
      </header>
      <div className="flex flex-wrap gap-3 rounded-xl border border-border bg-card p-4">
        <label className="text-xs text-muted-foreground">Category<select value={category} onChange={(event) => { setCategory(event.target.value); setTypeId(-1); }} className="mt-1 block min-w-40 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"><option>All types</option><option>Casinos</option><option>Weapons</option><option>Services</option></select></label>
        <label className="text-xs text-muted-foreground">Business<select value={typeId} onChange={(event) => setTypeId(Number(event.target.value))} className="mt-1 block min-w-40 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"><option value={-1}>All businesses</option>{BUSINESS_TYPES.filter((type) => category === "All types" || type.category === category).map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">City<select value={cityId} onChange={(event) => setCityId(Number(event.target.value))} className="mt-1 block min-w-40 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"><option value={-1}>All cities</option>{CITIES.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</select></label>
        <button type="button" onClick={() => { setCategory("All types"); setTypeId(-1); setCityId(-1); }} className="self-end px-3 py-2 text-sm text-primary">Reset filters</button>
      </div>
      <section className="overflow-hidden rounded-xl border border-border bg-card" aria-labelledby="business-matrix-title">
        <div className="flex flex-wrap justify-between gap-2 border-b border-border p-4">
          <h2 id="business-matrix-title" className="font-bold">City by business</h2>
          <span className="text-xs text-muted-foreground">{cities.length} cities · {types.length} types · Scroll sideways to compare</span>
        </div>
        <div className="overflow-x-auto" role="region" aria-label="Business comparison table" tabIndex={0}>
          <table className="min-w-full border-collapse text-left text-sm">
            <thead><tr className="bg-muted/30">
              <th className="sticky left-0 z-10 min-w-36 bg-card px-4 py-3">City</th>
              {types.map((type) => <th key={type.id} className="min-w-44 px-4 py-3"><span className="block font-semibold">{type.name}</span><span className="text-xs font-normal text-muted-foreground">{type.category}</span></th>)}
            </tr></thead>
            <tbody>{cities.map((city) => <tr key={city.id} className="border-t border-border/60">
              <th className="sticky left-0 z-10 bg-card px-4 py-3"><span className="block text-xs text-primary">{CitySimple[city.id]}</span>{city.name}</th>
              {types.map((type) => {
                const cellKey = `${city.id}:${type.id}`;
                const metric = cells?.[cellKey];
                const owner = type.id === 11
                  ? (bookmakerOwners?.key === key ? bookmakerOwners.addresses[cellKey] : undefined)
                  : (mapOwners?.key === key ? mapOwners.addresses[cellKey] : undefined);
                return <td key={type.id} className="px-4 py-3 align-top">
                  <span className={`block font-semibold ${metric?.unavailable ? "text-muted-foreground" : "text-foreground"}`}>
                    {type.id === 11 && metric ? <Link href={`/bookmaker/${city.id}`} className="text-primary hover:underline">{metric.value}</Link> : metric?.value ?? "Loading..."}
                  </span>
                  <span className="block text-xs text-muted-foreground">{metric?.detail ?? "Reading on-chain settings"}</span>
                  {owner && <span className="mt-1 block text-xs text-muted-foreground">Owner: <Link href={`/players?q=${encodeURIComponent(owner)}`} title={owner} className="text-primary hover:underline">{ownerNames.label(owner) || formatWalletAddress(owner)}</Link></span>}
                </td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-muted-foreground">Bet limits and prices are in game cash. The crusher ratio shows bullets received per car. Unavailable means a contract read failed.</p>
      <section className="grid gap-3 sm:grid-cols-2"><Link href="/biz-jackpot" className="rounded-xl border border-border bg-card p-4 hover:border-primary"><h2 className="font-semibold">Jackpot hall</h2><p className="mt-1 text-xs text-muted-foreground">Game-wide hall outside the city ledger</p></Link><Link href="/biz-lottery-hall" className="rounded-xl border border-border bg-card p-4 hover:border-primary"><h2 className="font-semibold">Lottery hall</h2><p className="mt-1 text-xs text-muted-foreground">Game-wide hall outside the city ledger</p></Link></section>
    </div>
  );
}
