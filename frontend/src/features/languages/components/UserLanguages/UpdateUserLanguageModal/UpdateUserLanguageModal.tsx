import { useTranslations } from "next-intl";
import { FormErrorMessage, FormModal, Select } from "@/shared/components";
import { PROFICIENCY_LEVELS } from "../../../languages.constants";
import { useProficiencyLabel } from "../../../useProficiencyLabel";
import type { UseUpdateUserLanguageResult } from "../../../useUpdateUserLanguage";
import { toProficiency } from "../../../utils";

export interface UpdateUserLanguageModalProps {
  /** The state of the update flow: open state, the language, the chosen proficiency, submit and the error. */
  updating: UseUpdateUserLanguageResult;
}

/**
 * The Update language modal of a user (docs/pages/13 and 18, where it is "Edit language"; Figma's title wins). The
 * Language field shows the current language and is disabled; the proficiency is the one value that can change, so
 * UPDATE is enabled only when it differs from the saved one.
 */
export function UpdateUserLanguageModal({ updating }: UpdateUserLanguageModalProps) {
  const t = useTranslations("languages.user.update");
  const proficiencyLabel = useProficiencyLabel();
  const { isOpen, setOpen, language, proficiency, select, submit, canSave, pending, error } =
    updating;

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
        label={t("language")}
        options={language ? [{ value: language.languageId, label: language.name }] : []}
        value={language?.languageId ?? ""}
        onValueChange={() => undefined}
        disabled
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
          if (next) select(next);
        }}
        required
      />
      {error && <FormErrorMessage>{error}</FormErrorMessage>}
    </FormModal>
  );
}
