import type { ProjectSeed } from "../projects.data";

// Three projects for demos of the project list: one frontend project that ended in 2023, one fullstack project
// that ended in 2025 and one fullstack project that is still running. They are not in the pool the demo users
// sample from, so the CVs of the 30 demo users stay the same.
// Project `endDate` is required (page 27), so the running project ends in the future: 2027-12-31.
export const SHOWCASE_PROJECTS: ProjectSeed[] = [
  {
    name: "Customer Self-Service Portal",
    domain: "Insurance",
    startDate: "2022-03-01",
    endDate: "2023-09-30",
    description:
      "Frontend of a self-service portal for an insurance company: policies overview, claim forms with file upload and a status tracker, connected to the existing REST services.",
    skills: ["JavaScript", "React", "Redux", "HTML", "CSS", "REST", "Jest", "Teamwork"],
  },
  {
    name: "Fleet Maintenance Platform",
    domain: "Automotive",
    startDate: "2023-10-02",
    endDate: "2025-06-30",
    description:
      "Fullstack platform that plans the service of company vehicles: service calendar, parts inventory and reports, with a Next.js web app on a NestJS GraphQL API.",
    skills: [
      "TypeScript",
      "Next.js",
      "React",
      "NestJS",
      "Express",
      "GraphQL",
      "Node.js",
      "MongoDB",
    ],
  },
  {
    name: "Smart Warehouse Suite",
    domain: "Supply Chain",
    startDate: "2025-07-01",
    endDate: "2027-12-31",
    description:
      "Ongoing fullstack product for warehouse operators: stock levels, picking routes and live alerts, with a Next.js web app on a NestJS GraphQL API.",
    skills: [
      "TypeScript",
      "Next.js",
      "React",
      "NestJS",
      "Express",
      "GraphQL",
      "Node.js",
      "MongoDB",
    ],
  },
];
