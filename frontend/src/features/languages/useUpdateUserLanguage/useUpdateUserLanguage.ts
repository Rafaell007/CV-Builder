"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useToast } from "@/shared/components";
import { UpdateUserLanguageDocument, UserLanguagesDocument } from "@/shared/graphql";
import { readUserItemFailure } from "@/shared/userItems";
import type { LanguageProficiency, UserLanguageItem } from "../languages.types";

/** The failures with an own text in the Update modal; every other one shows the general `failed` text. */
const OWN_TEXTS = ["notFound", "forbidden", "notVerified", "concurrentChange"] as const;

/**
 * The Update language flow of a user: the open state of the modal, the chosen proficiency and the `updateUserLanguage` request
 * (docs/pages/18-languages-page.md, Update Language Modal). The language itself cannot change (the Language field is disabled),
 * so the only value is the proficiency. UPDATE (`canSave`) is possible only when the proficiency differs from the saved one
 * and the language is still in the list (`listed`).
 * The list shows the new proficiency when the backend has answered (the answer updates the cached language). A failed request
 * keeps the chosen proficiency; when the language is gone, the list loads again. The backend says `NOT_FOUND` for that only to
 * an Admin; the owner gets `FORBIDDEN`, so nobody can probe ids. Only a success closes the modal.
 */
export function useUpdateUserLanguage(listed: readonly UserLanguageItem[] | undefined) {
  const t = useTranslations("languages.user.update");
  const toast = useToast();
  const client = useApolloClient();
  // `language` stays set after the modal closes, so its fields do not change while the modal fades out.
  const [language, setLanguage] = useState<UserLanguageItem | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [proficiency, setProficiency] = useState<LanguageProficiency>("A1");
  const [error, setError] = useState<string | undefined>();
  const [updateUserLanguage, { loading }] = useMutation(UpdateUserLanguageDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  // After a refusal the list loads again: a language that is gone cannot be sent again.
  const isListed = listed?.some((item) => item.id === language?.id) ?? false;
  const canSave = language !== null && isListed && proficiency !== language.proficiency && !loading;

  function open(chosen: UserLanguageItem) {
    setLanguage(chosen);
    setProficiency(chosen.proficiency);
    setError(undefined);
    setIsOpen(true);
  }

  function select(next: LanguageProficiency) {
    setProficiency(next);
    setError(undefined);
  }

  async function submit() {
    if (language === null || !isListed || proficiency === language.proficiency) return;
    if (sending.current) return;
    sending.current = true;
    try {
      await updateUserLanguage({ variables: { input: { id: language.id, proficiency } } });
      setIsOpen(false);
      toast.success({
        title: t("success.title"),
        description: t("success.text", { name: language.name }),
      });
    } catch (failure) {
      // Nothing resets the chosen proficiency here, so the value stays.
      const kind = readUserItemFailure(failure);
      setError(t(`errors.${OWN_TEXTS.find((item) => item === kind) ?? "failed"}`));
      // The language was removed (another tab): load the list again, so it leaves the list. `forbidden` can mean that too.
      if (kind === "notFound" || kind === "forbidden")
        void client.refetchQueries({ include: [UserLanguagesDocument] });
    } finally {
      sending.current = false;
    }
  }

  return {
    isOpen,
    language,
    proficiency,
    open,
    setOpen: setIsOpen,
    select,
    submit,
    canSave,
    pending: loading,
    error,
  };
}

export type UseUpdateUserLanguageResult = ReturnType<typeof useUpdateUserLanguage>;
