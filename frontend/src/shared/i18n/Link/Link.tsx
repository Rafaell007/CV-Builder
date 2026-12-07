import type { ComponentProps } from "react";
import { NavigationPendingReporter } from "@/shared/navigationStatus";
import { Link as LocaleLink } from "../navigation";

/**
 * The locale-aware Next.js `Link`. It also tells the navigation status while it waits for its page, so the app shell
 * can show the loader (see `@/shared/navigationStatus`).
 */
export function Link({ children, ...props }: ComponentProps<typeof LocaleLink>) {
  return (
    <LocaleLink {...props}>
      {children}
      <NavigationPendingReporter />
    </LocaleLink>
  );
}
