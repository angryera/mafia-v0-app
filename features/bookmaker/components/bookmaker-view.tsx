"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { zeroAddress } from "viem";
import { useAuth } from "@/components/auth-provider";
import { TRAVEL_DESTINATIONS } from "@/lib/constants/const/cities";
import { bookmakerAbi } from "@/lib/constants/abi/bookmaker";
import { ERC20_ABI, INGAME_CURRENCY_ABI } from "@/lib/constants/abi/tokens";
import { useBookmakerData } from "../hooks/use-bookmaker-data";
import { useBookmakerWrite } from "../hooks/use-bookmaker-write";
import { amountText, assertLiveBet, betQuote, BOOKMAKER_EVENT_STATUSES, BOOKMAKER_SLIP_STATUSES, currencyIndex, isBookmakerOwner, oddsText, parseAmount, parseOdds, readEventTickets, type Bookie, type BookmakerEvent, type Currency, type EventTicket, type Slip } from "../lib/bookmaker";

const panel = "rounded-xl border border-border bg-card p-5";
const input = "w-full rounded-md border border-border bg-background px-3 py-2 text-foreground";
const button = "rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50";
const secondary = "rounded-md border border-border px-3 py-2 hover:bg-muted disabled:opacity-50";
const cityName = (city: number) => TRAVEL_DESTINATIONS[city]?.label ?? `City #${city}`;
const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;
const dateText = (seconds: number) => new Date(seconds * 1000).toLocaleString();

function MyBets({ slips, city, loading, error, onRetry }: { slips: Slip[]; city?: number; loading: boolean; error: string | null; onRetry: () => void }) {
  const visible = city === undefined ? slips : slips.filter((slip) => slip.city === city);
  return <section className={panel}>
    <h2 className="mb-3 text-xl font-semibold">My bets</h2>
    {loading ? <p role="status">Loading your slips from chain…</p> : error ? <div><p role="alert">Could not load your slips: {error}</p><button className={secondary + " mt-2"} onClick={onRetry}>Retry</button></div> : !visible.length ? <p className="text-muted-foreground">No bookmaker slips for this view.</p> : <div className="space-y-3">{visible.map((slip) => <div key={slip.id.toString()} className="rounded-md border border-border p-3 text-sm">
      <div className="flex flex-wrap justify-between gap-2"><strong>Slip #{slip.id.toString()} · {cityName(slip.city)}</strong><span>{BOOKMAKER_SLIP_STATUSES[slip.status] ?? "Unknown status"}</span></div>
      <p className="text-muted-foreground">{dateText(slip.placedAt)} · {slip.legs.map((leg) => `Event #${leg.eventId} / outcome ${leg.option + 1} @ ${oddsText(leg.odds)}`).join(" + ")}</p>
      <p>Stake: {amountText(slip.stake)} {slip.currency === "cash" ? "cash" : "MAFIA"} · Potential: {amountText(slip.potentialPayout)} · Paid: {amountText(slip.paidOut)}</p>
      <p className="text-xs text-muted-foreground">{slip.status === 0 ? "Payout is determined when the event settles." : "Settlement is paid by the contract; no separate claim transaction is required."}</p>
    </div>)}</div>}
  </section>;
}

function OwnerTools({ bookie, data }: { bookie: Bookie; data: ReturnType<typeof useBookmakerData> }) {
  const { refresh } = data;
  const tx = useBookmakerWrite(refresh);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [closeTime, setCloseTime] = useState("");
  const [outcomes, setOutcomes] = useState("Yes | 2.00\nNo | 2.00");
  const [cashEnabled, setCashEnabled] = useState(bookie.cashEnabled);
  const [mafiaEnabled, setMafiaEnabled] = useState(bookie.mafiaEnabled);
  const [limits, setLimits] = useState(bookie.min.concat(bookie.max).map(amountText));
  const [brandName, setBrandName] = useState(bookie.name);
  const [logoUrl, setLogoUrl] = useState(bookie.logoUrl);
  const [backgroundUrl, setBackgroundUrl] = useState(bookie.backgroundUrl);
  const [bgColor, setBgColor] = useState(`#${bookie.colors[0].slice(2, 8)}`);
  const [elementColor, setElementColor] = useState(`#${bookie.colors[1].slice(2, 8)}`);
  const [detailColor, setDetailColor] = useState(`#${bookie.colors[2].slice(2, 8)}`);
  const [fundCurrency, setFundCurrency] = useState<Currency>("cash");
  const [fundAmount, setFundAmount] = useState("");
  const [winning, setWinning] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<Record<string, string>>({});
  const [tickets, setTickets] = useState<Record<string, EventTicket[] | string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { address } = useAccount();

  async function perform(label: string, functionName: string, args: readonly unknown[], check?: () => Promise<void>) {
    setFormError(null); setSuccess(null);
    const ok = await tx.run(functionName, args, async () => { await tx.requireOwner(bookie.city); await check?.(); });
    if (ok) setSuccess(`${label} confirmed on chain.`);
  }

  function createEvent() {
    try {
      const lines = outcomes.split("\n").map((line) => line.trim()).filter(Boolean);
      if (!title.trim() || new TextEncoder().encode(title).length > 128 || new TextEncoder().encode(description).length > 1024) throw new Error("Use a title up to 128 bytes and description up to 1024 bytes.");
      if (lines.length < 2 || lines.length > 10) throw new Error("Add two to ten outcomes.");
      const parsed = lines.map((line) => {
        const parts = line.split("|").map((part) => part.trim());
        if (parts.length !== 2 || !parts[0] || new TextEncoder().encode(parts[0]).length > 64) throw new Error("Each outcome needs a label up to 64 bytes and odds, separated by |.");
        return { label: parts[0], odds: parseOdds(parts[1]) };
      });
      if (new Set(parsed.map((value) => value.label.toLowerCase())).size !== parsed.length) throw new Error("Outcome labels must be unique.");
      const closes = Math.floor(new Date(closeTime).getTime() / 1000);
      if (!Number.isSafeInteger(closes) || closes * 1000 <= Date.now()) throw new Error("Choose a future closing time.");
      void perform("Event creation", "createEvent", [bookie.city, title.trim(), description.trim(), parsed.map((value) => value.label), parsed.map((value) => value.odds), closes]);
    } catch (error) { setFormError(error instanceof Error ? error.message : "Invalid event."); }
  }

  function updateSettings() {
    try {
      const values = limits.map(parseAmount);
      if (values[0] > values[2] || values[1] > values[3]) throw new Error("Maximum bet must be at least the minimum.");
      void perform("Settings update", "updateSettings", [bookie.city, cashEnabled, mafiaEnabled, values[0], values[2], values[1], values[3]]);
    } catch (error) { setFormError(error instanceof Error ? error.message : "Invalid settings."); }
  }

  function updateBranding() {
    try {
      const text = new TextEncoder();
      if (!brandName.trim() || text.encode(brandName.trim()).length > 32) throw new Error("Name must contain 1–32 bytes.");
      for (const url of [logoUrl, backgroundUrl]) if (url && (!url.startsWith("https://") || text.encode(url).length > 512)) throw new Error("Images need HTTPS URLs up to 512 bytes.");
      const color = (value: string) => { if (!/^#[\da-fA-F]{6}$/.test(value)) throw new Error("Use six digit hex colors."); return `${value}ff`.replace("#", "0x"); };
      void perform("Branding update", "setBranding", [bookie.city, brandName.trim(), logoUrl, backgroundUrl, color(bgColor), color(elementColor), color(detailColor)]);
    } catch (error) { setFormError(error instanceof Error ? error.message : "Invalid branding."); }
  }

  function transfer(direction: "deposit" | "withdraw") {
    try {
      const amount = parseAmount(fundAmount);
      const index = currencyIndex(fundCurrency);
      if (direction === "withdraw" && amount > bookie.liquidity[index] - bookie.openStake[index]) throw new Error("Amount exceeds free liquidity.");
      void perform(`${direction === "deposit" ? "Deposit" : "Withdrawal"}`, direction === "deposit" ? "depositLiquidity" : "withdrawLiquidity", [bookie.city, index, amount], async () => {
        if (direction === "deposit") {
          const balance = fundCurrency === "cash" ? data.cash : data.mafia;
          if (balance === null || balance < amount) throw new Error("Wallet balance is unavailable or insufficient.");
          await tx.ensureAllowance(fundCurrency, amount);
        }
      });
    } catch (error) { setFormError(error instanceof Error ? error.message : "Invalid amount."); }
  }

  async function previewEvent(event: BookmakerEvent) {
    if (!data.client) return;
    try {
      const raw = await data.client.readContract({ address: data.chainConfig.addresses.bookmaker, abi: bookmakerAbi, functionName: "previewEvent", args: [event.id] }) as { completePnl: [bigint, bigint][]; cancelPnl: [bigint, bigint] };
      const lines = raw.completePnl.map((pnl, index) => `${event.options[index]}: cash P/L ${amountText(pnl[0])}, MAFIA P/L ${amountText(pnl[1])}`);
      lines.push(`Cancel: cash P/L ${amountText(raw.cancelPnl[0])}, MAFIA P/L ${amountText(raw.cancelPnl[1])}`);
      setPreview((old) => ({ ...old, [String(event.id)]: lines.join(" · ") }));
    } catch (error) { setFormError(error instanceof Error ? error.message : "Preview unavailable."); }
  }

  async function loadTickets(event: BookmakerEvent) {
    if (!data.client) return;
    const id = String(event.id);
    setTickets((old) => ({ ...old, [id]: "Loading tickets from chain…" }));
    try {
      const result = await readEventTickets(data.client, data.chainConfig.addresses.bookmaker, event);
      setTickets((old) => ({ ...old, [id]: result }));
    } catch (error) {
      setTickets((old) => ({ ...old, [id]: error instanceof Error ? error.message : "Could not load tickets." }));
    }
  }

  return <section className={`${panel} space-y-6`}>
    <h2 className="text-xl font-semibold">Owner desk</h2>
    <p className="text-sm text-muted-foreground">Owner {address && shortAddress(address)} · Item #{bookie.itemId.toString()} · Contract checks owner permissions for every write.</p>
    <div className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Create event</h3>
      <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" aria-label="Event title" />
      <textarea className={input} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" aria-label="Event description" />
      <label className="block text-sm">Close time <input className={input} type="datetime-local" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} /></label>
      <label className="block text-sm">Outcomes (one per line: label | decimal odds)<textarea className={input} rows={4} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} /></label>
      <button className={button} disabled={tx.pending} onClick={createEvent}>Create event</button>
    </div>
    <div className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Resolve events</h3>
      {!bookie.events.length && <p className="text-sm text-muted-foreground">No open events.</p>}
      {bookie.events.map((event) => <div key={String(event.id)} className="rounded-md border border-border p-3 text-sm">
        <strong>#{String(event.id)} {event.title}</strong><p>Closes {dateText(event.closeTime)} · {String(event.slipCount)} slips · Stakes {amountText(event.stakes[0])} cash / {amountText(event.stakes[1])} MAFIA</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><button className={secondary} onClick={() => void previewEvent(event)} disabled={tx.pending}>Preview settlement</button><button className={secondary} onClick={() => void loadTickets(event)} disabled={tx.pending}>View tickets</button>
          <select className={input + " max-w-48"} value={winning[String(event.id)] ?? ""} onChange={(e) => setWinning((old) => ({ ...old, [String(event.id)]: Number(e.target.value) }))} aria-label={`Winner for event ${event.id}`}><option value="">Choose winner</option>{event.options.map((option, index) => <option key={index} value={index}>{option}</option>)}</select>
          <button className={secondary} disabled={tx.pending || winning[String(event.id)] === undefined} onClick={() => { if (event.closeTime * 1000 > Date.now()) setFormError("Betting has not closed for this event."); else void perform("Event completion", "completeEvent", [event.id, winning[String(event.id)]]); }}>Complete</button>
          <button className={secondary} disabled={tx.pending} onClick={() => void perform("Event cancellation", "cancelEvent", [event.id])}>Cancel</button>
          <button className={secondary} disabled={tx.pending} onClick={() => void perform("Event steal", "stealEvent", [event.id])}>Steal</button></div>
        {preview[String(event.id)] && <p className="mt-2 text-xs text-muted-foreground">{preview[String(event.id)]}</p>}
        {typeof tickets[String(event.id)] === "string" && <p role="status" className="mt-2 text-xs">{tickets[String(event.id)] as string}</p>}
        {Array.isArray(tickets[String(event.id)]) && <div className="mt-2 space-y-1">{(tickets[String(event.id)] as EventTicket[]).map(({ bettor, slip, option, odds }) => <p key={String(slip.id)} className="text-xs">#{String(slip.id)} · {shortAddress(bettor)} · {event.options[option]} @ {oddsText(odds)} · {amountText(slip.stake)} {slip.currency} · {BOOKMAKER_SLIP_STATUSES[slip.status]} · paid {amountText(slip.paidOut)}</p>)}</div>}
      </div>)}
    </div>
    <div className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Bet settings</h3>
      <label className="mr-4 inline-flex gap-2"><input type="checkbox" checked={cashEnabled} onChange={(e) => setCashEnabled(e.target.checked)} /> Cash enabled</label>
      <label className="inline-flex gap-2"><input type="checkbox" checked={mafiaEnabled} onChange={(e) => setMafiaEnabled(e.target.checked)} /> MAFIA enabled</label>
      <div className="grid gap-2 sm:grid-cols-2">{["Min cash", "Min MAFIA", "Max cash", "Max MAFIA"].map((label, index) => <label key={label} className="text-sm">{label}<input className={input} value={limits[index]} onChange={(e) => setLimits((old) => old.map((value, i) => i === index ? e.target.value : value))} /></label>)}</div>
      <button className={button} disabled={tx.pending} onClick={updateSettings}>Save settings</button>
    </div>
    <div className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Liquidity</h3>
      <p className="text-sm">Cash {amountText(bookie.liquidity[0])} ({amountText(bookie.openStake[0])} tied to open stakes) · MAFIA {amountText(bookie.liquidity[1])} ({amountText(bookie.openStake[1])} tied to open stakes)</p>
      <div className="flex flex-wrap gap-2"><select className={input + " max-w-44"} value={fundCurrency} onChange={(e) => setFundCurrency(e.target.value as Currency)}><option value="cash">Cash</option><option value="mafia">MAFIA</option></select><input className={input + " max-w-44"} value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} placeholder="Amount" aria-label="Liquidity amount" /><button className={secondary} disabled={tx.pending} onClick={() => transfer("deposit")}>Deposit</button><button className={secondary} disabled={tx.pending} onClick={() => transfer("withdraw")}>Withdraw</button></div>
    </div>
    <div className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Branding</h3>
      <input className={input} value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Bookmaker name" aria-label="Bookmaker name" />
      <input className={input} value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="HTTPS logo URL" aria-label="Logo URL" />
      <input className={input} value={backgroundUrl} onChange={(e) => setBackgroundUrl(e.target.value)} placeholder="HTTPS background URL" aria-label="Background URL" />
      <div className="flex flex-wrap gap-4">{([ ["Background", bgColor, setBgColor], ["Element", elementColor, setElementColor], ["Detail", detailColor, setDetailColor] ] as const).map(([label, value, setter]) => <label key={label} className="text-sm">{label} <input type="color" value={value} onChange={(e) => setter(e.target.value)} /></label>)}</div>
      <button className={button} disabled={tx.pending} onClick={updateBranding}>Save branding</button>
    </div>
    {(formError || tx.error) && <p role="alert" className="text-red-400">{formError ?? tx.error}</p>}
    {tx.pending && <p role="status">Confirming transaction on chain…</p>}
    {success && <p role="status" className="text-green-400">{success}</p>}
    {tx.hash && <a className="underline" href={`${data.chainConfig.explorer}/tx/${tx.hash}`} target="_blank" rel="noreferrer">View transaction</a>}
  </section>;
}

function CityView({ bookie, data }: { bookie: Bookie; data: ReturnType<typeof useBookmakerData> }) {
  const { slips, cash, mafia, refresh } = data;
  const { authData } = useAuth();
  const { chainId } = useAccount();
  const tx = useBookmakerWrite(refresh);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [currency, setCurrency] = useState<Currency>("cash");
  const [stake, setStake] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const selections = useMemo(() => bookie.events.flatMap((event) => selected[String(event.id)] === undefined ? [] : [{ eventId: event.id, option: selected[String(event.id)], odds: event.odds[selected[String(event.id)]] }]), [bookie.events, selected]);
  let quote: ReturnType<typeof betQuote> | null = null;
  try { if (stake) quote = betQuote(parseAmount(stake), selections.map((s) => s.odds), currency); } catch { /* Inputs are validated on submit. */ }
  const index = currencyIndex(currency);
  const balance = currency === "cash" ? cash : mafia;

  async function place() {
    setError(null); setSuccess(false);
    try {
      if (!data.client || !data.address || chainId !== data.chainConfig.wagmiChainId) throw new Error(`Connect a wallet on ${data.chainConfig.label}.`);
      if (currency === "cash" && !authData) throw new Error("Sign in to read your cash balance.");
      const amount = parseAmount(stake);
      const estimate = betQuote(amount, selections.map((selection) => selection.odds), currency);
      if (balance === null || balance < estimate.total) throw new Error("Wallet balance is unavailable or insufficient for stake and fee.");
      const ordered = [...selections].sort((a, b) => a.eventId < b.eventId ? -1 : 1);
      const ok = await tx.run("placeBet", [bookie.city, ordered.map((s) => s.eventId), ordered.map((s) => s.option), index, amount], async () => {
        await assertLiveBet(data.client!, data.chainConfig.addresses.bookmaker, bookie, ordered, amount, currency);
        await tx.ensureAllowance(currency, estimate.total);
        await assertLiveBet(data.client!, data.chainConfig.addresses.bookmaker, bookie, ordered, amount, currency);
        const freshBalance = currency === "cash"
          ? await data.client!.readContract({ address: data.chainConfig.addresses.ingameCurrency, abi: INGAME_CURRENCY_ABI, functionName: "balanceOfWithSignMsg", args: [data.address!, authData!.message, authData!.signature] }) as bigint
          : await data.client!.readContract({ address: data.chainConfig.addresses.mafia, abi: ERC20_ABI, functionName: "balanceOf", args: [data.address!] }) as bigint;
        if (freshBalance < estimate.total) throw new Error("Your wallet balance changed. Refresh before betting.");
      });
      if (ok) { setSelected({}); setStake(""); setSuccess(true); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not place bet."); }
  }

  return <div className="space-y-6">
    <Link href="/bookmaker" className="text-sm underline">← All bookmakers</Link>
    <section className={panel}><h1 className="text-2xl font-bold">{bookie.name}</h1><p className="text-muted-foreground">{cityName(bookie.city)} · Owner {shortAddress(bookie.owner)} · Item #{bookie.itemId.toString()}</p><p className="mt-2 text-sm">Open events: {bookie.events.length} · Liquidity: {amountText(bookie.liquidity[0])} cash / {amountText(bookie.liquidity[1])} MAFIA</p></section>
    <section className={panel}><h2 className="mb-3 text-xl font-semibold">Open events</h2>{!bookie.events.length && <p className="text-muted-foreground">No events accepting bets in this city.</p>}
      <div className="space-y-4">{bookie.events.map((event) => <div key={String(event.id)} className="rounded-md border border-border p-4"><div className="flex justify-between gap-3"><h3 className="font-semibold">{event.title}</h3><span className="text-sm">#{String(event.id)}</span></div><p className="text-sm text-muted-foreground">{event.description}</p><p className="my-2 text-xs text-muted-foreground">Closes {dateText(event.closeTime)} · {String(event.slipCount)} slips · {BOOKMAKER_EVENT_STATUSES[event.status] ?? "Unknown"}</p><div className="flex flex-wrap gap-2">{event.options.map((option, optionIndex) => <button key={optionIndex} className={selected[String(event.id)] === optionIndex ? button : secondary} disabled={event.closeTime * 1000 <= Date.now() || tx.pending} onClick={() => setSelected((old) => { const next = { ...old }; if (next[String(event.id)] === optionIndex) delete next[String(event.id)]; else next[String(event.id)] = optionIndex; return next; })}>{option} · {oddsText(event.odds[optionIndex])}×</button>)}</div></div>)}</div>
    </section>
    <section className={panel}><h2 className="mb-3 text-xl font-semibold">Bet slip</h2><p className="text-sm text-muted-foreground">Select up to five events from this city. Odds and eligibility are checked again before your transaction.</p>
      <p className="my-2">{selections.length} selected · Limits {amountText(bookie.min[index])}–{amountText(bookie.max[index])} {currency === "cash" ? "cash" : "MAFIA"}</p>
      <div className="flex flex-wrap gap-2"><select className={input + " max-w-40"} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}><option value="cash" disabled={!bookie.cashEnabled}>Cash</option><option value="mafia" disabled={!bookie.mafiaEnabled}>MAFIA</option></select><input className={input + " max-w-48"} value={stake} onChange={(e) => setStake(e.target.value)} placeholder="Stake" aria-label="Bet stake" /></div>
      <p className="mt-2 text-sm">Wallet balance: {data.walletLoading ? "Loading…" : balance === null ? "Unavailable" : amountText(balance)} {currency === "cash" ? "cash" : "MAFIA"}</p>
      {(currency === "cash" ? data.cashError : data.mafiaError) && <p role="alert" className="text-xs text-red-400">Could not read this wallet balance. Refresh to retry.</p>}
      {quote && <p className="text-sm">Potential payout {amountText(quote.payout)} · Vault fee {amountText(quote.fee)} · Total debit {amountText(quote.total)} {currency === "cash" ? "cash" : "MAFIA"}</p>}
      <button className={button + " mt-3"} disabled={tx.pending || !data.address || !quote || selections.length > 5 || !(currency === "cash" ? bookie.cashEnabled : bookie.mafiaEnabled)} onClick={() => void place()}>Place bet</button>
      {(error || tx.error) && <p role="alert" className="mt-2 text-red-400">{error ?? tx.error}</p>}{tx.pending && <p role="status">Confirming approval or bet on chain…</p>}{success && <p role="status" className="text-green-400">Bet confirmed. Balances and slips are refreshing.</p>}{tx.hash && <a className="underline" href={`${data.chainConfig.explorer}/tx/${tx.hash}`} target="_blank" rel="noreferrer">View transaction</a>}
    </section>
    {data.address && <MyBets slips={slips} city={bookie.city} loading={data.walletLoading} error={data.slipsError} onRetry={data.refresh} />}
    {isBookmakerOwner(bookie.owner, data.address) && <OwnerTools key={`${data.chainConfig.id}-${bookie.city}-${bookie.openEventCount}`} bookie={bookie} data={data} />}
  </div>;
}

export function BookmakerView({ cityId }: { cityId?: number }) {
  const data = useBookmakerData();
  if (data.loading) return <div className={panel} role="status">Loading Bookmaker from chain…</div>;
  if (data.error) return <div className={panel}><p role="alert">{data.error}</p><button className={secondary + " mt-3"} onClick={data.refresh}>Retry</button></div>;
  const owned = data.bookies.filter((bookie) => bookie.owner !== zeroAddress);
  if (cityId !== undefined) {
    const bookie = owned.find((item) => item.city === cityId);
    return bookie ? <CityView bookie={bookie} data={data} /> : <div className={panel}><p>This city has no active bookmaker.</p><Link href="/bookmaker" className="underline">View all bookmakers</Link></div>;
  }
  return <div className="space-y-6"><section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">Bookmakers</h1><button className={secondary} onClick={data.refresh}>Refresh</button></div><p className="text-muted-foreground">Browse city owners, open events, liquidity, and betting limits from the active chain.</p></section>
    {!owned.length ? <div className={panel}>No city currently has an active bookmaker owner.</div> : <div className="grid gap-4 md:grid-cols-2">{owned.map((bookie) => <Link href={`/bookmaker/${bookie.city}`} key={bookie.city} className={panel + " block hover:border-primary"}><h2 className="text-xl font-semibold">{bookie.name}</h2><p>{cityName(bookie.city)} · Owner {shortAddress(bookie.owner)}</p><p className="text-sm text-muted-foreground">{bookie.events.length} open events · Cash {bookie.cashEnabled ? "open" : "closed"} · MAFIA {bookie.mafiaEnabled ? "open" : "closed"}</p><p className="text-sm">Liquidity {amountText(bookie.liquidity[0])} cash / {amountText(bookie.liquidity[1])} MAFIA</p></Link>)}</div>}
    {data.address ? <MyBets slips={data.slips} loading={data.walletLoading} error={data.slipsError} onRetry={data.refresh} /> : <div className={panel}>Connect a wallet to view your active and past bets.</div>}
  </div>;
}
