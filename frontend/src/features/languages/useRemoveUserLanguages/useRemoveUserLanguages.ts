"use client";

import type { Reference } from "@apollo/client";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useToast } from "@/shared/components";
import { RemoveUserLanguagesDocument, UserLanguagesDocument } from "@/shared/graphql";
import { useSelectionMode } from "@/shared/hooks";
import { readUserItemFailure } from "@/shared/userItems";

/** The failures with an own text in the error toast; every other one shows the general `failedText`. */
const OWN_TEXTS = ["notFound", "forbidden", "notVerified", "concurrentChange"] as const;

/**
 * The Remove languages flow of a user: the selection mode, the chosen languages and the confirmation (docs/pages/18 and 13,
 * Remove Languages). The selection mode is the shared `useSelectionMode`; the confirmation sends `removeUserLanguages`.
 * Languages leave the list only after the backend answered: the answer leaves them out of the cached list and the list
 * loads again; then the mode ends. On failure the confirmation closes and a toast shows the reason (a toast
 * behind an open modal is out of reach for a keyboard user); the choice stays, so the user can try again. When a language
 * is gone already (`NOT_FOUND`), the list loads again and the mode ends, as the choice is old.
 */
export function useRemoveUserLanguages(userId: string) {
  const t = useTranslations("languages.user.remove");
  const toast = useToast();
  const client = useApolloClient();
  const selection = useSelectionMode();
  const [removeUserLanguages, { loading }] = useMutation(RemoveUserLanguagesDocument);

  // A ref changes at once, `loading` only after the next render: two calls in the same tick cannot both pass.
  const sending = useRef(false);

  async function confirm(): Promise<boolean> {
    const ids = selection.selectedIds;
    if (ids.length === 0 || sending.current) return false;
    sending.current = true;
    try {
      await removeUserLanguages({
        variables: { input: { userId, ids } },
        update: (cache) => {
          // No cache id: this filters the list of every user in the cache. Safe, because a link id belongs to one user.
          // Leave the removed languages out of the cached list instead of evicting them: an evicted language makes the
          // cached list incomplete, and the page would fall back to the loading state until the list loads again.
          cache.modify({
            fields: {
              userLanguages: (existing: readonly Reference[] = [], { readField }) =>
                existing.filter((ref) => !ids.includes(readField<string>("id", ref) ?? "")),
            },
          });
        },
        // The list loads again, so it shows what the backend holds now.
        refetchQueries: [UserLanguagesDocument],
        // The mode ends after that reload, so it never shows the removed languages. A failed reload is not a failed
        // removal: the page shows it with Retry (so not `awaitRefetchQueries`, which would reject the request).
        onQueryUpdated: (query) => query.refetch().catch(() => undefined),
      });
      selection.cancel();
      return true;
    } catch (failure) {
      selection.closeConfirm();
      const kind = readUserItemFailure(failure);
      if (kind === "notFound") {
        void client.refetchQueries({ include: [UserLanguagesDocument] });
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

export type UseRemoveUserLanguagesResult = ReturnType<typeof useRemoveUserLanguages>;
