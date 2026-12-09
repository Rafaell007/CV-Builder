import { Mastery } from "../../../src/generated/prisma/enums";

// The seed profiles are keyed by position name: the user's department, skills and project roles follow from it.
interface PositionProfile {
  department: string;
  // The skills a person in this position may have (names from catalogs.data.ts).
  skills: string[];
  // The first role is the usual one; the others appear for a more senior person.
  roles: string[];
  // `{project}` is replaced with the project name.
  responsibilities: string[];
  // Masteries that suit the position, so a skill list does not look random.
  masteries: Mastery[];
}

const ALL_LEVELS = [
  Mastery.BEGINNER,
  Mastery.ELEMENTARY,
  Mastery.INTERMEDIATE,
  Mastery.ADVANCED,
  Mastery.EXPERT,
];

type PositionName =
  | "Frontend Developer"
  | "Backend Developer"
  | "Fullstack Developer"
  | "QA Engineer"
  | "UI/UX Designer"
  | "DevOps Engineer"
  | "Project Manager"
  | "Business Analyst";

export const PROFILES: Record<PositionName, PositionProfile> = {
  "Frontend Developer": {
    department: "Engineering",
    skills: [
      "TypeScript",
      "JavaScript",
      "React",
      "Next.js",
      "Vue.js",
      "Angular",
      "HTML",
      "CSS",
      "Redux",
      "Jest",
      "Playwright",
    ],
    roles: ["Developer", "Tech Lead", "Team Lead"],
    responsibilities: [
      "Built and reviewed user interface components for the {project}.",
      "Moved the {project} screens to a shared component library and improved their accessibility.",
      "Implemented the main user flows of the {project} and covered them with unit tests.",
    ],
    masteries: ALL_LEVELS,
  },
  "Backend Developer": {
    department: "Engineering",
    skills: [
      "TypeScript",
      "Node.js",
      "NestJS",
      "Express",
      "GraphQL",
      "PostgreSQL",
      "Prisma",
      "Java",
      "Spring Boot",
      "Python",
      "Django",
      "MySQL",
      "MongoDB",
      "Redis",
      "Docker",
    ],
    roles: ["Developer", "Tech Lead", "Team Lead"],
    responsibilities: [
      "Designed and implemented the API of the {project}.",
      "Modelled the database of the {project} and tuned its slowest queries.",
      "Added background jobs and integrations with external services to the {project}.",
    ],
    masteries: ALL_LEVELS,
  },
  "Fullstack Developer": {
    department: "Engineering",
    skills: [
      "TypeScript",
      "JavaScript",
      "React",
      "Next.js",
      "Node.js",
      "NestJS",
      "GraphQL",
      "PostgreSQL",
      "MongoDB",
      "Docker",
      "Jest",
      "CSS",
    ],
    roles: ["Developer", "Tech Lead", "Team Lead"],
    responsibilities: [
      "Delivered features of the {project} from the database to the screen.",
      "Took part in the architecture of the {project} and built its first release.",
      "Connected the web client of the {project} to the new GraphQL API.",
    ],
    masteries: ALL_LEVELS,
  },
  "QA Engineer": {
    department: "Quality Assurance",
    skills: [
      "Playwright",
      "Cypress",
      "Selenium",
      "Jest",
      "Vitest",
      "JavaScript",
      "SQL",
      "Communication",
      "Teamwork",
    ],
    roles: ["QA Engineer", "Team Lead"],
    responsibilities: [
      "Wrote the test plan of the {project} and automated its regression suite.",
      "Ran exploratory tests on each release of the {project} and reported the defects.",
      "Set up end-to-end tests of the {project} in the build pipeline.",
    ],
    masteries: [Mastery.INTERMEDIATE, Mastery.ADVANCED, Mastery.EXPERT],
  },
  "UI/UX Designer": {
    department: "Design",
    skills: ["HTML", "CSS", "Communication", "Teamwork", "Problem Solving", "Time Management"],
    roles: ["UI/UX Designer", "Team Lead"],
    responsibilities: [
      "Ran user interviews and drew the main flows of the {project}.",
      "Designed the interface and the design tokens of the {project}.",
      "Tested prototypes of the {project} with users and handed the final screens to the developers.",
    ],
    masteries: [Mastery.INTERMEDIATE, Mastery.ADVANCED, Mastery.EXPERT],
  },
  "DevOps Engineer": {
    department: "Engineering",
    skills: ["Docker", "Kubernetes", "AWS", "GitHub Actions", "Terraform", "Linux", "Go", "Python"],
    roles: ["DevOps Engineer", "Tech Lead"],
    responsibilities: [
      "Built the build and deploy pipeline of the {project}.",
      "Described the infrastructure of the {project} as code and added monitoring and alerts.",
      "Moved the {project} to containers and made its releases repeatable.",
    ],
    masteries: [Mastery.INTERMEDIATE, Mastery.ADVANCED, Mastery.EXPERT],
  },
  "Project Manager": {
    department: "Product",
    skills: [
      "Leadership",
      "Communication",
      "Time Management",
      "Teamwork",
      "Problem Solving",
      "SQL",
    ],
    roles: ["Project Manager", "Team Lead"],
    responsibilities: [
      "Planned the releases of the {project} and kept the scope and budget under control.",
      "Led the team of the {project} and reported the progress to the client every week.",
      "Managed the risks and the dependencies between the teams of the {project}.",
    ],
    masteries: [Mastery.INTERMEDIATE, Mastery.ADVANCED, Mastery.EXPERT],
  },
  "Business Analyst": {
    department: "Product",
    skills: ["SQL", "Communication", "Problem Solving", "Teamwork", "Time Management", "Python"],
    roles: ["Business Analyst", "Team Lead"],
    responsibilities: [
      "Collected the requirements of the {project} and wrote the user stories.",
      "Mapped the business processes behind the {project} with the client.",
      "Checked the data and the reports of the {project} together with the product owner.",
    ],
    masteries: [Mastery.ELEMENTARY, Mastery.INTERMEDIATE, Mastery.ADVANCED],
  },
};

interface PersonSeed {
  firstName: string;
  lastName: string;
  position: PositionName;
  // A language name from LANGUAGES in catalogs.data.ts.
  native: string;
}

// 30 people. The order is part of the data: a person's random choices come from their index.
export const PEOPLE: PersonSeed[] = [
  {
    firstName: "Katarzyna",
    lastName: "Lewandowska",
    position: "Frontend Developer",
    native: "Polish",
  },
  { firstName: "Marek", lastName: "Zieliński", position: "Backend Developer", native: "Polish" },
  { firstName: "Oliver", lastName: "Bennett", position: "Fullstack Developer", native: "English" },
  { firstName: "Agnieszka", lastName: "Wójcik", position: "QA Engineer", native: "Polish" },
  { firstName: "Lukas", lastName: "Schneider", position: "DevOps Engineer", native: "German" },
  { firstName: "Zofia", lastName: "Kamińska", position: "UI/UX Designer", native: "Polish" },
  { firstName: "Mateusz", lastName: "Dąbrowski", position: "Frontend Developer", native: "Polish" },
  { firstName: "Camille", lastName: "Dubois", position: "Backend Developer", native: "French" },
  { firstName: "Tomasz", lastName: "Król", position: "Project Manager", native: "Polish" },
  { firstName: "Sofia", lastName: "Romano", position: "Business Analyst", native: "Italian" },
  { firstName: "Paweł", lastName: "Szymański", position: "Fullstack Developer", native: "Polish" },
  {
    firstName: "Olena",
    lastName: "Kovalenko",
    position: "Frontend Developer",
    native: "Ukrainian",
  },
  { firstName: "Natalia", lastName: "Woźniak", position: "QA Engineer", native: "Polish" },
  { firstName: "Diego", lastName: "Fernández", position: "Backend Developer", native: "Spanish" },
  { firstName: "Joanna", lastName: "Mazur", position: "UI/UX Designer", native: "Polish" },
  { firstName: "Emma", lastName: "Clarke", position: "Project Manager", native: "English" },
  { firstName: "Krzysztof", lastName: "Jankowski", position: "DevOps Engineer", native: "Polish" },
  { firstName: "Hana", lastName: "Novotná", position: "Fullstack Developer", native: "Czech" },
  { firstName: "Michał", lastName: "Kwiatkowski", position: "Backend Developer", native: "Polish" },
  { firstName: "Alina", lastName: "Petrova", position: "QA Engineer", native: "Russian" },
  { firstName: "Bartosz", lastName: "Kaczmarek", position: "Frontend Developer", native: "Polish" },
  { firstName: "Inês", lastName: "Carvalho", position: "UI/UX Designer", native: "Portuguese" },
  {
    firstName: "Magdalena",
    lastName: "Piotrowska",
    position: "Business Analyst",
    native: "Polish",
  },
  { firstName: "Jakub", lastName: "Grabowski", position: "Fullstack Developer", native: "Polish" },
  { firstName: "Yuki", lastName: "Tanaka", position: "Backend Developer", native: "Japanese" },
  { firstName: "Ewa", lastName: "Pawlak", position: "Project Manager", native: "Polish" },
  { firstName: "Adam", lastName: "Michalski", position: "Frontend Developer", native: "Polish" },
  { firstName: "Wei", lastName: "Zhang", position: "DevOps Engineer", native: "Chinese" },
  { firstName: "Karolina", lastName: "Sikora", position: "QA Engineer", native: "Polish" },
  { firstName: "Stefan", lastName: "Baumann", position: "Fullstack Developer", native: "German" },
];
