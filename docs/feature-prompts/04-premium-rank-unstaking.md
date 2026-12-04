# Add premium rank unstaking

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Port premium full rank unstaking from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Reference src/features/rank-activation/pages/RankActivationPage/index.tsx, src/features/rank-activation/model/rankActivation.slice.ts, src/helper/contractFunctions/MafiaRankStake.ts, and src/abis/MafiaRankStake.json.

Current IPFS status: components/rank-activation-action.tsx supports normal unstaking subject to the cooldown. Preserve that path and the current uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Verify the deployed rank-stake ABI on each chain. If premium unstaking is available, read the live premium fee and the exact total staked amount, calculate the fee and approximate net amount with bigint math, and show a separate confirmation action for immediate full unstaking. Disable the action while data is unknown, a transaction is pending, or the balance is zero. Refresh rank stakes, wallet balance, and cooldown state after a confirmed receipt. Keep normal unstaking available and make the fee distinction clear.

Follow ARCHITECTURE.md and existing hooks. Add focused tests for basis-point math, zero/unknown fee, disabled states, and transaction success/failure. Run typecheck, lint, and relevant tests. State if the contract does not support this on either chain.
