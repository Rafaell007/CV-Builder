import { InMemoryCache } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { evictCvPreview } from "./evictCvPreview";

describe("evictCvPreview", () => {
  it("drops the preview of every CV and locale and keeps the other answers", () => {
    const cache = new InMemoryCache();
    cache.restore({
      ROOT_QUERY: {
        __typename: "Query",
        'cvPreview({"cvId":"cv-1","locale":"en"})': { __typename: "CvPreview", cvId: "cv-1" },
        'cvPreview({"cvId":"cv-2","locale":"pl"})': { __typename: "CvPreview", cvId: "cv-2" },
        'userLanguages({"userId":"user-1"})': [],
      },
    });

    evictCvPreview(cache);

    expect(cache.extract().ROOT_QUERY).toEqual({
      __typename: "Query",
      'userLanguages({"userId":"user-1"})': [],
    });
  });
});
