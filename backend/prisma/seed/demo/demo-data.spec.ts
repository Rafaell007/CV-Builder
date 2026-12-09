import { detectImageType } from "../../../src/modules/users/avatars/image-type.utils";
import {
  DEPARTMENTS,
  LANGUAGES,
  POSITIONS,
  PROJECT_ROLES,
  SKILL_CATEGORIES,
} from "../catalogs.data";
import { createAvatarPng } from "./avatar-image";
import { ALL_PROJECTS, DEMO_CVS, DEMO_USERS } from "./demo-users";
import type { ProjectSeed } from "../projects.data";
import { SHOWCASE_PROJECTS } from "./showcase-projects.data";

const skillNames = new Set(SKILL_CATEGORIES.flatMap((category) => category.skills));
const languageNames = new Set(LANGUAGES.map((language) => language.name));
const projectByName = new Map(ALL_PROJECTS.map((project) => [project.name, project]));

describe("demo seed data", () => {
  it("has 30 users with different emails", () => {
    expect(DEMO_USERS).toHaveLength(30);
    expect(new Set(DEMO_USERS.map((user) => user.email)).size).toBe(30);
  });

  it("has different project names, and only catalog skills in them", () => {
    expect(projectByName.size).toBe(ALL_PROJECTS.length);
    for (const project of ALL_PROJECTS) {
      expect(project.skills.filter((skill) => !skillNames.has(skill))).toEqual([]);
    }
  });

  it.each(DEMO_USERS.map((user) => [user.email, user] as const))(
    "%s has 2 to 6 skills and languages from the catalogs",
    (_email, user) => {
      expect(user.skills.length).toBeGreaterThanOrEqual(2);
      expect(user.skills.length).toBeLessThanOrEqual(6);
      expect(user.languages.length).toBeGreaterThanOrEqual(2);
      expect(user.languages.length).toBeLessThanOrEqual(6);
      expect(user.skills.every(([skill]) => skillNames.has(skill))).toBe(true);
      expect(user.languages.every(([language]) => languageNames.has(language))).toBe(true);
      expect(DEPARTMENTS).toContain(user.department);
      expect(POSITIONS).toContain(user.position);
    },
  );

  it.each(DEMO_CVS.map((cv) => [cv.ownerEmail, cv] as const))(
    "%s has 2 to 6 projects inside the project dates, and a CV with own skills only",
    (_email, cv) => {
      expect(cv.projects.length).toBeGreaterThanOrEqual(2);
      expect(cv.projects.length).toBeLessThanOrEqual(6);
      expect(new Set(cv.projects.map(({ project }) => project)).size).toBe(cv.projects.length);

      const owner = DEMO_USERS.find((user) => user.email === cv.ownerEmail);
      const ownedSkills = new Set(owner?.skills.map(([skill]) => skill));
      expect(cv.skills.every((skill) => ownedSkills.has(skill))).toBe(true);

      for (const cvProject of cv.projects) {
        const project = projectByName.get(cvProject.project)!;
        expect(cvProject.startDate >= project.startDate).toBe(true);
        expect(cvProject.endDate! >= cvProject.startDate).toBe(true);
        expect(cvProject.endDate! <= project.endDate).toBe(true);
        expect(cvProject.roles.every((role) => PROJECT_ROLES.includes(role))).toBe(true);
      }
    },
  );

  it("makes a PNG that the avatar upload would accept, the same for the same seed", () => {
    const png = createAvatarPng(1);

    expect(detectImageType(png)).toBe("image/png");
    expect(png.equals(createAvatarPng(1))).toBe(true);
    expect(png.equals(createAvatarPng(2))).toBe(false);
  });

  describe("showcase projects", () => {
    it("have names that no other seeded project has, and only catalog skills", () => {
      const names = [...ALL_PROJECTS, ...SHOWCASE_PROJECTS].map((project) => project.name);
      expect(new Set(names).size).toBe(names.length);
      for (const project of SHOWCASE_PROJECTS) {
        expect(project.skills.filter((skill) => !skillNames.has(skill))).toEqual([]);
        expect(project.startDate <= project.endDate).toBe(true);
      }
    });

    it("are one frontend project until 2023, one fullstack project until 2025 and one that is running", () => {
      const [frontend, finished, running] = SHOWCASE_PROJECTS as [
        ProjectSeed,
        ProjectSeed,
        ProjectSeed,
      ];
      expect(frontend.endDate.startsWith("2023")).toBe(true);
      expect(finished.endDate.startsWith("2025")).toBe(true);
      expect(running.endDate > new Date().toISOString().slice(0, 10)).toBe(true);
      expect(frontend.skills).toEqual(
        expect.arrayContaining(["REST", "Teamwork", "Redux", "HTML"]),
      );
      expect(running.skills).toEqual(expect.arrayContaining(["Next.js", "NestJS", "MongoDB"]));
    });
  });
});
