# Add native and MAFIA vault cards

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Bring over the two-vault presentation and supported action from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Reference src/features/vault/components/LandingVault/index.tsx, src/features/vault/components/VaultCard/index.tsx, src/features/vault/model/vault.slice.ts, and src/helper/contractFunctions/MafiaRevenueRouter.ts.

Current IPFS status: app/(game)/page.tsx renders the crime grid and has no vault cards or vault page. Preserve that main flow and the uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo. This task should not create decorative cards with dead links or fabricated balances.

Inspect the deployed vault and revenue router contracts for BNB and PulseChain. Add a native vault card with an on-chain balance and a working payout-schedule destination, and a MAFIA vault card with an on-chain token balance and a Convert now action only where processTokenTax is deployed and callable. Show the router's available native amount when readable. Use the chain's native symbol, loading/unavailable states, transaction confirmation, post-transaction refresh, and explorer links. If a payout schedule cannot be reconstructed from contract reads/events, show that precise limitation rather than inventing dates.

Place the cards on a discoverable surface in this app without replacing its crime home. Centralize addresses and ABIs in lib/constants/. Follow ARCHITECTURE.md: no backend, persistent browser state, or hard-coded vault balances. Add focused tests for units, unsupported chains, conversion transaction state, and navigation. Run typecheck, lint, and relevant tests. Report any contract data that cannot be exposed by the IPFS-only architecture.
