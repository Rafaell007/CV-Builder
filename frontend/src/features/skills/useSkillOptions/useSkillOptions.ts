"use client";

import { useQuery } from "@apollo/client/react";
import { SkillOptionsDocument } from "@/shared/graphql";
import type { SkillOptionItem } from "../skills.types";

export type UseSkillOptionsResult = {
  /** Every skill of the catalog, by name. `undefined` until the answer and after a failure. */
  options: SkillOptionItem[] | undefined;
  loading: boolean;
  /** True when the request failed. */
  failed: boolean;
  /** Sends the failed request again. */
  retry: () => void;
};

/**
 * The catalog for the Add skill modal. It sends nothing while `enabled` is false (the modal is closed), and asks the
 * backend again each time the modal opens: an admin may have added or deleted a skill since the last time.
 */
export function useSkillOptions(enabled: boolean): UseSkillOptionsResult {
  const { data, loading, error, refetch } = useQuery(SkillOptionsDocument, {
    skip: !enabled,
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });

  return {
    options: data?.skillOptions,
    loading,
    failed: error !== undefined,
    retry: () => void refetch().catch(() => undefined),
  };
}
