"use client";

import type { Reference } from "@apollo/client";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useToast } from "@/shared/components";
import { RemoveUserSkillsDocument, UserSkillsDocument } from "@/shared/graphql";
import { useSkillSelection } from "../useSkillSelection";
import { readUserSkillFailure } from "../utils";

/** The failures with an own text in the error toast; every other one shows the general `failedText`. */
const OWN_TEXTS = ["notFound", "forbidden", "notVerified", "concurrentChange"] as const;

/**
 * Cached answers that hold the skills of a user's CVs. `removeUserSkills` also removes the skills from the user's CVs
 * (D13), so these answers are old after it: they leave the cache, and a CV page loads them again when it opens.
 */
const CV_SKILL_FIELDS = ["cvSkills", "availableCvSkills", "cvPreview"] as const;

/**
 * The Remove skills flow of a user: the selection mode, the chosen skills and the confirmation (docs/pages/16 and 12,
 * Remove Skills). The selection mode is the shared `useSkillSelection`; the confirmation sends `removeUserSkills`.
 * Skills leave the list only after the backend answered: the answer leaves them out of the cached list and the list
 * loads again; then the mode ends. On failure the confirmation closes and a toast shows the reason (a toast
 * behind an open modal is out of reach for a keyboard user); the choice stays, so the user can try again. When a skill
 * is gone already (`NOT_FOUND`), the list loads again and the mode ends, as the choice is old.
 */
export function useRemoveUserSkills(userId: string) {
  const t = useTranslations("skills.user.remove");
  const toast = useToast();
  const client = useApolloClient();
  const selection = useSkillSelection();
  const [removeUserSkills, { loading }] = useMutation(RemoveUserSkillsDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  async function confirm(): Promise<boolean> {
    const ids = selection.selectedIds;
    if (ids.length === 0 || sending.current) return false;
    sending.current = true;
    try {
      await removeUserSkills({
        variables: { input: { userId, ids } },
        update: (cache) => {
          // Leave the removed skills out of the cached list instead of evicting them: an evicted skill makes the
          // cached list incomplete, and the page would fall back to the loading state until the list loads again.
          cache.modify({
            fields: {
              userSkills: (existing: readonly Reference[] = [], { readField }) =>
                existing.filter((ref) => !ids.includes(readField<string>("id", ref) ?? "")),
            },
          });
          for (const fieldName of CV_SKILL_FIELDS) cache.evict({ id: "ROOT_QUERY", fieldName });
          cache.gc();
        },
        // The list loads again, so it shows what the backend holds now.
        refetchQueries: [UserSkillsDocument],
        // The mode ends after that reload, so it never shows the removed skills. A failed reload is not a failed
        // removal: the page shows it with Retry (so not `awaitRefetchQueries`, which would reject the request).
        onQueryUpdated: (query) => query.refetch().catch(() => undefined),
      });
      selection.cancel();
      return true;
    } catch (failure) {
      selection.closeConfirm();
      const kind = readUserSkillFailure(failure);
      if (kind === "notFound") {
        void client.refetchQueries({ include: [UserSkillsDocument] });
        selection.cancel();
      }
      toast.error({
        title: t("failedTitle"),
        description: t(OWN_TEXTS.find((item) => item === kind) ?? "failedText"),
      });
      return false;
    } finally {
      sending.current = false;
    }
  }

  return { ...selection, pending: loading, confirm };
}

export type UseRemoveUserSkillsResult = ReturnType<typeof useRemoveUserSkills>;
