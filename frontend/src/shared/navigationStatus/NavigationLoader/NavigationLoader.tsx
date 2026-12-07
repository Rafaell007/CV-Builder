"use client";

import { Loader } from "@/shared/components/Loader";
import { useNavigationPending } from "../useNavigationPending";
import { useShowAfterDelay } from "../useShowAfterDelay";
import { NAVIGATION_LOADER_DELAY_MS } from "./navigationLoader.constants";
import styles from "./NavigationLoader.module.css";

export interface NavigationLoaderProps {
  /** Accessible name of the loader, translated by the caller. */
  label: string;
}

/**
 * The loader of Figma, in the middle of the screen over the dimmed page, while a link or a row click waits for its
 * page. Next.js keeps the old page until the new one is ready, so without it a click looks like nothing happened.
 * The root layout renders it once, so the signed-in pages and the sign-in pages both have it.
 */
export function NavigationLoader({ label }: NavigationLoaderProps) {
  const visible = useShowAfterDelay(useNavigationPending(), NAVIGATION_LOADER_DELAY_MS);

  if (!visible) return null;

  return (
    <div className={styles.overlay}>
      <Loader label={label} />
    </div>
  );
}
