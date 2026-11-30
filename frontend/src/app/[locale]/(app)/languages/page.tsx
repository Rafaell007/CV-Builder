import { useTranslations } from "next-intl";
import { connection } from "next/server";
import { OwnLanguages } from "@/features/languages";
import { PrefetchQuery, query } from "@/shared/apollo/server";
import { PageHeader } from "@/shared/components/PageHeader";
import { MeDocument, UserLanguagesDocument } from "@/shared/graphql";

// A navigation to this page waits for its data and keeps the old page meanwhile, instead of showing a loading state
// that React keeps for at least 300 ms (see the (app) layout).
// https://nextjs.org/docs/messages/blocking-prerender-dynamic
export const instant = false;

// The languages are read by user id, so the server asks `me` first. Without an answer (a failed request) the page
// renders without the preload: `OwnLanguages` sends the requests again in the browser and shows its own error state.
async function PrefetchedOwnLanguages() {
  await connection();
  const { data } = await query({ query: MeDocument, errorPolicy: "all" });
  const userId = data?.me?.id;

  if (!userId) return <OwnLanguages />;
  return (
    <PrefetchQuery query={UserLanguagesDocument} variables={{ userId }}>
      <OwnLanguages />
    </PrefetchQuery>
  );
}

export default function LanguagesPage() {
  const t = useTranslations();
  const title = t("appShell.nav.languages");

  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[{ label: title }]}
        breadcrumbsLabel={t("common.breadcrumbs")}
      />
      {/* Rendered on the server per request (PLAN D6), inside the <Suspense> of the (app) layout: the user and their
          languages are in the Apollo cache before the list renders. */}
      <PrefetchQuery query={MeDocument}>
        <PrefetchedOwnLanguages />
      </PrefetchQuery>
    </>
  );
}
