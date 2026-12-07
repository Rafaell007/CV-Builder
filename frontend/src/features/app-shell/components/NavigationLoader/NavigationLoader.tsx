"use client";

import { useTranslations } from "next-intl";
import { Loader } from "@/shared/components/Loader";
import { useNavigationPending } from "@/shared/navigationStatus";
import { useShowAfterDelay } from "../../hooks";
import { NAVIGATION_LOADER_DELAY_MS } from "./navigationLoader.constants";
import styles from "./NavigationLoader.module.css";

/**
 * The loader of Figma, in the middle of the screen over the dimmed page, while a link or a row click waits for its
 * page. Next.js keeps the old page until the new one is ready, so without it a click looks like nothing happened.
 */
export function NavigationLoader() {
  const t = useTranslations("appShell");
  const visible = useShowAfterDelay(useNavigationPending(), NAVIGATION_LOADER_DELAY_MS);

  if (!visible) return null;

  return (
    <div className={styles.overlay}>
      <Loader label={t("loading")} />
    </div>
  );
}
