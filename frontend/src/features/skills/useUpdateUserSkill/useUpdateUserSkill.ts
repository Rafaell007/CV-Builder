"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useToast } from "@/shared/components";
import { UpdateUserSkillDocument, UserSkillsDocument } from "@/shared/graphql";
import { readUserItemFailure } from "@/shared/userItems";
import type { SkillMastery, UserSkillItem, UserSkillMastery } from "../skills.types";

/** The failures with an own text in the Update modal; every other one shows the general `failed` text. */
const OWN_TEXTS = ["notFound", "forbidden", "notVerified", "concurrentChange"] as const;

/**
 * The Update skill flow of a user: the open state of the modal, the chosen mastery and the `updateUserSkill` request
 * (docs/pages/16-skills-page.md, Update Skill Modal). The skill itself cannot change (the Skill field is disabled),
 * so the only value is the mastery. UPDATE (`canSave`) is possible only when the mastery differs from the saved one and
 * the skill is still in the list (`listed`).
 * The list shows the new mastery when the backend has answered (the answer updates the cached skill). A failed request
 * keeps the chosen mastery; when the skill is gone, the list loads again. The backend says `NOT_FOUND` for that only to
 * an Admin; the owner gets `FORBIDDEN`, so nobody can probe ids. Only a success closes the modal.
 */
export function useUpdateUserSkill(listed: readonly UserSkillItem[] | undefined) {
  const t = useTranslations("skills.user.update");
  const toast = useToast();
  const client = useApolloClient();
  // `skill` stays set after the modal closes, so its fields do not change while the modal fades out.
  const [skill, setSkill] = useState<UserSkillItem | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [mastery, setMastery] = useState<SkillMastery>("BEGINNER");
  const [error, setError] = useState<string | undefined>();
  const [updateUserSkill, { loading }] = useMutation(UpdateUserSkillDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  // After a refusal the list loads again: a skill that is gone cannot be sent again.
  const isListed = listed?.some((item) => item.id === skill?.id) ?? false;
  const canSave = skill !== null && isListed && mastery !== skill.mastery && !loading;

  function open(chosen: UserSkillItem) {
    setSkill(chosen);
    setMastery(chosen.mastery);
    setError(undefined);
    setIsOpen(true);
  }

  function select(next: UserSkillMastery) {
    setMastery(next);
    setError(undefined);
  }

  async function submit() {
    if (skill === null || !isListed || mastery === skill.mastery) return;
    // `NONE` is never a user skill level; the check also narrows the type for the request.
    if (mastery === "NONE" || sending.current) return;
    sending.current = true;
    try {
      await updateUserSkill({ variables: { input: { id: skill.id, mastery } } });
      setIsOpen(false);
      toast.success({
        title: t("success.title"),
        description: t("success.text", { name: skill.name }),
      });
    } catch (failure) {
      // Nothing resets the chosen mastery here, so the value stays.
      const kind = readUserItemFailure(failure);
      setError(t(`errors.${OWN_TEXTS.find((item) => item === kind) ?? "failed"}`));
      // The skill was removed (another tab): load the list again, so it leaves the list. `forbidden` can mean that too.
      if (kind === "notFound" || kind === "forbidden")
        void client.refetchQueries({ include: [UserSkillsDocument] });
    } finally {
      sending.current = false;
    }
  }

  return {
    isOpen,
    skill,
    mastery,
    open,
    setOpen: setIsOpen,
    select,
    submit,
    canSave,
    pending: loading,
    error,
  };
}

export type UseUpdateUserSkillResult = ReturnType<typeof useUpdateUserSkill>;
