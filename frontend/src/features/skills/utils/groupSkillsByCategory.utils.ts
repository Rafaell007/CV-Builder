import type { SkillGroup, SkillListItem } from "../skills.types";

/**
 * Groups the skills by category for the page. The backend already orders them by category name, then skill name,
 * so the groups and the skills inside them keep the order of the list. A category without skills never appears,
 * because a group is made only from a skill (user skills AC-3, CV skills AC-11).
 */
export function groupSkillsByCategory<TSkill extends SkillListItem>(
  skills: readonly TSkill[],
): SkillGroup<TSkill>[] {
  const groups = new Map<string, SkillGroup<TSkill>>();
  for (const skill of skills) {
    const group = groups.get(skill.category.id);
    if (group) {
      group.skills.push(skill);
    } else {
      groups.set(skill.category.id, {
        categoryId: skill.category.id,
        categoryName: skill.category.name,
        skills: [skill],
      });
    }
  }
  return [...groups.values()];
}
