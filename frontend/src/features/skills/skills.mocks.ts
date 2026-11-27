import type { SkillListItem } from "./skills.types";

// Mock data for tests and stories of the shared list. The pages never use it: all skills come from the backend.

/** A skill category as the backend returns it. */
export const skillCategory = (id: string, name: string) => ({ id, name });

/** One skill of the list; pass the fields that matter for the test. */
export function skillItem(overrides: Partial<SkillListItem> = {}): SkillListItem {
  return {
    id: "link-1",
    name: "TypeScript",
    mastery: "ADVANCED",
    category: skillCategory("category-1", "Programming languages"),
    ...overrides,
  };
}

/** Two categories, in the order the backend sends them (category name, then skill name). */
export const sampleSkillItems: SkillListItem[] = [
  skillItem({ id: "link-1", name: "JavaScript", mastery: "EXPERT" }),
  skillItem({ id: "link-2", name: "TypeScript", mastery: "ADVANCED" }),
  skillItem({
    id: "link-3",
    name: "React",
    mastery: "INTERMEDIATE",
    category: skillCategory("category-2", "Frontend"),
  }),
];
