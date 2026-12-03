import { Mastery, Proficiency, Role } from "../../../src/generated/prisma/enums";
import { LANGUAGES } from "../catalogs.data";
import type { CvSeed } from "../cvs.data";
import { PROJECTS, type ProjectSeed } from "../projects.data";
import type { UserSeed } from "../users.data";
import { DEMO_PROJECTS } from "./demo-projects.data";
import { PEOPLE, PROFILES } from "./demo-people.data";
import { Rng } from "./rng";

export const DEMO_EMAIL_DOMAIN = "example.com";

// 2 to 6 of each, for every person.
const MIN_ITEMS = 2;
const MAX_ITEMS = 6;

const EDUCATIONS = [
  "BSc Computer Science, Warsaw University of Technology",
  "MSc Software Engineering, AGH University of Krakow",
  "BSc Information Technology, Wroclaw University of Science and Technology",
  "MSc Computer Science, University of Warsaw",
  "BA Interactive Design, SWPS University",
  "MSc Management and Engineering, Gdansk University of Technology",
  "BSc Applied Computer Science, Poznan University of Technology",
  "MSc Data Science, Jagiellonian University",
];

const NON_NATIVE_PROFICIENCIES = [
  Proficiency.A1,
  Proficiency.A2,
  Proficiency.B1,
  Proficiency.B2,
  Proficiency.C1,
];
const ENGLISH_PROFICIENCIES = [Proficiency.B1, Proficiency.B2, Proficiency.C1, Proficiency.C2];

export const ALL_PROJECTS: ProjectSeed[] = [...PROJECTS, ...DEMO_PROJECTS];

const DAY_MS = 86_400_000;
const toDay = (iso: string): number => Math.floor(Date.parse(iso) / DAY_MS);
const toIso = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);

// "Łukasz Król" -> "lukasz.krol@example.com": drop accents, and the letters NFD does not split.
function emailOf(firstName: string, lastName: string): string {
  const ascii = (text: string): string =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/ł/gi, "l")
      .toLowerCase();
  return `${ascii(firstName)}.${ascii(lastName)}@${DEMO_EMAIL_DOMAIN}`;
}

function buildUser(index: number): { user: UserSeed; cv: CvSeed } {
  const person = PEOPLE[index]!;
  const profile = PROFILES[person.position]!;
  const rng = new Rng(index * 7919 + 1);
  const email = emailOf(person.firstName, person.lastName);

  const skills = rng
    .sample(profile.skills, rng.int(MIN_ITEMS, MAX_ITEMS))
    .map((skill): [string, Mastery] => [skill, rng.pick(profile.masteries)]);

  const languageNames = [person.native];
  if (person.native !== "English") languageNames.push("English");
  const otherLanguages = LANGUAGES.map(({ name }) => name).filter(
    (name) => !languageNames.includes(name),
  );
  languageNames.push(
    ...rng.sample(otherLanguages, rng.int(MIN_ITEMS, MAX_ITEMS) - languageNames.length),
  );
  const languages = languageNames.map((name): [string, Proficiency] => [
    name,
    name === person.native
      ? Proficiency.NATIVE
      : name === "English"
        ? rng.pick(ENGLISH_PROFICIENCIES)
        : rng.pick(NON_NATIVE_PROFICIENCIES),
  ]);

  const projects = rng.sample(ALL_PROJECTS, rng.int(MIN_ITEMS, MAX_ITEMS)).map((project) => {
    const first = toDay(project.startDate);
    const last = toDay(project.endDate);
    const length = last - first;
    // Starts in the first 30 % of the project and ends in the last 20 %: always inside the project dates (D25).
    const startDay = first + rng.int(0, Math.floor(length * 0.3));
    const endDay = last - rng.int(0, Math.floor(length * 0.2));
    const senior = rng.next() < 0.25;
    return {
      project: project.name,
      startDate: toIso(startDay),
      endDate: toIso(endDay),
      responsibilities: rng.pick(profile.responsibilities).replace("{project}", project.name),
      roles: senior ? [profile.roles[0]!, rng.pick(profile.roles.slice(1))] : [profile.roles[0]!],
    };
  });

  const years = rng.int(2, 12);
  return {
    user: {
      email,
      role: Role.USER,
      firstName: person.firstName,
      lastName: person.lastName,
      department: profile.department,
      position: person.position,
      skills,
      languages,
    },
    cv: {
      ownerEmail: email,
      name: person.position,
      education: rng.pick(EDUCATIONS),
      description: `${person.position} with ${years} years of experience in ${projects.length} projects, from ${projects[0]!.project} to ${projects[projects.length - 1]!.project}. Works well in a team and likes to explain the reasons behind a decision.`,
      skills: skills.map(([name]) => name),
      projects,
    },
  };
}

const BUILT = PEOPLE.map((_person, index) => buildUser(index));
export const DEMO_USERS: UserSeed[] = BUILT.map(({ user }) => user);
export const DEMO_CVS: CvSeed[] = BUILT.map(({ cv }) => cv);
