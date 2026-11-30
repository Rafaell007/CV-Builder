"use client";

import { useTranslations } from "next-intl";
import { ConfirmModal } from "@/shared/components";

export interface RemoveSkillsModalProps {
  open: boolean;
  /** How many skills are chosen. */
  count: number;
  /** True while the request runs: CONFIRM shows its loading state and cannot send a second request. */
  pending: boolean;
  onConfirm: () => void;
  /** CANCEL, Escape and the × button. The skills stay chosen. */
  onCancel: () => void;
}

/**
 * "Are you sure you want to remove {count} skills?" (the count is bold, Figma) with CONFIRM and CANCEL (pages 12, 16 and 22, Remove Skills
 * Modal).
 */
export function RemoveSkillsModal({
  open,
  count,
  pending,
  onConfirm,
  onCancel,
}: RemoveSkillsModalProps) {
  const t = useTranslations("skills.remove");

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
