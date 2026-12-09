import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedCatalogs } from "./seed/catalogs";
import { seedCvs } from "./seed/cvs";
import { seedDemoAvatars } from "./seed/demo/avatars";
import { ALL_PROJECTS, DEMO_CVS, DEMO_USERS } from "./seed/demo/demo-users";
import { SHOWCASE_PROJECTS } from "./seed/demo/showcase-projects.data";
import { assertDemoSeedAllowed } from "./seed/guard";
import { seedProjects } from "./seed/projects";
import { seedUsers } from "./seed/users";

// Adds 30 demo people with skills, languages, avatars, projects and a CV each, and 3 showcase projects, on top of the catalogs.
// Not part of `db:seed`: the E2E specs count the rows of that seed.
async function main(): Promise<void> {
  // Runs outside Nest (Prisma CLI), so it builds the client like PrismaService and reads process.env itself.
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env.");
  }
  assertDemoSeedAllowed(connectionString, process.env);
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const catalogs = await seedCatalogs(db);
    const userIds = await seedUsers(db, catalogs, DEMO_USERS);
    const projectIds = await seedProjects(db, catalogs, [...ALL_PROJECTS, ...SHOWCASE_PROJECTS]);
    await seedCvs(db, catalogs, userIds, projectIds, DEMO_CVS);
    await seedDemoAvatars(db, userIds);
    console.log(
      `Seeded ${userIds.size} demo users with avatars, and ${projectIds.size} projects. Password of every account: see seed/credentials.ts.`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
