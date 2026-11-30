import { useTranslations } from "next-intl";
import { FormErrorMessage, FormModal, Select } from "@/shared/components";
import { PROFICIENCY_LEVELS } from "../../../languages.constants";
import type { UseAddUserLanguageResult } from "../../../useAddUserLanguage";
import { useProficiencyLabel } from "../../../useProficiencyLabel";
import { toProficiency } from "../../../utils";
import styles from "./AddUserLanguageModal.module.css";

export interface AddUserLanguageModalProps {
  /** The state of the add flow: open state, options, chosen language and proficiency, submit and the errors. */
  adding: UseAddUserLanguageResult;
}

/**
 * The Add language modal of a user (docs/pages/13 and 18, Add Language Modal): Language (the catalog without the
 * languages the user has) and Language proficiency, both required and empty at open, with ADD and CANCEL. A field left
 * empty says that it is required.
 */
export function AddUserLanguageModal({ adding }: AddUserLanguageModalProps) {
  const t = useTranslations("languages.user.add");
  const proficiencyLabel = useProficiencyLabel();
  const {
    isOpen,
    setOpen,
    languageId,
    select,
    touchLanguage,
    proficiency,
    selectProficiency,
    touchProficiency,
    submit,
    canSave,
    pending,
    options,
    unavailable,
    optionsLoading,
    optionsFailed,
    retryOptions,
    languageError,
    proficiencyError,
    generalError,
  } = adding;
  const choices = (options ?? []).map((option) => ({ value: option.id, label: option.name }));
  // A refused language keeps its name in the field, but cannot be chosen again.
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
      // The Language field is disabled while its options load, so the focus stays on the form: no field looks focused.
      initialFocus="form"
      canSubmit={canSave}
      isSubmitting={pending}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Select
        label={t("language")}
        options={unavailableChoice ? [unavailableChoice, ...choices] : choices}
        value={languageId}
        onValueChange={select}
        onBlur={touchLanguage}
        disabled={optionsLoading || optionsFailed || noneLeft}
        error={languageError}
        required
      />
      <Select
        label={t("proficiency")}
        options={PROFICIENCY_LEVELS.map(({ level }) => ({
          value: level,
          label: proficiencyLabel(level),
        }))}
        value={proficiency}
        onValueChange={(value) => {
          const next = toProficiency(value);
          if (next) selectProficiency(next);
        }}
        onBlur={touchProficiency}
        error={proficiencyError}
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
