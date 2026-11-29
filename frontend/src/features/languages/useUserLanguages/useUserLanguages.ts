"use client";

import { useQuery } from "@apollo/client/react";
import { UserLanguagesDocument } from "@/shared/graphql";
import type { UserLanguageItem } from "../languages.types";

export type UseUserLanguagesResult = {
  /** The languages as the backend returned them. `undefined` until the first answer and after a failure. */
  languages: UserLanguageItem[] | undefined;
  loading: boolean;
  /** True when the request failed. */
  failed: boolean;
  /** Sends the failed request again for the same user. */
  retry: () => void;
};

/**
 * Loads the languages of one user with the `UserLanguages` query. Every signed-in user may read them, so the page never
 * checks the owner itself. On the SSR pages the server has already put the answer into the cache (`PrefetchQuery`),
 * so the first render has the list. `languages` stays set while a later request runs, so the list does not blink.
 */
export function useUserLanguages(userId: string): UseUserLanguagesResult {
  // notifyOnNetworkStatusChange: `loading` is true again during a retry, so the page shows the skeleton.
  const { data, loading, error, refetch } = useQuery(UserLanguagesDocument, {
    variables: { userId },
    notifyOnNetworkStatusChange: true,
  });

  return {
    languages: data?.userLanguages,
    loading,
    failed: error !== undefined,
    // The error is already in the hook state, so the rejected promise of refetch needs no second handler.
    retry: () => void refetch().catch(() => undefined),
  };
}
