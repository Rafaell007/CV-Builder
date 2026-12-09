import type { ProjectSeed } from "../projects.data";

// Added to the projects of the normal seed, so 30 people can share a wider choice. Every project lasts
// more than a year, so a CV project can have its own dates inside it (D25).
export const DEMO_PROJECTS: ProjectSeed[] = [
  {
    name: "Insurance Claims Portal",
    domain: "Insurance",
    startDate: "2020-02-03",
    endDate: "2021-09-30",
    description:
      "Self-service portal where customers report a claim, upload photos and follow the status; a back office queue for the claim handlers.",
    skills: ["TypeScript", "Angular", "Node.js", "PostgreSQL", "Docker"],
  },
  {
    name: "Smart Home Control App",
    domain: "IoT",
    startDate: "2021-05-03",
    endDate: "2022-11-30",
    description:
      "Web app to control lights, heating and sensors from one place, with scenes, schedules and a live device status view.",
    skills: ["TypeScript", "React", "Redux", "Node.js", "Redis"],
  },
  {
    name: "Fitness Coaching Platform",
    domain: "Health & Fitness",
    startDate: "2022-03-01",
    endDate: "2023-08-31",
    description:
      "Platform where coaches build training plans and clients log workouts, with progress charts and weekly summaries.",
    skills: ["JavaScript", "Vue.js", "Express", "MongoDB", "Jest"],
  },
  {
    name: "Public Transport Planner",
    domain: "Transport",
    startDate: "2021-09-01",
    endDate: "2023-03-31",
    description:
      "Journey planner for a city: routes, live departures and disruption alerts, shared by the website and the information screens at stops.",
    skills: ["Java", "Spring Boot", "PostgreSQL", "React", "Kubernetes"],
  },
  {
    name: "HR Onboarding Suite",
    domain: "Human Resources",
    startDate: "2022-10-03",
    endDate: "2024-01-31",
    description:
      "Tool that guides new employees through documents, trainings and first-week tasks, with reminders for managers and HR.",
    skills: ["C#", "Angular", "SQL", "Docker", "Cypress"],
  },
  {
    name: "Smart City Open Data Hub",
    domain: "Public Sector",
    startDate: "2023-04-03",
    endDate: "2024-09-30",
    description:
      "Open data portal for a city office: datasets, a public API and dashboards on air quality, traffic and budget.",
    skills: ["Python", "Django", "PostgreSQL", "Terraform", "AWS", "GitHub Actions"],
  },
  {
    name: "Restaurant Ordering System",
    domain: "Food & Beverage",
    startDate: "2023-11-01",
    endDate: "2025-04-30",
    description:
      "Ordering and kitchen display system for a restaurant chain: table QR codes, split bills, stock alerts and daily sales reports.",
    skills: ["TypeScript", "Next.js", "NestJS", "Prisma", "PostgreSQL", "Playwright"],
  },
  {
    name: "Corporate Intranet Redesign",
    domain: "Corporate",
    startDate: "2024-02-05",
    endDate: "2025-06-30",
    description:
      "New intranet for a company of 4000 people: news, people search, internal tools and a design system shared by all teams.",
    skills: ["TypeScript", "React", "CSS", "GraphQL", "Vitest"],
  },
  {
    name: "Fraud Detection Dashboard",
    domain: "Finance",
    startDate: "2024-06-03",
    endDate: "2025-11-28",
    description:
      "Dashboard for analysts who review suspicious card transactions: rules, scores, case notes and a full audit trail.",
    skills: ["Python", "SQL", "React", "Docker", "Linux"],
  },
];
