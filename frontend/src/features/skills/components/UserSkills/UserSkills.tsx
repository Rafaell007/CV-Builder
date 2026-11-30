"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import {
  AddIcon,
  Button,
  DeleteForeverIcon,
  PageState,
  SelectionToolbar,
  type PageStateLabels,
} from "@/shared/components";
import { useAddUserSkill } from "../../useAddUserSkill";
import { useRemoveUserSkills } from "../../useRemoveUserSkills";
import { useSelectionFocus } from "../../useSelectionFocus";
import { useUpdateUserSkill } from "../../useUpdateUserSkill";
import { useUserSkills } from "../../useUserSkills";
import { groupSkillsByCategory } from "../../utils";
import { RemoveSkillsModal } from "../RemoveSkillsModal";
import { SkillGroups } from "../SkillGroups";
import { AddUserSkillModal } from "./AddUserSkillModal";
import { UpdateUserSkillModal } from "./UpdateUserSkillModal";
import styles from "./UserSkills.module.css";

export interface UserSkillsProps {
  userId: string;
  /** The owner or an admin. False: a read-only list without buttons. The backend checks every change again. */
  canEdit: boolean;
}

/**
 * The skills of one user, grouped by category (PLAN S6.4, KAN-108): ADD SKILL, REMOVE SKILLS and the click on a skill
 * to change its mastery. Used by the Skills page (own skills) and the Skills tab of a user. All data comes from the
 * backend.
 */
export function UserSkills({ userId, canEdit }: UserSkillsProps) {
  const t = useTranslations("skills.user");
  const tSelection = useTranslations("skills.selection");
  const { skills, loading, failed, retry } = useUserSkills(userId);
  const assignedSkillIds = useMemo(() => (skills ?? []).map((skill) => skill.skillId), [skills]);
  const groups = useMemo(() => groupSkillsByCategory(skills ?? []), [skills]);
  const adding = useAddUserSkill(userId, assignedSkillIds);
  const updating = useUpdateUserSkill(skills);
  const removal = useRemoveUserSkills(userId);
  const { addRef, removeRef, cancelRef } = useSelectionFocus(
    removal.selecting,
    skills?.length === 0,
  );

  const labels: PageStateLabels = {
    loading: t("states.loading"),
    empty: t("states.empty"),
    noResults: t("states.empty"),
    error: t("states.error"),
    retry: t("states.retry"),
  };
  const busy = adding.pending || updating.pending || removal.pending;

  return (
    <div className={styles.block}>
      {skills === undefined ? (
        failed && !loading ? (
          <PageState kind="error" labels={labels} onRetry={retry} />
        ) : (
          <PageState kind="loading" labels={labels} rows={3} />
        )
      ) : skills.length === 0 ? (
        <PageState kind="empty" labels={labels} />
      ) : (
        <div className={styles.list}>
          <SkillGroups
            groups={groups}
            selecting={removal.selecting}
            selectedIds={removal.selectedIds}
            onOpen={canEdit ? updating.open : undefined}
            onToggle={canEdit ? removal.toggle : undefined}
          />
        </div>
      )}

      {canEdit && (
        <>
          {removal.selecting ? (
            <SelectionToolbar
              count={removal.count}
              removeLabel={tSelection("delete")}
              cancelLabel={tSelection("cancel")}
              onRemove={removal.askToRemove}
              onCancel={removal.cancel}
              cancelRef={cancelRef}
            />
          ) : (
            <div className={styles.actions}>
              <Button
                ref={addRef}
                variant="ghost"
                className={styles.action}
                onClick={adding.open}
                disabled={skills === undefined || busy}
              >
                <AddIcon />
                {t("actions.add")}
              </Button>
              <Button
                ref={removeRef}
                variant="text"
                className={styles.action}
                onClick={removal.start}
                disabled={skills === undefined || skills.length === 0 || busy}
              >
                <DeleteForeverIcon />
                {t("actions.remove")}
              </Button>
            </div>
          )}

          <AddUserSkillModal adding={adding} />
          <UpdateUserSkillModal updating={updating} />
          <RemoveSkillsModal
            open={removal.confirming}
            count={removal.count}
            pending={removal.pending}
            onConfirm={() => void removal.confirm()}
            onCancel={removal.closeConfirm}
          />
        </>
      )}
    </div>
  );
}
