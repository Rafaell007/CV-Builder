import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AppShell } from "@/features/app-shell";
import { PageSkeleton } from "@/shared/components/PageSkeleton";
import { RestoreFocus } from "@/shared/navigationFocus";

// Protected routes: the sidebar by role and the page next to it. The proxy checks the session first (PLAN D9).
// One <Suspense> around every page: a page that renders per request (PLAN D6, `PrefetchQuery`) waits inside it. On a
// full load the server streams the page into it, and the fallback is the frame of a list page (header, toolbar, table
// header, rows), so the page does not jump when it arrives. On a client navigation React keeps the old page until the
// new one is ready (about 50 ms measured, KAN-172); a boundary inside the page would show its loading state first,
// and React keeps a loading state for at least 300 ms. Static pages are not affected.
// RestoreFocus keeps the keyboard focus on the page when a client navigation hides the link that had it (see its README).
export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  const t = useTranslations("common");

  return (
    <AppShell>
      <RestoreFocus />
      <Suspense fallback={<PageSkeleton label={t("loading")} />}>{children}</Suspense>
    </AppShell>
  );
}
