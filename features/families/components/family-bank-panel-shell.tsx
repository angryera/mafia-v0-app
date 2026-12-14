"use client";

import { createContext, useContext, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const EmbeddedBankPanel = createContext(false);

interface FamilyBankPanelShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  embedded?: boolean;
  className?: string;
  children: ReactNode;
}

/** Keep each transaction form mounted inside the selected bank tab. */
export function FamilyBankPanelShell({ open, onOpenChange, embedded, className, children }: FamilyBankPanelShellProps) {
  if (embedded) return <EmbeddedBankPanel.Provider value><div className="space-y-4">{children}</div></EmbeddedBankPanel.Provider>;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className}>{children}</DialogContent>
    </Dialog>
  );
}

export function FamilyBankPanelTitle({ className, ...props }: ComponentPropsWithoutRef<typeof DialogTitle>) {
  const embedded = useContext(EmbeddedBankPanel);
  if (embedded) return <h3 className={`text-lg font-semibold leading-none tracking-tight ${className ?? ""}`} {...props} />;
  return <DialogTitle className={className} {...props} />;
}

export function FamilyBankPanelDescription({ className, ...props }: ComponentPropsWithoutRef<typeof DialogDescription>) {
  const embedded = useContext(EmbeddedBankPanel);
  if (embedded) return <p className={`text-sm text-muted-foreground ${className ?? ""}`} {...props} />;
  return <DialogDescription className={className} {...props} />;
}
