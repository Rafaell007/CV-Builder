"use client";

import { useEffect, useState } from "react";

/**
 * The selection mode of a list and its confirmation step, without any request (the caller sends it).
 * The REMOVE button calls `start`. An item is chosen by the id of its link (e.g. user skill), the id the backend uses
 * to remove it, not by its name. `cancel` (CANCEL, Escape) leaves the mode and clears the choice, and sends nothing.
 * `askToRemove` opens the confirmation when something is chosen; `closeConfirm` closes it and keeps the choice.
 */
export function useSelectionMode() {
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  function start() {
    setSelectedIds([]);
    setSelecting(true);
  }

  function cancel() {
    setSelecting(false);
    setSelectedIds([]);
    setConfirming(false);
  }

  function toggle(id: string) {
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
  }

  function askToRemove() {
    if (selectedIds.length > 0) setConfirming(true);
  }

  // Escape leaves the selection mode. While the confirmation is open, Escape belongs to the modal.
  useEffect(() => {
    if (!selecting || confirming) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setSelecting(false);
      setSelectedIds([]);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selecting, confirming]);

  return {
    selecting,
    selectedIds,
    count: selectedIds.length,
    confirming,
    start,
    cancel,
    toggle,
    askToRemove,
    closeConfirm: () => setConfirming(false),
  };
}

export type UseSelectionModeResult = ReturnType<typeof useSelectionMode>;
