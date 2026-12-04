# BNB live feature prompts for the IPFS app

Each file is a standalone prompt to paste into a separate Codex session. The comparison was made on 2026-12-04 between BNB live commit a0c5a708 and IPFS main commit 3f52d9c. The IPFS working tree already had uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo; the prompts ask implementers to preserve them.

| Prompt | Feature |
| --- | --- |
| [01-bookmaker.md](01-bookmaker.md) | Full Bookmaker gameplay and owner tools |
| [02-family-treasury.md](02-family-treasury.md) | Expanded family cash, native, and MAFIA treasury |
| [03-premium-detectives.md](03-premium-detectives.md) | Premium detective attack mode |
| [04-premium-rank-unstaking.md](04-premium-rank-unstaking.md) | Immediate full rank unstaking with fee |
| [05-perk-box-bundle-splitting.md](05-perk-box-bundle-splitting.md) | Split perk box bundles |
| [06-dead-account-fts-transfer.md](06-dead-account-fts-transfer.md) | Founder-share transfer for dead accounts |
| [07-live-mafia-tax-display.md](07-live-mafia-tax-display.md) | Live MAFIA buy/sell tax display |
| [08-admin-profile-badge.md](08-admin-profile-badge.md) | Chain-specific admin badge |
| [09-landing-vault-cards.md](09-landing-vault-cards.md) | Native and MAFIA vault cards and conversion |

The family treasury and landing vault prompts both touch revenue-router integration. Run those sessions sequentially or coordinate their shared contract/address changes. The Bookmaker prompt touches the existing uncommitted item-list edit.
