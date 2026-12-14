import { NextResponse } from "next/server";
import { parseActivatedWorth } from "@/features/vault/lib/activated-worth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const chainId = new URL(request.url).searchParams.get("chainId");
  if (chainId !== "56" && chainId !== "369") {
    return NextResponse.json({ error: "Unsupported chain" }, { status: 400 });
  }

  try {
    const response = await fetch(`https://earn.playmafia.io/api/families/points?chainId=${chainId}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Upstream status ${response.status}`);
    const items = parseActivatedWorth(await response.json());
    return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Activated worth is unavailable" }, { status: 502 });
  }
}
