/** UI effects for a treasury write after the shared receipt hook resolves it. */
export function familyBankTransactionCallbacks(actions: {
  announceSuccess: () => void;
  clearInputs: () => void;
  closeDialog: () => void;
  refreshBalances: () => void;
  showError: (message: string) => void;
}) {
  return {
    onSuccess: () => {
      actions.announceSuccess();
      actions.clearInputs();
      actions.closeDialog();
      actions.refreshBalances();
    },
    onError: (error: Error) => {
      actions.showError(error.message);
    },
  };
}
