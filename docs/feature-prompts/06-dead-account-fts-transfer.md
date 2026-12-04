# Allow founder-share transfer while dead

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Match the dead-account founder-share recovery flow from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Reference src/constants/deadAccount.ts, src/features/founders-table-shares/pages/FounderShareTransferPage/, and src/features/rebirth/components/DeadAccount/DeadAccountScreen/index.tsx.

Current IPFS status: features/fts/ already implements ordinary share transfer, but lib/deadAccount.ts does not permit /fts for a dead account, so the transfer UI is inaccessible in that state. Preserve the existing uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Create a focused transfer route or mode reachable from components/dead-account-screen.tsx. Allow only that recovery surface through the dead-account gate; avoid exposing the full FTS market or unrelated actions. Reuse the existing FTS transfer contract logic, validate recipient and amount, block self-transfer, show liquid balance, confirm the transaction, and refresh balance on receipt. Keep the minimal dead-account layout and normal living-account FTS behavior coherent.

Follow ARCHITECTURE.md. Add focused tests for dead-route access, blocked neighboring routes, invalid recipient/amount, and successful transfer behavior. Run typecheck, lint, and relevant tests.
