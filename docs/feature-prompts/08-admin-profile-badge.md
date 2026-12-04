# Add the admin profile badge

Work in D:/Work/Jacob/bnbmafia/bnbmafia-ipfs/project. Add the admin badge behavior shown in D:/Work/Jacob/bnbmafia/bnbmafia at live commit a0c5a708. Reference src/features/profile/components/ProfileCard/index.tsx and src/constants/admins.ts.

Current IPFS status: lib/constants/const/admins.ts contains chain-specific admin profile names for Hitlist filtering, but components/my-profile.tsx does not show an admin badge. Preserve the uncommitted edits in lib/constants/const/items.ts and tsconfig.tsbuildinfo.

Use the existing chain-specific admin names as the single source of truth. Match the loaded profile's exact normalized name against the list for the active chain, then show an accessible badge beside the profile name. Never label a profile admin merely because its connected wallet appears in an unrelated list or because profile data has not loaded. Ensure the badge updates when the chain or profile changes and does not disturb existing profile status badges. Reuse an appropriate existing asset or a small app-native badge; do not import the BNB app's MUI component wholesale.

Add a small focused test for matching, chain switching, and non-admin profiles if the current test setup supports it. Run typecheck, lint, and relevant tests. Report the files changed.
