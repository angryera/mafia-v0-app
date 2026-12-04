import { BNB_ADMIN_LIST, PULSE_ADMIN_LIST } from "../../../lib/constants/const/admins.ts";
import type { ChainId } from "../../../lib/constants/address";

export function isAdminProfileName(name: string | null | undefined, chain: ChainId, profileLoaded: boolean): boolean {
  if (!profileLoaded || typeof name !== "string") return false;
  const normalized = name.trim().normalize("NFKC").toLocaleLowerCase("en-US");
  if (!normalized) return false;
  const names = chain === "bnb" ? BNB_ADMIN_LIST : PULSE_ADMIN_LIST;
  return names.some((candidate) => candidate.trim().normalize("NFKC").toLocaleLowerCase("en-US") === normalized);
}
