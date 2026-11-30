import { EMAIL_NOT_VERIFIED_REASON, readFailure } from "@/shared/failures";
import { CONCURRENT_CHANGE_REASON } from "@/shared/userProfile";

/**
 * Why a change of the skills or languages of a user failed, with one text each:
 * - `notFound`: the user, or the item, is gone.
 * - `forbidden`: neither the owner nor an admin. `notVerified`: the email is not verified yet (D16).
 * - `conflict`: the user has the item already. `concurrentChange`: another request changed the user at the same
 *   moment; nothing was saved, so the user can try again.
 * - `invalid`: the backend refused a value (an item that left the catalog).
 * - `failed`: anything else (network, server).
 */
export type UserItemFailure =
  "notFound" | "forbidden" | "notVerified" | "conflict" | "concurrentChange" | "invalid" | "failed";

/** Reads the failure of a request that adds, updates or removes the skills or languages of a user. */
export function readUserItemFailure(error: unknown): UserItemFailure {
  const { kind, reason } = readFailure(error);
  if (kind === "forbidden")
    return reason === EMAIL_NOT_VERIFIED_REASON ? "notVerified" : "forbidden";
  if (kind === "conflict")
    return reason === CONCURRENT_CHANGE_REASON ? "concurrentChange" : "conflict";
  if (kind === "notFound" || kind === "invalid") return kind;
  return "failed";
}
