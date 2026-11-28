import type { MockLink } from "@apollo/client/testing";
import {
  AddUserSkillDocument,
  RemoveUserSkillsDocument,
  SkillOptionsDocument,
  UpdateUserSkillDocument,
  UserSkillsDocument,
} from "@/shared/graphql";
import type { SkillOptionItem, UserSkillItem, UserSkillMastery } from "./skills.types";

// Mock data for tests and stories of the user skills. The pages never use it: all skills come from the backend.

export const USER_ID = "user-1";

/** One skill of the user; pass the fields that matter for the test. */
export function userSkill(overrides: Partial<UserSkillItem> = {}): UserSkillItem {
  return {
    __typename: "UserSkill",
    id: "link-1",
    userId: USER_ID,
    skillId: "skill-1",
    name: "TypeScript",
    mastery: "ADVANCED",
    category: { __typename: "SkillCategory", id: "category-1", name: "Programming languages" },
    ...overrides,
  };
}

/** One skill of the catalog, an option of the Add skill modal. */
export function skillOption(overrides: Partial<SkillOptionItem> = {}): SkillOptionItem {
  return {
    __typename: "Skill",
    id: "skill-9",
    name: "Docker",
    category: { __typename: "SkillCategory", id: "category-3", name: "DevOps" },
    ...overrides,
  };
}

/** A user with two categories, in the order the backend sends them (category name, then skill name). */
export const sampleUserSkills: UserSkillItem[] = [
  userSkill({ id: "link-1", skillId: "skill-1", name: "JavaScript", mastery: "EXPERT" }),
  userSkill({ id: "link-2", skillId: "skill-2", name: "TypeScript", mastery: "ADVANCED" }),
  userSkill({
    id: "link-3",
    skillId: "skill-3",
    name: "React",
    mastery: "INTERMEDIATE",
    category: { __typename: "SkillCategory", id: "category-2", name: "Frontend" },
  }),
];

/** The catalog: one skill the sample user has (TypeScript) and two they do not. */
export const sampleSkillOptions: SkillOptionItem[] = [
  skillOption({ id: "skill-9", name: "Docker" }),
  skillOption({
    id: "skill-2",
    name: "TypeScript",
    category: { __typename: "SkillCategory", id: "category-1", name: "Programming languages" },
  }),
  skillOption({
    id: "skill-8",
    name: "Vue",
    category: { __typename: "SkillCategory", id: "category-2", name: "Frontend" },
  }),
];

/** A GraphQL error answer with a code and an optional backend `reason`. */
const refused = (code: string, reason?: string) => ({
  errors: [{ message: code, extensions: { code, ...(reason && { reason }) } }],
});

/** MockedProvider response of the `UserSkills` query. */
export const userSkillsMock = (
  skills: UserSkillItem[] = sampleUserSkills,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: UserSkillsDocument, variables: { userId } },
  result: { data: { userSkills: skills } },
});

/** The `UserSkills` query fails like a network error. */
export const userSkillsNetworkErrorMock = (userId = USER_ID): MockLink.MockedResponse => ({
  request: { query: UserSkillsDocument, variables: { userId } },
  error: new Error("Failed to fetch"),
});

/** MockedProvider response of the `SkillOptions` query. */
export const skillOptionsMock = (
  options: SkillOptionItem[] = sampleSkillOptions,
): MockLink.MockedResponse => ({
  request: { query: SkillOptionsDocument },
  result: { data: { skillOptions: options } },
});

/** The `SkillOptions` query fails like a network error. */
export const skillOptionsNetworkErrorMock = (): MockLink.MockedResponse => ({
  request: { query: SkillOptionsDocument },
  error: new Error("Failed to fetch"),
});

const addInput = (skillId: string, mastery: UserSkillMastery, userId: string) => ({
  input: { userId, skillId, mastery },
});

/** MockedProvider response of `addUserSkill`: the new link of the user. */
export const addUserSkillMock = (
  option: SkillOptionItem,
  mastery: UserSkillMastery,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserSkillDocument, variables: addInput(option.id, mastery, userId) },
  result: {
    data: {
      addUserSkill: userSkill({
        id: "link-new",
        userId,
        skillId: option.id,
        name: option.name,
        mastery,
        category: option.category,
      }),
    },
  },
});

/** `addUserSkill` refused with a GraphQL error code and an optional `reason`. */
export const addUserSkillRefusedMock = (
  skillId: string,
  mastery: UserSkillMastery,
  code: string,
  reason?: string,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserSkillDocument, variables: addInput(skillId, mastery, userId) },
  result: refused(code, reason),
});

/** `addUserSkill` that fails before the backend answers. */
export const addUserSkillNetworkErrorMock = (
  skillId: string,
  mastery: UserSkillMastery,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserSkillDocument, variables: addInput(skillId, mastery, userId) },
  error: new Error("Failed to fetch"),
});

/** MockedProvider response of `updateUserSkill`: the skill with its new mastery. */
export const updateUserSkillMock = (
  skill: UserSkillItem,
  mastery: UserSkillMastery,
): MockLink.MockedResponse => ({
  request: { query: UpdateUserSkillDocument, variables: { input: { id: skill.id, mastery } } },
  result: { data: { updateUserSkill: { ...skill, mastery } } },
});

/** `updateUserSkill` refused with a GraphQL error code and an optional `reason`. */
export const updateUserSkillRefusedMock = (
  id: string,
  mastery: UserSkillMastery,
  code: string,
  reason?: string,
): MockLink.MockedResponse => ({
  request: { query: UpdateUserSkillDocument, variables: { input: { id, mastery } } },
  result: refused(code, reason),
});

/** MockedProvider response of `removeUserSkills` for these link ids. */
export const removeUserSkillsMock = (ids: string[], userId = USER_ID): MockLink.MockedResponse => ({
  request: { query: RemoveUserSkillsDocument, variables: { input: { userId, ids } } },
  result: { data: { removeUserSkills: true } },
});

/** `removeUserSkills` refused with a GraphQL error code and an optional `reason`. */
export const removeUserSkillsRefusedMock = (
  ids: string[],
  code: string,
  reason?: string,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: RemoveUserSkillsDocument, variables: { input: { userId, ids } } },
  result: refused(code, reason),
});
