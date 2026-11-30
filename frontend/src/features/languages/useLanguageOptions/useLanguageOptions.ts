"use client";

import { useQuery } from "@apollo/client/react";
import { LanguageOptionsDocument } from "@/shared/graphql";
import type { LanguageOptionItem } from "../languages.types";

export type UseLanguageOptionsResult = {
  /** Every language of the catalog, by name. `undefined` until the answer and after a failure. */
  options: LanguageOptionItem[] | undefined;
  loading: boolean;
  /** True when the request failed. */
  failed: boolean;
  /** Sends the failed request again. */
  retry: () => void;
};

/**
 * The catalog for the Add language modal. It sends nothing while `enabled` is false (the modal is closed), and asks the
 * backend again each time the modal opens: an admin may have added or deleted a language since the last time.
 */
export function useLanguageOptions(enabled: boolean): UseLanguageOptionsResult {
  const { data, loading, error, refetch } = useQuery(LanguageOptionsDocument, {
    skip: !enabled,
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });

  return {
    options: data?.languageOptions,
    loading,
    failed: error !== undefined,
    retry: () => void refetch().catch(() => undefined),
  };
}
