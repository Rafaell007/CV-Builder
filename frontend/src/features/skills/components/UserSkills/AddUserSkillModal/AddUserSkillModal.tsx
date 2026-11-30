import { useTranslations } from "next-intl";
import { FormErrorMessage, FormModal, Select } from "@/shared/components";
import { MASTERY_LEVELS } from "../../../skills.constants";
import type { UseAddUserSkillResult } from "../../../useAddUserSkill";
import { useMasteryLabel } from "../../../useMasteryLabel";
import { toUserSkillMastery } from "../../../utils";
import styles from "./AddUserSkillModal.module.css";

export interface AddUserSkillModalProps {
  /** The state of the add flow: open state, options, chosen skill and mastery, submit and the errors. */
  adding: UseAddUserSkillResult;
}

/**
 * The Add skill modal of a user (docs/pages/16 and 12, Add Skill Modal): Skill (the catalog without the skills the
 * user has) and Skill mastery, both required and empty at open, with ADD and CANCEL. A field left empty says that
 * it is required. There is no "No mastery": the backend refuses it for the skills of a user.
 */
export function AddUserSkillModal({ adding }: AddUserSkillModalProps) {
  const t = useTranslations("skills.user.add");
  const masteryLabel = useMasteryLabel();
  const {
    isOpen,
    setOpen,
    skillId,
    select,
    touchSkill,
    mastery,
    selectMastery,
    touchMastery,
    submit,
    canSave,
    pending,
    options,
    unavailable,
    optionsLoading,
    optionsFailed,
    retryOptions,
    skillError,
    masteryError,
    generalError,
  } = adding;
  const choices = (options ?? []).map((option) => ({ value: option.id, label: option.name }));
  // A refused skill keeps its name in the field, but cannot be chosen again.
  const unavailableChoice = unavailable && {
    value: unavailable.id,
    label: unavailable.name,
    disabled: true,
  };
  // Without options there is nothing to choose: say why, so the empty field does not look broken.
  const noneLeft = options !== undefined && options.length === 0;

  return (
    <FormModal
      open={isOpen}
      onOpenChange={setOpen}
      title={t("title")}
      closeLabel={t("close")}
      submitLabel={t("submit")}
      cancelLabel={t("cancel")}
      // The Skill field is disabled while its options load, so the focus stays on the form: no field looks focused.
      initialFocus="form"
      canSubmit={canSave}
      isSubmitting={pending}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Select
        label={t("skill")}
        options={unavailableChoice ? [unavailableChoice, ...choices] : choices}
        value={skillId}
        onValueChange={select}
        onBlur={touchSkill}
        disabled={optionsLoading || optionsFailed || noneLeft}
        error={skillError}
        required
      />
      <Select
        label={t("mastery")}
        options={MASTERY_LEVELS.map(({ level }) => ({ value: level, label: masteryLabel(level) }))}
        value={mastery}
        onValueChange={(value) => {
          const next = toUserSkillMastery(value);
          if (next) selectMastery(next);
        }}
        onBlur={touchMastery}
        error={masteryError}
        required
      />
      {optionsLoading && (
        <p role="status" className={styles.status}>
          {t("loading")}
        </p>
      )}
      {optionsFailed && !optionsLoading && (
        <FormErrorMessage>
          {t("loadFailed")}
          <button type="button" className={styles.retry} onClick={retryOptions}>
            {t("retry")}
          </button>
        </FormErrorMessage>
      )}
      {noneLeft && !optionsLoading && (
        <p role="status" className={styles.status}>
          {t("none")}
        </p>
      )}
      {generalError && <FormErrorMessage>{generalError}</FormErrorMessage>}
    </FormModal>
  );
}
