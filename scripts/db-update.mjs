// Brings a local checkout up to date after `git pull`: dependencies, Docker services, database migrations,
// Prisma client, backend/schema.gql and the frontend GraphQL types. Stops at the first step that fails.
// Safe to run again at any time: every step ends in the same state when nothing changed.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (!existsSync("backend/.env")) {
  console.error("backend/.env is missing. Copy backend/.env.example to backend/.env first.");
  process.exit(1);
}

const steps = [
  { name: "install dependencies", command: "pnpm install" },
  // `--wait` returns only when the database passes its health check.
  { name: "start Docker services", command: "docker compose up -d --wait" },
  // `migrate deploy` only applies the existing migrations. Unlike `migrate dev` it never asks questions
  // and never creates a new migration.
  {
    name: "apply database migrations",
    command: "pnpm --filter @cv-builder/backend exec prisma migrate deploy",
  },
  // Runs `prisma generate` too, so the Prisma client and schema.gql both come from the current schema.prisma.
  {
    name: "generate Prisma client and schema.gql",
    command: "pnpm --filter @cv-builder/backend schema:generate",
  },
  {
    name: "generate frontend GraphQL types",
    command: "pnpm --filter @cv-builder/frontend codegen",
  },
];

const run = (command) => spawnSync(command, { shell: true, stdio: "inherit" }).status ?? 1;

const results = [];
for (const [index, step] of steps.entries()) {
  console.log(`\n[${index + 1}/${steps.length}] ${step.name}\n`);
  const started = Date.now();
  const status = run(step.command);
  results.push({
    step: step.name,
    result: status === 0 ? "ok" : "FAILED",
    seconds: ((Date.now() - started) / 1000).toFixed(1),
  });
  if (status !== 0) break;
}

console.log();
console.table(results);
if (results.some((row) => row.result !== "ok")) process.exit(1);

// A changed schema.gql after a pull is normal when the pull brought a backend contract change: it is
// already committed. A change that is not committed means the local Prisma client did not match the branch.
const changed = spawnSync("git status --porcelain backend/schema.gql", {
  shell: true,
  encoding: "utf8",
}).stdout.trim();
if (changed) {
  console.warn(
    "\nbackend/schema.gql differs from the committed file. Do not commit it unless you changed the contract.",
  );
  console.warn("To undo: git restore backend/schema.gql");
}
console.log("\nDone. The local repository is up to date.");
