import { UserSkillsTab } from "@/features/user-details";
import { PrefetchQuery } from "@/shared/apollo/server";
import { UserSkillsDocument } from "@/shared/graphql";

// The Skills tab (PLAN S6.4). `../layout.tsx` preloads the signed-in user and this user; this page also has the skills
// in the Apollo cache before the tab renders, per request (PLAN D6). It renders inside the one `<Suspense>` of the
// (app) layout, and a navigation to it waits instead of showing a loading state of its own (see `../layout.tsx`).
// https://nextjs.org/docs/messages/blocking-prerender-dynamic
export const instant = false;

export default async function UserSkillsPage({
  params,
}: PageProps<"/[locale]/users/[userId]/skills">) {
  // Lower case, as `me.id` is: the backend accepts a UUID in any letter case, the Apollo cache has one entry per id.
  const userId = (await params).userId.toLowerCase();

  return (
    <PrefetchQuery query={UserSkillsDocument} variables={{ userId }}>
      <UserSkillsTab userId={userId} />
    </PrefetchQuery>
  );
}
