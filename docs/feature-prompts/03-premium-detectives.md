# Add premium detective attacks

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Add the premium detective attack path from D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Refer to src/features/kill-initiation/, src/helper/contractFunctions/MafiaPremiumDetective.ts, src/helper/contractFunctions/MafiaKillInitiator.ts, and src/abis/MafiaPremiumDetective.json.

Current IPFS status: components/kill-initiation-action.tsx and lib/killContract.ts implement only the standard detective, reveal, and same-city attack path. Preserve it. Also preserve existing uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Implement a selectable premium mode only where the deployed contracts support it. Verify the BNB and PulseChain addresses and ABIs first. Load enabled payment tokens, quote the selected target and token from chain, show exact cost and wallet balance with correct decimals, and handle ERC-20 approval or native payment. Recheck the quote, balance, target city, and attack eligibility immediately before writing. Use the correct initiator method and receipt/result handling for premium attacks. Explain clearly which standard restrictions premium mode bypasses and which combat requirements still apply.

Keep standard mode unchanged and available when premium mode is unsupported or fails to load. Centralize ABI and addresses in lib/constants/; use Wagmi/Viem and existing transaction hooks. Do not use a game backend or cached quote as authority. Add focused tests for quote formatting, insufficient balance, token switching, approval/payment amount, stale quote, and both attack paths. Run typecheck, lint, and relevant tests, then report chain-specific availability.
