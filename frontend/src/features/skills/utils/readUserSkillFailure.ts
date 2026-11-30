import { readFailure } from "@/shared/failures";
import { CONCURRENT_CHANGE_REASON } from "@/shared/userProfile";
import { EMAIL_NOT_VERIFIED_REASON } from "../skills.constants";

/**
 * Why a change of user skills failed, with one text each:
 * - `notFound`: the user, or a skill link, is gone.
 * - `forbidden`: neither the owner nor an admin. `notVerified`: the email is not verified yet (D16).
 * - `conflict`: the user has the skill already. `concurrentChange`: another request changed the user at the same
 *   moment; nothing was saved, so the user can try again.
 * - `invalid`: the backend refused a value (a skill that left the catalog).
 * - `failed`: anything else (network, server).
 */
export type UserSkillFailure =
  "notFound" | "forbidden" | "notVerified" | "conflict" | "concurrentChange" | "invalid" | "failed";

/** Reads the failure of `addUserSkill`, `updateUserSkill` or `removeUserSkills`. */
export function readUserSkillFailure(error: unknown): UserSkillFailure {
  const { kind, reason } = readFailure(error);
  if (kind === "forbidden")
    return reason === EMAIL_NOT_VERIFIED_REASON ? "notVerified" : "forbidden";
  if (kind === "conflict")
    return reason === CONCURRENT_CHANGE_REASON ? "concurrentChange" : "conflict";
  if (kind === "notFound" || kind === "invalid") return kind;
  return "failed";
}
