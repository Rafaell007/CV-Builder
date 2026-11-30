"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useToast } from "@/shared/components";
import { AddUserSkillDocument, UserSkillsDocument } from "@/shared/graphql";
import { readUserItemFailure, type UserItemFailure } from "@/shared/userItems";
import type { SkillOptionItem, UserSkillMastery } from "../skills.types";
import { useSkillOptions } from "../useSkillOptions";

/** The failures that belong to the Skill field; the others belong to the whole modal. */
const FIELD_ERRORS: readonly UserItemFailure[] = ["conflict", "invalid"];

/**
 * The Add skill flow of a user: the open state of the modal, the chosen skill and mastery, the options and the
 * `addUserSkill` request (docs/pages/16-skills-page.md, Add Skill Modal). Both fields are required and start empty,
 * so ADD (`canSave`) is possible only when both are chosen. The options are the catalog without the skills the user
 * has (`assignedSkillIds`); the backend still refuses a duplicate. A failed request keeps the values; a chosen skill
 * that is not an option any more stays in the field (`unavailable`) but cannot be sent again. A field the user
 * left empty says that it is required. Only a successful request closes the modal, after the list is loaded again, so
 * the skill is in the list and no longer an option when the modal opens the next time.
 */
export function useAddUserSkill(userId: string, assignedSkillIds: readonly string[]) {
  const t = useTranslations("skills.user.add");
  const toast = useToast();
  const client = useApolloClient();
  const [isOpen, setIsOpen] = useState(false);
  // The whole option, not only its id: the field shows its name also after it left `options`.
  const [chosen, setChosen] = useState<SkillOptionItem | undefined>();
  // "" is nothing chosen yet: a user skill always has a level, so there is no "No mastery".
  const [mastery, setMastery] = useState<UserSkillMastery | "">("");
  const [error, setError] = useState<UserItemFailure | undefined>();
  // The fields the user has left: an empty one of these says that it is required.
  const [skillTouched, setSkillTouched] = useState(false);
  const [masteryTouched, setMasteryTouched] = useState(false);
  const catalog = useSkillOptions(isOpen);
  const [addUserSkill, { loading }] = useMutation(AddUserSkillDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  const skillId = chosen?.id ?? "";
  const options = catalog.options?.filter((option) => !assignedSkillIds.includes(option.id));
  // After a refusal (the user has the skill already, or it left the catalog) the chosen skill is not an option any more.
  const isOption = options?.some((option) => option.id === skillId) ?? false;
  const unavailable = isOption ? undefined : chosen;
  const canSave = isOption && mastery !== "" && !loading;

  function open() {
    setChosen(undefined);
    setMastery("");
    setError(undefined);
    setSkillTouched(false);
    setMasteryTouched(false);
    setIsOpen(true);
  }

  function select(id: string) {
    const option = options?.find((item) => item.id === id);
    if (option === undefined) return;
    setChosen(option);
    setError(undefined);
  }

  function selectMastery(next: UserSkillMastery) {
    setMastery(next);
    setError(undefined);
  }

  async function submit() {
    if (!isOption || mastery === "" || sending.current) return;
    sending.current = true;
    try {
      const { data } = await addUserSkill({
        variables: { input: { userId, skillId, mastery } },
        // The list loads again for the new skill; the backend decides its place in the category.
        refetchQueries: [UserSkillsDocument],
        // The modal waits for that reload. A failed reload is not a failed add: the page shows it with Retry. That is
        // why this is not `awaitRefetchQueries`, which would reject the whole request.
        onQueryUpdated: (query) => query.refetch().catch(() => undefined),
      });
      setIsOpen(false);
      toast.success({
        title: t("success.title"),
        description: t("success.text", { name: data?.addUserSkill.name ?? "" }),
      });
    } catch (failure) {
      const kind = readUserItemFailure(failure);
      // Nothing resets the chosen values here, so they stay.
      setError(kind);
      // The user has the skill already (another tab): load the list again, so the option leaves the select.
      if (kind === "conflict") void client.refetchQueries({ include: [UserSkillsDocument] });
      // The skill left the catalog: load the options again.
      if (kind === "invalid") catalog.retry();
    } finally {
      sending.current = false;
    }
  }

  const refusal =
    error !== undefined && FIELD_ERRORS.includes(error) ? t(`errors.${error}`) : undefined;
  const generalError =
    error !== undefined && refusal === undefined ? t(`errors.${error}`) : undefined;
  const skillError =
    refusal ?? (skillTouched && skillId === "" ? t("errors.skillRequired") : undefined);
  const masteryError = masteryTouched && mastery === "" ? t("errors.masteryRequired") : undefined;

  return {
    isOpen,
    open,
    setOpen: setIsOpen,
    skillId,
    select,
    touchSkill: () => setSkillTouched(true),
    mastery,
    selectMastery,
    touchMastery: () => setMasteryTouched(true),
    submit,
    canSave,
    pending: loading,
    options,
    unavailable,
    optionsLoading: catalog.loading,
    optionsFailed: catalog.failed,
    retryOptions: catalog.retry,
    skillError,
    masteryError,
    generalError,
  };
}

export type UseAddUserSkillResult = ReturnType<typeof useAddUserSkill>;
