"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import {
  AddRemoveActions,
  LevelGroup,
  PageState,
  SelectionToolbar,
  type PageStateLabels,
} from "@/shared/components";
import { useSelectionFocus } from "@/shared/hooks";
import { useAddUserLanguage } from "../../useAddUserLanguage";
import { useRemoveUserLanguages } from "../../useRemoveUserLanguages";
import { useUpdateUserLanguage } from "../../useUpdateUserLanguage";
import { useUserLanguages } from "../../useUserLanguages";
import { AddUserLanguageModal } from "./AddUserLanguageModal";
import { LanguageItem } from "./LanguageItem";
import { RemoveLanguagesModal } from "./RemoveLanguagesModal";
import { UpdateUserLanguageModal } from "./UpdateUserLanguageModal";
import styles from "./UserLanguages.module.css";

export interface UserLanguagesProps {
  userId: string;
  /** The owner or an admin. False: a read-only list without buttons. The backend checks every change again. */
  canEdit: boolean;
}

/**
 * The languages of one user under the heading "Current languages" (PLAN S6.5, KAN-110): ADD LANGUAGE, REMOVE LANGUAGES
 * and the click on a language to change its proficiency. Used by the Languages page (own languages) and the Languages
 * tab of a user. All data, also the order of the list, comes from the backend.
 */
export function UserLanguages({ userId, canEdit }: UserLanguagesProps) {
  const t = useTranslations("languages.user");
  const tSelection = useTranslations("languages.selection");
  const { languages, loading, failed, retry } = useUserLanguages(userId);
  const assignedLanguageIds = useMemo(
    () => (languages ?? []).map((language) => language.languageId),
    [languages],
  );
  const adding = useAddUserLanguage(userId, assignedLanguageIds);
  const updating = useUpdateUserLanguage(languages);
  const removal = useRemoveUserLanguages(userId);
  const { addRef, removeRef, cancelRef } = useSelectionFocus(
    removal.selecting,
    languages?.length === 0,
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
    <div className={`${styles.block} ${removal.selecting ? styles.selecting : ""}`}>
      {languages === undefined ? (
        failed && !loading ? (
          <PageState kind="error" labels={labels} onRetry={retry} />
        ) : (
          <PageState kind="loading" labels={labels} rows={3} />
        )
      ) : languages.length === 0 ? (
        <PageState kind="empty" labels={labels} />
      ) : (
        <div className={styles.list}>
          <LevelGroup title={t("current")}>
            {languages.map((language) => (
              <li key={language.id}>
                <LanguageItem
                  language={language}
                  selecting={removal.selecting}
                  selected={removal.selectedIds.includes(language.id)}
                  onOpen={canEdit ? updating.open : undefined}
                  onToggle={canEdit ? removal.toggle : undefined}
                />
              </li>
            ))}
          </LevelGroup>
        </div>
      )}

      {canEdit && (
        <>
          {removal.selecting ? (
            <SelectionToolbar
              count={removal.count}
              removeLabel={tSelection("remove")}
              cancelLabel={tSelection("cancel")}
              onRemove={removal.askToRemove}
              onCancel={removal.cancel}
              cancelRef={cancelRef}
            />
          ) : (
            <AddRemoveActions
              addLabel={t("actions.add")}
              removeLabel={t("actions.remove")}
              onAdd={adding.open}
              onRemove={removal.start}
              addDisabled={languages === undefined || busy}
              removeDisabled={languages === undefined || languages.length === 0 || busy}
              addRef={addRef}
              removeRef={removeRef}
              stickyOnTablet
            />
          )}

          <AddUserLanguageModal adding={adding} />
          <UpdateUserLanguageModal updating={updating} />
          <RemoveLanguagesModal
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
