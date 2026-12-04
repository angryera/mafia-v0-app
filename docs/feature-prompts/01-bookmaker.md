# Implement Bookmaker in the IPFS app

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Implement the Bookmaker feature that exists in the BNB live frontend, adapted to this Next.js IPFS app. Use D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708 as the product and contract reference, especially src/features/bookmaker/, src/helper/contractFunctions/MafiaBookmaker.ts, src/abis/Bookmaker.ts, and src/app/router/AppRouter.tsx.

Current IPFS status: there is no Bookmaker route, ABI, or action. lib/constants/const/items.ts has an uncommitted edit adding a Bookmaker item label. Preserve that edit and the existing tsconfig.tsbuildinfo change; do not reset either file.

Implement:

1. Verify the deployed Bookmaker addresses and callable ABI on BNB and PulseChain before wiring them. Centralize addresses and ABI in lib/constants/, with a graceful unavailable state for a chain lacking the contract.
2. Add contract-backed bookmaker directory and city pages: open events, odds, stakes, active and past bets, prize/claim status, and a betting slip with transaction confirmation and refreshed balances.
3. Add owner tools supported by the deployed contract: event creation and resolution, settings, branding, liquidity/balance management, and relevant bet details. Enforce owner permissions in the UI while relying on contract authorization for writes.
4. Integrate Bookmaker in navigation, city/business entry points, inventory and profile presentation, and business comparison where applicable.
5. Handle disconnected wallets, stale quotes, pending transactions, contract read failures, and no-event states without displaying invented data.

Follow ARCHITECTURE.md: all game state comes from chain RPCs, contract reads, receipts, and events. Do not copy any backend API dependency from the BNB frontend. Keep route files thin and put decoding and contract logic in feature modules. Add meaningful tests for odds, units, permissions, and transaction state, then run typecheck, lint, and relevant tests. Finish with a concise summary of implemented flows and any chain-specific limitation.
