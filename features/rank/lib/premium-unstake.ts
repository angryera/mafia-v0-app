export function premiumUnstakePreview(total: bigint | null, feeBps: bigint | null, routerConfigured: boolean) {
  if (total === null || feeBps === null || feeBps < 0n || feeBps > 10_000n || !routerConfigured) return null;
  const fee = total * feeBps / 10_000n;
  return { total, feeBps, fee, net: total - fee };
}

export function canPremiumUnstake(total: bigint | null, feeBps: bigint | null, routerConfigured: boolean, busy: boolean) {
  const preview = premiumUnstakePreview(total, feeBps, routerConfigured);
  return preview !== null && preview.total > 0n && !busy;
}

/** UI effects triggered by the shared receipt hook for immediate full unstaking. */
export function premiumUnstakeTransactionCallbacks(actions: {
  clearConfirmation: () => void;
  refreshStakeAndWallet: () => void;
  announceSuccess: () => void;
}) {
  return {
    onSuccess: () => {
      actions.clearConfirmation();
      actions.refreshStakeAndWallet();
      actions.announceSuccess();
    },
    onError: () => {
      actions.clearConfirmation();
    },
  };
}
