/** A fetched transaction receipt is only a success when the EVM accepted it. */
export function receiptOutcome(
  receiptLoaded: boolean,
  status: string | undefined,
): "pending" | "confirmed" | "reverted" {
  if (!receiptLoaded) return "pending";
  return status === "success" ? "confirmed" : "reverted";
}
