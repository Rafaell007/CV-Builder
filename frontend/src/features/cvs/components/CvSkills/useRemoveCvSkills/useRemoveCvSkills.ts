"use client";

import type { Reference } from "@apollo/client";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useSkillSelection } from "@/features/skills";
import { useToast } from "@/shared/components";
import { readFailure } from "@/shared/failures";
import { CvSkillsDocument, RemoveCvSkillsDocument } from "@/shared/graphql";

/**
 * The Remove skills flow: the selection mode, the chosen skills and the confirmation (AC-26 to AC-35).
 * The selection mode (REMOVE SKILLS, choose by the id of the CV-skill link, CANCEL and Escape) is the shared
 * `useSkillSelection`. The confirmation sends `removeCvSkills`. Skills leave the list only after the backend answered:
 * the answer leaves them out of the cached list and the list loads again.
 * On success the mode ends. On failure the confirmation closes and a toast shows the reason (a toast stays behind an
 * open modal where a keyboard user cannot reach it); the choice stays, so the user can try again.
 */
export function useRemoveCvSkills(cvId: string) {
  const t = useTranslations("cvs.skills.remove");
  const toast = useToast();
  const client = useApolloClient();
  const selection = useSkillSelection();
  const [removeCvSkills, { loading }] = useMutation(RemoveCvSkillsDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  async function confirm(): Promise<boolean> {
    const ids = selection.selectedIds;
    if (ids.length === 0 || sending.current) return false;
    sending.current = true;
    try {
      await removeCvSkills({
        variables: { input: { cvId, ids } },
        update: (cache) => {
          // Leave the removed skills out of the cached list instead of evicting them: an evicted skill makes the
          // cached list incomplete, and the page would fall back to the loading state until the list loads again.
          cache.modify({
            fields: {
              cvSkills: (existing: readonly Reference[] = [], { readField }) =>
                existing.filter((ref) => !ids.includes(readField<string>("id", ref) ?? "")),
            },
          });
          cache.gc();
        },
        // The list loads again, so it shows what the backend holds now.
        refetchQueries: [CvSkillsDocument],
      });
      selection.cancel();
      return true;
    } catch (failure) {
      selection.closeConfirm();
      const { kind } = readFailure(failure);
      // A link is already gone (or the CV is not visible any more): load the list again so the stale skills leave it.
      if (kind === "notFound") {
        void client.refetchQueries({ include: [CvSkillsDocument] });
        selection.cancel();
      }
      toast.error({
        title: t("failedTitle"),
        description: t(kind === "notFound" || kind === "forbidden" ? kind : "failedText"),
      });
      return false;
    } finally {
      sending.current = false;
    }
  }

  return { ...selection, pending: loading, confirm };
}

export type UseRemoveCvSkillsResult = ReturnType<typeof useRemoveCvSkills>;
