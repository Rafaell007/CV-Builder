"use client";

import { useTranslations } from "next-intl";
import { ConfirmModal } from "@/shared/components";

export interface RemoveLanguagesModalProps {
  open: boolean;
  /** How many languages are chosen. */
  count: number;
  /** True while the request runs: CONFIRM shows its loading state and cannot send a second request. */
  pending: boolean;
  onConfirm: () => void;
  /** CANCEL, Escape and the × button. The languages stay chosen. */
  onCancel: () => void;
}

/**
 * "Are you sure you want to remove {count} languages?" (the count is bold, Figma) with CONFIRM and CANCEL
 * (docs/pages/13 and 18, Remove Languages).
 */
export function RemoveLanguagesModal({
  open,
  count,
  pending,
  onConfirm,
  onCancel,
}: RemoveLanguagesModalProps) {
  const t = useTranslations("languages.remove");

  return (
    <ConfirmModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={t("title")}
      message={t.rich("message", { count, strong: (chunks) => <strong>{chunks}</strong> })}
      closeLabel={t("close")}
      confirmLabel={t("confirm")}
      cancelLabel={t("cancel")}
      onConfirm={onConfirm}
      isPending={pending}
    />
  );
}
