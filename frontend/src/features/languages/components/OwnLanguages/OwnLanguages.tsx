"use client";

import { useTranslations } from "next-intl";
import { PageState } from "@/shared/components";
import { useCurrentUser } from "@/shared/currentUser";
import { UserLanguages } from "../UserLanguages";
import styles from "./OwnLanguages.module.css";

/**
 * Content of the `/languages` page under its `PageHeader`: the languages of the signed-in user, who may always change them
 * (a user who is not verified gets the backend's message in the modal, PLAN D16). The id comes from `me`, which the
 * route preloads on the server (PLAN D6) together with the languages.
 */
export function OwnLanguages() {
  const t = useTranslations("languages.user.states");
  const { user, loading, retry } = useCurrentUser();

  return (
    <div className={styles.page}>
      {user ? (
        <UserLanguages userId={user.id} canEdit />
      ) : loading ? (
        <PageState kind="loading" labels={{ loading: t("loading") }} rows={3} />
      ) : (
        <PageState kind="error" labels={{ error: t("error"), retry: t("retry") }} onRetry={retry} />
      )}
    </div>
  );
}
