import type { ApolloCache, InMemoryCache } from "@apollo/client";

// A cached CV preview for the tests of the hooks: every change of the languages has to drop it.

const FIELD = 'cvPreview({"cvId":"cv-1","locale":"en"})';

/** Puts a CV preview into the cache, next to what is there already. */
export function writeCvPreview(cache: ApolloCache): void {
  const { ROOT_QUERY, ...rest } = (cache as InMemoryCache).extract();
  (cache as InMemoryCache).restore({
    ...rest,
    ROOT_QUERY: { __typename: "Query", ...ROOT_QUERY, [FIELD]: { __typename: "CvPreview" } },
  });
}

/** True while the preview of `writeCvPreview` is in the cache. */
export function hasCvPreview(cache: ApolloCache): boolean {
  return FIELD in ((cache as InMemoryCache).extract().ROOT_QUERY ?? {});
}
