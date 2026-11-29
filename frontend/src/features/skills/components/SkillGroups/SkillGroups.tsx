"use client";

import type { SkillGroup, SkillListItem } from "../../skills.types";
import styles from "./SkillGroups.module.css";
import { SkillItem } from "./SkillItem/SkillItem";

export interface SkillGroupsProps<TSkill extends SkillListItem> {
  groups: readonly SkillGroup<TSkill>[];
  /** Selection mode: a press on a skill chooses it instead of opening the Update skill modal. */
  selecting: boolean;
  selectedIds: readonly string[];
  /** Opens the Update skill modal. Leave out `onOpen` and `onToggle` for a read-only list (no buttons). */
  onOpen?: ((skill: TSkill) => void) | undefined;
  onToggle?: ((id: string) => void) | undefined;
}

/**
 * The skills under the names of their categories. Only categories that hold a skill are in `groups`. Used by the
 * Skills page, the Skills tab of a user and the Skills tab of a CV.
 */
export function SkillGroups<TSkill extends SkillListItem>({
  groups,
  selecting,
  selectedIds,
  onOpen,
  onToggle,
}: SkillGroupsProps<TSkill>) {
  return (
    <div className={styles.groups}>
      {groups.map((group) => (
        <section
          key={group.categoryId}
          className={styles.group}
          aria-labelledby={`category-${group.categoryId}`}
        >
          <h2 id={`category-${group.categoryId}`} className={styles.category}>
            {group.categoryName}
          </h2>
          <ul className={styles.skills}>
            {group.skills.map((skill) => (
              <li key={skill.id}>
                <SkillItem
                  skill={skill}
                  selecting={selecting}
                  selected={selectedIds.includes(skill.id)}
                  onOpen={onOpen}
                  onToggle={onToggle}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
