// Starts a demo that behaves like a production deployment: Docker services, then a production build of the
// backend and the frontend, then both built apps. There is no watch mode, no hot reload and no Next.js
// development overlay with error details. Without Storybook. Ctrl+C stops both apps; Docker keeps running.
// Every output line gets the name of its host. Run `pnpm start-all` for development.
//
// The backend keeps the NODE_ENV of backend/.env on purpose: with NODE_ENV=production its auth cookies are
// HTTPS only, and the demo runs on http://localhost.
import { spawn, spawnSync } from "node:child_process";
import { createInterface } from "node:readline";

// Stops the script at the first command that fails.
function run(title, command) {
  console.log(`\n${title}...`);
  const result = spawnSync(command, { shell: true, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// `--wait` returns only when the services pass their health checks.
run("Starting Docker services", "docker compose up -d --wait");
// `prisma generate` first: the build needs the Prisma client and its enums in backend/src/generated/.
run("Generating the Prisma client", "pnpm --filter @cv-builder/backend db:generate");
run("Building the backend", "pnpm --filter @cv-builder/backend build");
run("Building the frontend", "pnpm --filter @cv-builder/frontend build");

const hosts = [
  {
    name: "backend",
    url: "http://localhost:4000/graphql",
    command: "pnpm --filter @cv-builder/backend start",
  },
  {
    name: "frontend",
    url: "http://localhost:3000",
    command: "pnpm --filter @cv-builder/frontend start",
  },
  // The slide show you open first. Its last slide opens the frontend.
  { name: "slides", url: "http://localhost:5000", command: "node demo/serve.mjs" },
];

const width = Math.max(...hosts.map((host) => host.name.length));
console.log("\nStarting the demo:");
hosts.forEach((host) => console.log(`  ${host.name.padEnd(width)}  ${host.url}`));
console.log("\nPress Ctrl+C to stop.\n");

const children = hosts.map((host) => {
  // FORCE_COLOR keeps the colors in the terminal although the output goes through a pipe.
  const child = spawn(host.command, {
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
  });
  const prefix = `[${host.name}]`.padEnd(width + 2);
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on("line", (line) => console.log(`${prefix} ${line}`));
  }
  child.on("close", (code) => {
    console.log(`${prefix} stopped (exit code ${code ?? "none"})`);
  });
  return child;
});

// Ctrl+C reaches the children too (same process group); this only waits for them and exits once all are done.
process.on("SIGINT", () => {});
await Promise.all(children.map((child) => new Promise((resolve) => child.on("close", resolve))));
process.exit(0);
