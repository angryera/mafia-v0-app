# Add perk box bundle splitting

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Add the bundle-splitting flow from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Use src/features/perks/pages/PerksPage/hooks/usePerkBoxInventory.ts, src/features/perks/pages/PerksPage/index.tsx, src/helper/contractFunctions/MafiaPerkBoxMinter.ts, and its tests as references.

Current IPFS status: components/open-perkbox-action.tsx loads and opens individual boxes but has no bundle split flow. The relevant contract address is currently named buyPerkbox in lib/constants/address.ts; verify its deployed ABI before reusing it. Preserve the uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Read the wallet's perk box items from chain and distinguish single boxes from bundles using their on-chain category/type and the minter's box amount lookup. Show bundle counts and a Split action. Before writing, recheck ownership, category, type, and splittability; simulate the call if supported. After a confirmed split, refetch inventory and enable the new singles for opening. If a transaction is uncertain or indexing lags, verify the resulting on-chain inventory before offering retry so users do not duplicate a split.

Keep the existing request/finish opener intact. Use no backend or browser storage as game state. Add focused tests for bundle classification, stale ownership, unsupported bundles, uncertain confirmation, and inventory refresh. Run typecheck, lint, and relevant tests.
