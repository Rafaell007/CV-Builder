import type { ApolloCache } from "@apollo/client";

/**
 * Drops the cached CV previews: they show the languages of the CV owner, so they are old after every change of the
 * languages. A CV Preview page loads its preview again when it opens.
 */
export function evictCvPreview(cache: ApolloCache): void {
  cache.evict({ id: "ROOT_QUERY", fieldName: "cvPreview" });
  cache.gc();
}
