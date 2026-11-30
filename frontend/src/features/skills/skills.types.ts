import type { Mastery, SkillOptionsQuery, UserSkillsQuery } from "@/shared/graphql";

/** The mastery levels of the backend (`Mastery` enum). */
export type SkillMastery = Mastery;

/** The levels a user skill can have: every level but `NONE` (No mastery is for the skills of a CV only). */
export type UserSkillMastery = Exclude<SkillMastery, "NONE">;

/**
 * What the shared list needs from one skill: a user skill and a CV skill both have it. `id` is the id of the link
 * (user skill or CV skill), the one the backend uses to update and remove it.
 */
export interface SkillListItem {
  id: string;
  name: string;
  mastery: SkillMastery;
  category: { id: string; name: string };
}

/** The skills of one category, in the order the backend sent them. */
export interface SkillGroup<TSkill extends SkillListItem = SkillListItem> {
  categoryId: string;
  categoryName: string;
  skills: TSkill[];
}

/** One skill of a user, as the `UserSkills` query returns it. `id` is the user-skill link, `skillId` the catalog skill. */
export type UserSkillItem = UserSkillsQuery["userSkills"][number];

/** One skill of the catalog, as the `SkillOptions` query returns it: an option of the Add skill modal. */
export type SkillOptionItem = SkillOptionsQuery["skillOptions"][number];
