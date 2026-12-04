# Show live MAFIA buy and sell taxes

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Add the live MAFIA tax-rate display from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Reference src/features/landing/components/LandingTokenInfo/index.tsx and src/helper/contractFunctions/Mafia.ts.

Current IPFS status: there is no live MAFIA buy/sell tax display. This app's home page is the crime grid at app/(game)/page.tsx, so choose a discoverable token-information surface that fits its existing layout; do not replace the crime page. Preserve the uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Read buyTax and sellTax directly from the deployed MAFIA token contract for the active BNB or PulseChain network. Verify the ABI and scale of the returned values rather than assuming a percentage. Display both rates with loading, unavailable, and refresh behavior. Prevent a previous chain's response from appearing after the user switches chains. Keep the read-only panel separate from token purchase or trading actions.

Centralize the ABI/address use under lib/constants/ and follow ARCHITECTURE.md: no backend API or hard-coded tax percentages. Add a focused test for unit conversion and stale-chain behavior. Run typecheck, lint, and relevant tests. Report where the display was placed.
