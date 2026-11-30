"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useToast } from "@/shared/components";
import { AddUserLanguageDocument, UserLanguagesDocument } from "@/shared/graphql";
import { readUserItemFailure, type UserItemFailure } from "@/shared/userItems";
import type { LanguageOptionItem, LanguageProficiency } from "../languages.types";
import { useLanguageOptions } from "../useLanguageOptions";

/** The failures that belong to the Language field; the others belong to the whole modal. */
const FIELD_ERRORS: readonly UserItemFailure[] = ["conflict", "invalid"];

/**
 * The Add language flow of a user: the open state of the modal, the chosen language and proficiency, the options and the
 * `addUserLanguage` request (docs/pages/18-languages-page.md, Add Language Modal). Both fields are required and start empty,
 * so ADD (`canSave`) is possible only when both are chosen. The options are the catalog without the languages the
 * user has (`assignedLanguageIds`); the backend still refuses a duplicate. A failed request keeps the values; a chosen language
 * that is not an option any more stays in the field (`unavailable`) but cannot be sent again. A field the user left
 * empty says that it is required. Only a successful request closes the modal, after the list is loaded again, so the
 * language is in the list and no longer an option when the modal opens the next time.
 */
export function useAddUserLanguage(userId: string, assignedLanguageIds: readonly string[]) {
  const t = useTranslations("languages.user.add");
  const toast = useToast();
  const client = useApolloClient();
  const [isOpen, setIsOpen] = useState(false);
  // The whole option, not only its id: the field shows its name also after it left `options`.
  const [chosen, setChosen] = useState<LanguageOptionItem | undefined>();
  // "" is nothing chosen yet: a user language always has a level, so there is no empty option.
  const [proficiency, setProficiency] = useState<LanguageProficiency | "">("");
  const [error, setError] = useState<UserItemFailure | undefined>();
  // The fields the user has left: an empty one of these says that it is required.
  const [languageTouched, setLanguageTouched] = useState(false);
  const [proficiencyTouched, setProficiencyTouched] = useState(false);
  const catalog = useLanguageOptions(isOpen);
  const [addUserLanguage, { loading }] = useMutation(AddUserLanguageDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  const languageId = chosen?.id ?? "";
  const options = catalog.options?.filter((option) => !assignedLanguageIds.includes(option.id));
  // After a refusal (the user has the language already, or it left the catalog) the chosen language is not an option any more.
  const isOption = options?.some((option) => option.id === languageId) ?? false;
  const unavailable = isOption ? undefined : chosen;
  const canSave = isOption && proficiency !== "" && !loading;

  function open() {
    setChosen(undefined);
    setProficiency("");
    setError(undefined);
    setLanguageTouched(false);
    setProficiencyTouched(false);
    setIsOpen(true);
  }

  function select(id: string) {
    const option = options?.find((item) => item.id === id);
    if (option === undefined) return;
    setChosen(option);
    setError(undefined);
  }

  function selectProficiency(next: LanguageProficiency) {
    setProficiency(next);
    setError(undefined);
  }

  async function submit() {
    if (!isOption || proficiency === "" || sending.current) return;
    sending.current = true;
    try {
      const { data } = await addUserLanguage({
        variables: { input: { userId, languageId, proficiency } },
        // The list loads again for the new language; the backend decides its place.
        refetchQueries: [UserLanguagesDocument],
        // The modal waits for that reload. A failed reload is not a failed add: the page shows it with Retry. That is
        // why this is not `awaitRefetchQueries`, which would reject the whole request.
        onQueryUpdated: (query) => query.refetch().catch(() => undefined),
      });
      setIsOpen(false);
      toast.success({
        title: t("success.title"),
        description: t("success.text", { name: data?.addUserLanguage.name ?? "" }),
      });
    } catch (failure) {
      const kind = readUserItemFailure(failure);
      // Nothing resets the chosen values here, so they stay.
      setError(kind);
      // The user has the language already (another tab): load the list again, so the option leaves the select.
      if (kind === "conflict") void client.refetchQueries({ include: [UserLanguagesDocument] });
      // The language left the catalog: load the options again.
      if (kind === "invalid") catalog.retry();
    } finally {
      sending.current = false;
    }
  }

  const refusal =
    error !== undefined && FIELD_ERRORS.includes(error) ? t(`errors.${error}`) : undefined;
  const generalError =
    error !== undefined && refusal === undefined ? t(`errors.${error}`) : undefined;
  const languageError =
    refusal ?? (languageTouched && languageId === "" ? t("errors.languageRequired") : undefined);
  const proficiencyError =
    proficiencyTouched && proficiency === "" ? t("errors.proficiencyRequired") : undefined;

  return {
    isOpen,
    open,
    setOpen: setIsOpen,
    languageId,
    select,
    touchLanguage: () => setLanguageTouched(true),
    proficiency,
    selectProficiency,
    touchProficiency: () => setProficiencyTouched(true),
    submit,
    canSave,
    pending: loading,
    options,
    unavailable,
    optionsLoading: catalog.loading,
    optionsFailed: catalog.failed,
    retryOptions: catalog.retry,
    languageError,
    proficiencyError,
    generalError,
  };
}

export type UseAddUserLanguageResult = ReturnType<typeof useAddUserLanguage>;
