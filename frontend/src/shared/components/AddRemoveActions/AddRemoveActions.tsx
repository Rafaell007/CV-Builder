import type { Ref } from "react";
import { Button } from "../Button";
import { AddIcon, DeleteForeverIcon } from "../icons";
import styles from "./AddRemoveActions.module.css";

export interface AddRemoveActionsProps {
  /** Button texts, e.g. "Add skill" and "Remove skills". Callers pass translated texts. */
  addLabel: string;
  removeLabel: string;
  /** Opens the Add modal. */
  onAdd: () => void;
  /** Starts the selection mode. */
  onRemove: () => void;
  addDisabled: boolean;
  removeDisabled: boolean;
  /** The buttons, for `useSelectionFocus`, which gives them the focus back when the selection mode ends. */
  addRef: Ref<HTMLButtonElement>;
  removeRef: Ref<HTMLButtonElement>;
  /** On tablet the buttons stay at the bottom of the screen (Figma SKILLS › 768w). */
  stickyOnTablet?: boolean;
}

/** The ADD and REMOVE buttons under a list. In the selection mode the page shows `SelectionToolbar` in their place. */
export function AddRemoveActions({
  addLabel,
  removeLabel,
  onAdd,
  onRemove,
  addDisabled,
  removeDisabled,
  addRef,
  removeRef,
  stickyOnTablet = false,
}: AddRemoveActionsProps) {
  return (
    <div className={`${styles.actions} ${stickyOnTablet ? styles.sticky : ""}`}>
      <Button
        ref={addRef}
        variant="ghost"
        className={styles.action}
        onClick={onAdd}
        disabled={addDisabled}
      >
        <AddIcon />
        {addLabel}
      </Button>
      <Button
        ref={removeRef}
        variant="text"
        className={styles.action}
        onClick={onRemove}
        disabled={removeDisabled}
      >
        <DeleteForeverIcon />
        {removeLabel}
      </Button>
    </div>
  );
}
