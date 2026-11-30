import { CombinedGraphQLErrors } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { readUserSkillFailure } from "./readUserSkillFailure";

function graphQLError(code: string, reason?: string) {
  return new CombinedGraphQLErrors({
    errors: [{ message: code, extensions: { code, ...(reason && { reason }) } }],
  });
}

describe("readUserSkillFailure", () => {
  it.each([
    [graphQLError("NOT_FOUND"), "notFound"],
    [graphQLError("FORBIDDEN"), "forbidden"],
    [graphQLError("FORBIDDEN", "EMAIL_NOT_VERIFIED"), "notVerified"],
    [graphQLError("CONFLICT"), "conflict"],
    [graphQLError("CONFLICT", "CONCURRENT_CHANGE"), "concurrentChange"],
    [graphQLError("BAD_USER_INPUT"), "invalid"],
    [graphQLError("INTERNAL_SERVER_ERROR"), "failed"],
    [new Error("Failed to fetch"), "failed"],
  ])("reads %o as %s", (error, expected) => {
    expect(readUserSkillFailure(error)).toBe(expected);
  });
});
