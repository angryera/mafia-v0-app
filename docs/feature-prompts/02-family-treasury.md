# Bring the family treasury up to the BNB live version

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Port the newer family treasury behavior from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Study src/features/family/components/FamilyBankPopup/, src/helper/contractFunctions/MafiaFamilyCashBank.ts, src/helper/contractFunctions/MafiaRevenueRouter.ts, src/constants/familyCashBankLog.ts, and the BNB/PLS config files.

Current IPFS status: features/families/ already supports cash deposit/withdrawal, native withdrawal, native-to-cash swap, rewards, and logs. Extend these flows; do not replace them. Preserve the existing uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Implement:

1. Update the family bank ABI and centralized addresses only after checking the deployed BNB and PulseChain contracts. Add MAFIA treasury balance, admin native deposit, admin MAFIA deposit with allowance, direct MAFIA withdrawal, and native withdrawal paid in MAFIA with a user-controlled minimum output where supported.
2. Read the live native withdrawal fee and show treasury debit, fee, and expected native payout before confirmation. Keep amounts in bigint/wei until display or input conversion.
3. Show separate cash, native, and MAFIA balances and actions with correct role and admin gates. Refresh all affected balances after receipts. Expand log decoding and labels for the newer on-chain log types.
4. Integrate revenue router data only where the BNB flow actually uses it. Do not invent conversion rates or guarantee an exact MAFIA output when the contract does not.
5. Handle zero-address or unsupported contracts per chain, failed approvals, rejected transactions, and changed balances.

Follow ARCHITECTURE.md and the existing family feature structure. Add focused tests for exact amount math, fee display, permissions, log decoding, and transaction success/error paths. Run typecheck, lint, and relevant tests. Report any contract methods unavailable on a chain.
