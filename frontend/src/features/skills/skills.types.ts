import type { Mastery } from "@/shared/graphql";

/** The mastery levels of the backend (`Mastery` enum). */
export type SkillMastery = Mastery;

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
