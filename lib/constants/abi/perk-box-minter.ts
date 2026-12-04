import { parseAbi } from "viem";

export const PERK_BOX_MINTER_ABI = parseAbi([
  "function getBoxAmount(uint256 typeId) view returns (uint256)",
  "function splitPerkBoxes(uint256[] itemIds)",
]);

export const PERK_BOX_INVENTORY_ABI = parseAbi([
  "function items(uint256 itemId) view returns (uint256 categoryId,uint256 typeId,address owner)",
]);
