"use client";

import { useQuery } from "@apollo/client/react";
import { UserSkillsDocument } from "@/shared/graphql";
import type { UserSkillItem } from "../skills.types";

export type UseUserSkillsResult = {
  /** The skills as the backend returned them. `undefined` until the first answer and after a failure. */
  skills: UserSkillItem[] | undefined;
  loading: boolean;
  /** True when the request failed. */
  failed: boolean;
  /** Sends the failed request again for the same user. */
  retry: () => void;
};

/**
 * Loads the skills of one user with the `UserSkills` query. Every signed-in user may read them, so the page never
 * checks the owner itself. On the SSR pages the server has already put the answer into the cache (`PrefetchQuery`),
 * so the first render has the list. `skills` stays set while a later request runs, so the list does not blink.
 */
export function useUserSkills(userId: string): UseUserSkillsResult {
  // notifyOnNetworkStatusChange: `loading` is true again during a retry, so the page shows the skeleton.
  const { data, loading, error, refetch } = useQuery(UserSkillsDocument, {
    variables: { userId },
    notifyOnNetworkStatusChange: true,
  });

  return {
    skills: data?.userSkills,
    loading,
    failed: error !== undefined,
    // The error is already in the hook state, so the rejected promise of refetch needs no second handler.
    retry: () => void refetch().catch(() => undefined),
  };
}
