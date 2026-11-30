import { useTranslations } from "next-intl";
import { FormErrorMessage, FormModal, Select } from "@/shared/components";
import { MASTERY_LEVELS } from "../../../skills.constants";
import { useMasteryLabel } from "../../../useMasteryLabel";
import type { UseUpdateUserSkillResult } from "../../../useUpdateUserSkill";
import { toUserSkillMastery } from "../../../utils";

export interface UpdateUserSkillModalProps {
  /** The state of the update flow: open state, the skill, the chosen mastery, submit and the error. */
  updating: UseUpdateUserSkillResult;
}

/**
 * The Update skill modal of a user (docs/pages/16 and 12, Update Skill Modal). The Skill field shows the current skill
 * and is disabled; the mastery is the one value that can change, so UPDATE is enabled only when it differs from the
 * saved one.
 */
export function UpdateUserSkillModal({ updating }: UpdateUserSkillModalProps) {
  const t = useTranslations("skills.user.update");
  const masteryLabel = useMasteryLabel();
  const { isOpen, setOpen, skill, mastery, select, submit, canSave, pending, error } = updating;

  return (
    <FormModal
      open={isOpen}
      onOpenChange={setOpen}
      title={t("title")}
      closeLabel={t("close")}
      submitLabel={t("submit")}
      cancelLabel={t("cancel")}
      canSubmit={canSave}
      isSubmitting={pending}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Select
        label={t("skill")}
        options={skill ? [{ value: skill.skillId, label: skill.name }] : []}
        value={skill?.skillId ?? ""}
        onValueChange={() => undefined}
        disabled
        required
      />
      <Select
        label={t("mastery")}
        options={MASTERY_LEVELS.map(({ level }) => ({ value: level, label: masteryLabel(level) }))}
        value={mastery}
        onValueChange={(value) => {
          const next = toUserSkillMastery(value);
          if (next) select(next);
        }}
        required
      />
      {error && <FormErrorMessage>{error}</FormErrorMessage>}
    </FormModal>
  );
}
