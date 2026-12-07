"use client";

import { useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useToast } from "@/shared/components/Toast";
import { SignOutDocument } from "@/shared/graphql";
import { useReportNavigationPending } from "@/shared/navigationStatus";
import { redirectToSignIn } from "@/shared/session";

export type UseSignOutResult = {
  signOut: () => Promise<void>;
  /** True from the click until the sign-in page replaces this one, or until the request fails. */
  loading: boolean;
};

/**
 * Ends the session on the backend, then loads the sign-in page; a full load drops the cached user data.
 * It reports a pending navigation for the whole time, so the loader shows: the old page stays on screen until the
 * browser has the sign-in page, so a click on Logout looked like nothing happened.
 */
export function useSignOut(): UseSignOutResult {
  const t = useTranslations("appShell");
  const toast = useToast();
  const [signOutMutation] = useMutation(SignOutDocument);
  // It stays true after the request succeeds: the page is still there until the full load replaces it.
  const [signingOut, setSigningOut] = useState(false);
  useReportNavigationPending(signingOut);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutMutation();
      redirectToSignIn();
    } catch {
      setSigningOut(false);
      toast.error({ title: t("logoutFailed") });
    }
  }

  return { signOut, loading: signingOut };
}
