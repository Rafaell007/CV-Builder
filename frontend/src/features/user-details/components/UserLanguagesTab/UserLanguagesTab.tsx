"use client";

import { useSuspenseQuery } from "@apollo/client/react";
import { UserLanguages } from "@/features/languages";
import { MeDocument } from "@/shared/graphql";
import { canEditProfile } from "../../utils";
import styles from "./UserLanguagesTab.module.css";

export interface UserLanguagesTabProps {
  /** The employee of the open User Details page, in lower case. It comes from the route, never from a form. */
  userId: string;
}

/**
 * Content of the Languages tab of a user: the languages list of `features/languages`. The owner or an Admin may change
 * it, anyone else sees a read-only list. `me` is preloaded on the server by the route layout (PLAN D6).
 */
export function UserLanguagesTab({ userId }: UserLanguagesTabProps) {
  const { data } = useSuspenseQuery(MeDocument);

  return (
    <div className={styles.tab}>
      <UserLanguages userId={userId} canEdit={canEditProfile(data.me, userId)} />
    </div>
  );
}
