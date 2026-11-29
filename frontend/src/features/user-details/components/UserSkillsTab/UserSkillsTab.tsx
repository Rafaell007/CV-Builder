"use client";

import { useSuspenseQuery } from "@apollo/client/react";
import { UserSkills } from "@/features/skills";
import { MeDocument } from "@/shared/graphql";
import { canEditProfile } from "../../utils";
import styles from "./UserSkillsTab.module.css";

export interface UserSkillsTabProps {
  /** The employee of the open User Details page, in lower case. It comes from the route, never from a form. */
  userId: string;
}

/**
 * Content of the Skills tab of a user: the skills list of `features/skills`. The owner or an Admin may change it,
 * anyone else sees a read-only list. `me` is preloaded on the server by the route layout (PLAN D6).
 */
export function UserSkillsTab({ userId }: UserSkillsTabProps) {
  const { data } = useSuspenseQuery(MeDocument);

  return (
    <div className={styles.tab}>
      <UserSkills userId={userId} canEdit={canEditProfile(data.me, userId)} />
    </div>
  );
}
