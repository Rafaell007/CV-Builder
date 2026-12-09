# CV Builder

Employees maintain their profile, skills and languages and build CVs from projects; admins manage users and the global skill and language catalogs. A Next.js frontend talks to a NestJS backend over GraphQL; data lives in PostgreSQL.

> **Status on 2026-12-03:** all 27 pages and the API behind them are merged into `development`. Open: the optional deploy (S8.4) and the demo preparation (S8.5). Progress, stack, decisions and coding rules: [PLAN.md](PLAN.md). Per-page requirements: [docs/](docs/README.md).

## Contents

1. [Implemented functionality](#implemented-functionality)
2. [Technologies and dependencies](#technologies-and-dependencies)
3. [Getting started](#getting-started)
4. [Tests and coverage](#tests-and-coverage)
5. [Project structure](#project-structure)
6. [Team and task distribution](#team-and-task-distribution)
7. [Architectural decisions](#architectural-decisions)
8. [Environment variables](#environment-variables)
9. [API documentation](#api-documentation)
10. [E2E tests](#e2e-tests)
11. [Workflow](#workflow)

## Implemented functionality

Employees keep their profile, skills and languages, and build CVs from the projects of a global catalog. Admins manage the users and the catalogs. All 27 pages of the requirements ([docs/](docs/README.md)) exist, in English and Polish, in a light and a dark theme.

Roles: a **User** works with their own data and sees other employees read-only. An **Admin** can also edit any employee, any CV, and the catalogs. The backend enforces this on every operation, so hiding a button is never the only protection.

| Area | What works | Pages |
|---|---|---|
| Authentication | Sign in, sign up with a mailed six-digit code, email verification, forgot and reset password (mailed link, single use), refresh of the session without a new sign-in, rate limit on the public operations | `/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Employees | List with search, sort and pages; profile with an avatar upload (PNG, JPG, JPEG or GIF, 5 MB at most); own and other employees' skills (grouped by category, with a mastery level) and languages (with a proficiency level); an admin creates, updates and deletes employees | `/users`, `/users/[userId]/profile`, `/skills`, `/languages`, `/users/[userId]/skills`, `/users/[userId]/languages` |
| Catalogs (admin) | Skills with categories, languages, departments, positions, projects with technologies and dates. An item that is in use cannot be deleted | `/admin/skills`, `/admin/languages`, `/admin/departments`, `/admin/positions`, `/admin/projects` |
| CVs | List with search, sort and pages; create, update and delete; details form; skills with a mastery level per CV; projects with dates and roles; preview with computed experience; PDF export in the language of the page; an admin sees the CVs of an employee in a tab | `/cvs`, `/cvs/[cvId]/details`, `/skills`, `/projects`, `/preview`, `/users/[userId]/cvs` |
| Settings | Theme (light, dark, device settings), language (English, Polish), change of password that ends the other sessions | `/settings` |
| System pages | Not found, no internet (RETRY), device error below 768 px | shown over any page |

The access rules per route are in [PLAN.md §6](PLAN.md). The page requirements are in [docs/pages/](docs/pages/). Behaviour the requirements leave open is decided in the [decision log](PLAN.md) (D1 to D40).

## Technologies and dependencies

| Area | Choice | Version |
|---|---|---|
| Monorepo | pnpm workspaces (`frontend`, `backend`, `e2e`) | pnpm 12, Node 24 |
| Frontend | Next.js App Router, React, TypeScript strict | Next.js 16, React 19 |
| UI | Radix UI primitives, CSS Modules, design tokens from Figma, light and dark themes | `radix-ui` 1 |
| Forms | React Hook Form + Zod, server field errors mapped onto the fields | Zod 4 |
| Language | next-intl, English and Polish, the language is in the URL | next-intl 4 |
| API client | Apollo Client with the Next.js integration, typed documents from GraphQL Code Generator | Apollo Client 4 |
| Backend | NestJS, TypeScript strict | NestJS 11 |
| API | GraphQL, code-first, Apollo Server; the generated `backend/schema.gql` is the contract | Apollo Server 5 |
| Database | PostgreSQL in Docker, Prisma with the `pg` driver adapter | PostgreSQL 17, Prisma 7 |
| Auth | argon2 password hashes, JWT access token and rotating refresh token in httpOnly cookies, `@nestjs/throttler` | |
| Mail | Nodemailer, Mailpit as the local inbox | |
| PDF | pdfmake, built on the backend from the same data as the preview | pdfmake 0.3 |
| Tests | Vitest + React Testing Library, Jest + Supertest, Playwright, Storybook stories run as tests | Vitest 5, Jest 30, Playwright 1.64, Storybook 10 |
| Quality | ESLint, Prettier, Husky, lint-staged, commitlint, GitHub Actions | |
| Hosting | Local with Docker for the demo. Vercel, Render and Neon are planned and optional (S8.4) | |

Reasons for each choice: [PLAN.md §2](PLAN.md). The exact versions are in the `package.json` of each workspace.

## Getting started

Requirements: Node.js 24 (see [.nvmrc](.nvmrc)) and pnpm 12 (pinned in `package.json`; `corepack enable` provides it).

```bash
docker compose up -d                                # PostgreSQL 17 + Mailpit
pnpm install
cp frontend/.env.example frontend/.env.local        # then adjust the values
cp backend/.env.example backend/.env
pnpm --filter @cv-builder/backend db:generate       # Prisma client; needs backend/.env
pnpm --filter @cv-builder/backend db:migrate
pnpm --filter @cv-builder/backend db:seed          # demo users and data, see Seed data below
pnpm dev
```

The backend needs the database running and `backend/.env` in place, or it will not start. Without `db:seed` the database has no users, so you cannot sign in; sign up creates a new unverified user instead. Run `db:generate` once after cloning and again after every change to `backend/prisma/schema.prisma`; typecheck, build and tests need the generated client.

- Frontend: http://localhost:3000
- Backend: http://localhost:4000 (GraphQL endpoint: http://localhost:4000/graphql)
- Mailpit inbox (catches all outgoing mail): http://localhost:8025

### Running one app

```bash
pnpm --filter @cv-builder/frontend dev
pnpm --filter @cv-builder/backend dev
```

### Database and migrations

PostgreSQL 17 and Mailpit run in Docker (`docker-compose.yml`). The database is `cv_builder` on `localhost:5432` (user and password `cv_builder`, local use only); the data lives in a Docker volume and survives restarts.

```bash
docker compose up -d      # start
docker compose down       # stop, keep the data
docker compose down -v    # stop and delete the data
```

Prisma scripts, run from the repository root with `pnpm --filter @cv-builder/backend <script>`:

| Script | What it does |
|---|---|
| `db:generate` | Generate the Prisma client into `backend/src/generated` (git-ignored) |
| `db:migrate` | Create and apply migrations from `prisma/schema.prisma` |
| `db:seed` | Fill the database with the demo data below. Safe to run again: existing rows are kept, nothing is duplicated. Refuses `NODE_ENV=production`, and refuses a database that is not on `localhost` or `127.0.0.1` unless its name ends in `_test` (override for a remote demo database: `SEED_ALLOW_REMOTE=1`). A remote database whose name ends in `_test` is seeded without the override, so do not name a shared database that way. The host in the address, `host` and `hostaddr` must all be local |
| `db:seed:demo` | Add 30 demo people on top of the catalogs, for demos: each has 2 to 6 skills, languages and projects, a CV and a generated PNG avatar (code in `backend/prisma/seed/demo/`). It also adds 3 showcase projects that no demo CV uses: a frontend project that ended in 2023, a fullstack project that ended in 2025 and a fullstack project that is still running (its end date is 2027-12-31, because the end date of a project is required). Emails look like `katarzyna.lewandowska@example.com`, the password is the seed password below. The data is the same on every run and safe to run again. Do not run it on the E2E database: the E2E specs count the rows of `db:seed`. Uses the same seed guard as `db:seed` (a remote demo database needs `SEED_ALLOW_REMOTE=1`) |
| `db:reset` | Drop the database, re-apply all migrations, then seed it. **Deletes all data**; asks for confirmation first. The seed guard runs first (`prisma/check-seed-target.ts`), so a production or remote database is refused before anything is dropped. `SEED_ALLOW_REMOTE=1` lifts the remote check here too |

The schema has 19 models (field lists and delete rules: [PLAN.md §7](PLAN.md)). `db:migrate` applies the two migrations in `backend/prisma/migrations`: `init` is generated by Prisma, `add_date_checks` is written by hand because Prisma cannot express CHECK constraints.

### Seed data and test users

`db:seed` (code in `backend/prisma/seed/`) creates 4 users, 6 departments, 8 positions, 7 skill categories with 41 skills, 12 languages, 8 project roles, 9 projects and 5 sample CVs with skills and projects. All users are verified. Use these accounts for local development and E2E tests; they are for local databases only.

| Email | Password | Role | Name |
|---|---|---|---|
| `admin@example.com` | `Password123!` | Admin | Ada Admin |
| `user1@example.com` | `Password123!` | User | Jan Kowalski (frontend, 2 CVs) |
| `user2@example.com` | `Password123!` | User | Anna Nowak (backend) |
| `user3@example.com` | `Password123!` | User | Piotr Wiśniewski (QA) |

The accounts and their password are defined in `backend/prisma/seed/credentials.ts`.

### Scripts

Run from the repository root; each runs in every workspace that defines it.

| Command | What it does |
|---|---|
| `pnpm dev` | Start frontend and backend in watch mode |
| `pnpm start-all` | Start Docker, then the backend, the frontend and Storybook together, with the output of each prefixed by its name. Ctrl+C stops the three apps; Docker keeps running |
| `pnpm start-demo` | Like `start-all`, but it mimics a production deployment: Docker, then a production build of the backend and the frontend, then both built apps (no Storybook, no watch mode, no Next.js error overlay). Ctrl+C stops both apps; Docker keeps running |
| `pnpm db-update` | After `git pull`: install dependencies, start Docker, apply new migrations, regenerate the Prisma client, `backend/schema.gql` and the frontend GraphQL types. Needs `backend/.env`. Stops at the first failing step |
| `pnpm build` | Production build of both apps |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, no emit (the frontend also generates Next.js route types) |
| `pnpm test` | Unit tests and the frontend's Storybook tests (backend integration tests: `pnpm --filter @cv-builder/backend test:int`) |
| `pnpm test-all` | Start Docker, then run the unit tests (with stories), the backend integration tests and the E2E tests one after the other. It stops at the first failure and ends with a table of the time per step |
| `pnpm test:e2e` | Playwright E2E tests against a freshly seeded database (see [E2E tests](#e2e-tests)) |
| `pnpm storybook` | Storybook at http://localhost:6006 (see [frontend/.storybook/README.md](frontend/.storybook/README.md)) |
| `pnpm format` · `pnpm format:check` | Format with Prettier, or only check |
| `pnpm --filter @cv-builder/backend schema:generate` | Regenerate `backend/schema.gql` from the code. Needs the database and `DATABASE_URL`. Run it after every change to a GraphQL type, then commit the file: CI fails when the committed file differs |
| `pnpm --filter @cv-builder/frontend codegen` | Generate typed GraphQL documents from `backend/schema.gql` into `frontend/src/shared/graphql/generated/` (git-ignored; `dev`, `build`, `typecheck` and `test` run it first) |

## Tests and coverage

| Kind | Tools | Run | Result on 2026-12-03 |
|---|---|---|---|
| Backend unit | Jest + `@nestjs/testing`, mocked `PrismaService` | `pnpm --filter @cv-builder/backend test` | 1006 tests in 91 files |
| Backend integration | Jest + Supertest, GraphQL over HTTP against a test database | `pnpm --filter @cv-builder/backend test:int` | 738 tests in 28 files |
| Frontend unit and component | Vitest + React Testing Library + user-event | `pnpm --filter @cv-builder/frontend test` | 2671 tests in 355 files, with the stories below |
| Frontend stories | Storybook 10 + Vitest browser mode (Chromium), with accessibility checks | `pnpm --filter @cv-builder/frontend test` | included in the line above |
| E2E | Playwright, seeded test database | `pnpm test:e2e` | 298 tests, all passed in CI (see [E2E tests](#e2e-tests)) |

Run everything in one command with `pnpm test-all` (needs Docker).

Coverage target: over 80 %. `test:cov` prints the report and fails below 80 % in each app: `pnpm --filter @cv-builder/backend test:cov` (threshold in the Jest config in `backend/package.json`) and `pnpm --filter @cv-builder/frontend test:cov` (threshold in `frontend/vitest.config.mts`; HTML report in `frontend/coverage/`). CI runs the backend `test:cov` and the same frontend tests split over 4 shards (`frontend-test-shards`: `test:shard` writes a Vitest blob report, no threshold). The `frontend-tests` job merges the reports (`test:merge`) and checks the 80 % threshold on the whole frontend, so a pull request that drops an app below 80 % fails the build.

Coverage on 2026-12-03 (unit tests; for the backend the integration tests are not counted):

| App | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| Backend | 99.5 % | 97.3 % | 97.4 % | 99.6 % |
| Frontend | 97.9 % | 93.1 % | 96.0 % | 99.5 % |

Test and story files, generated code and `main.ts` are not counted. The frontend also leaves out `src/app/` (route files), `index.ts` re-exports and `src/shared/testing/`; the backend also leaves out `generate-schema.ts`.

The backend `@Field(() => Type)` arrows in DTOs, models and resolvers only run when the GraphQL schema is built. `backend/src/app.schema.spec.ts` builds it in memory, so these functions count as covered.

Frontend component tests render through `renderWithProviders` from `@/shared/testing` (app providers, Apollo mocks, a user-event `user`); see [frontend/src/shared/testing/README.md](frontend/src/shared/testing/README.md).

The frontend's `test` runs two Vitest projects: `unit` (jsdom) and `storybook`, which renders every story in headless Chromium and runs its `play` function. Install the browser once per machine with `pnpm --filter @cv-builder/frontend exec playwright install chromium`; see [frontend/.storybook/README.md](frontend/.storybook/README.md).

Integration tests need the database running (`docker compose up -d`). They use a separate database, `cv_builder_test`, which is created and migrated automatically on the first run. Files run one at a time and every table is truncated before each test file. The database name must end in `_test`, otherwise the run aborts, so development data is never touched. Set `TEST_DATABASE_URL` to use another server.

## Project structure

```
frontend/                 Next.js app
  src/app/[locale]/       routes only, thin; every route lives under its language: /en/users, /pl/users
    (auth)/               sign-in, sign-up, verify-email, forgot-password, reset-password
    (app)/                users, cvs, skills, languages, settings, admin/*
  src/proxy.ts            language prefix, route protection, session refresh before render
  src/i18n/               next-intl wiring; every feature keeps its texts in messages/en.json and pl.json
  src/features/<name>/    one folder per feature (page, hook, utils, GraphQL operations, messages, tests, stories)
  src/shared/             code used by unrelated features
    components/           UI kit on Radix: fields, buttons, DataTable, Pagination, modals, toasts, tabs, menus
    apollo/ forms/ hooks/ utils/ styles/   Apollo setup, shared form code, tokens and themes
    graphql/generated/    typed documents from codegen (git-ignored)
  src/env.ts              the only place that reads frontend environment variables
  .storybook/             Storybook configuration
backend/                  NestJS app
  schema.gql              the GraphQL contract, generated and committed
  prisma/                 schema.prisma, migrations/, seed.ts and seed/
  src/main.ts             starts the app; app.module.ts wires the modules
  src/config/             environment validation
  src/common/             guards, decorators, error filter, pagination, throttling, validation, Clock
  src/modules/<name>/     auth, cvs, departments, health, languages, mail, positions, projects, skills, users
  test/                   integration tests, one folder per module; support/ prepares the test database
e2e/                      Playwright workspace package: one folder of specs per area
scripts/                  start-all.mjs, start-demo.mjs, test-all.mjs and db-update.mjs, behind pnpm start-all, pnpm start-demo, pnpm test-all and pnpm db-update
.github/workflows/        ci.yml (checks on pull requests) and plan-read-only.yml
docs/                     per-page requirements (pages/) and designs (images/)
docker-compose.yml        PostgreSQL 17 and Mailpit
tsconfig.base.json        shared compiler options
eslint.config.ts          one ESLint config for the whole repository
prettier.config.ts        one Prettier config
```

A backend module has a resolver (maps input and calls the service), a service (business rules, ownership checks, Prisma), `dto/` input classes with class-validator rules, `models/` GraphQL object types, and unit tests next to the code. A module with several topics keeps one sub-folder per topic, for example `cvs/cv-projects`. Every feature and module folder except `backend/src/modules/health` has a README with its purpose and known gotchas. Details: [PLAN.md §4](PLAN.md) and [frontend/src/features/README.md](frontend/src/features/README.md).

## Team and task distribution

Maciej Ukalski (GitHub `kangurzyca`) and Rafal Kazberuk (GitHub `Rafaell007`) worked as a pair. The table is built from the merged pull requests (159 on 2026-12-03; count with `gh pr list --state merged --limit 300 --json author`). Maciej opened 125 of them and Rafal opened 34. The step numbers are those of [PLAN.md §9](PLAN.md).

| Developer | Area | Steps |
|---|---|---|
| Maciej | Infrastructure and contract | S0.1 monorepo, S0.2 Docker and Prisma, S0.3 CI with the contract check, S0.5b backend test setup, S2.1 schema and seed, S2.2 API conventions, `pnpm start-all` and `pnpm test-all` |
| Maciej | Authentication | S3.1 auth core, S3.2 session in the frontend, S3.3 mail, S3.4 to S3.8 sign in, sign up, email verification, forgot and reset password (backend and pages) |
| Maciej | CVs | S7.1 to S7.7: CVs list, details, skills, projects, preview, PDF export, User CVs tab (backend and pages) |
| Maciej | Projects catalog and UI kit | S5.5 projects (backend and admin page), S1.2 DataTable, Pagination, Menu, Tabs, Breadcrumbs, Avatar, PageState |
| Maciej | Quality | S8.1 E2E smoke flow and stable suite, S8.2a coverage of auth, projects and CVs, mutation checks of auth and CVs, Figma matching fixes |
| Rafal | Frontend foundation | S0.4 design tokens, themes, Apollo Client, S0.5a frontend test setup and Playwright, Storybook, S0.6 i18n, S1.1 form controls, S1.3 modals and toasts, S1.4 app layout and sidebar |
| Rafal | System pages and settings | S4.1 to S4.3 not found, no internet, device error; S4.4 settings and `changePassword` |
| Rafal | Catalogs | S5.1 departments, S5.2 positions, S5.3 skills, S5.4 languages (backend and admin pages) |
| Rafal | Employees | S6.1 users list, S6.3 profile and avatar upload, S6.4 skills, S6.5 languages (own pages and tabs) |
| Rafal | Quality and plan | S8.2b coverage of UI kit, catalogs, users and settings, the folder structure of the backend, `PLAN.md` and `docs/` |

Every pull request goes into `development` and needs a review from the other developer (D15). The review history is in the [pull requests](https://github.com/Rafaell007/CV-Builder/pulls?q=is%3Apr+is%3Amerged).

## Architectural decisions

The full log of 40 decisions is in [PLAN.md §2.3](PLAN.md). These shape the code most:

- **Contract first (D3, D4):** GraphQL is code-first. The generated `backend/schema.gql` is committed, the frontend generates its types from it, and CI fails when the file is out of date.
- **Rendering (D6):** protected pages are server-rendered per request with the cookies of the user. Auth, not-found and device-error pages are static.
- **Same-origin API (D8):** the browser calls the backend through a Next.js rewrite, so the auth cookies stay first-party and no CORS setup is needed.
- **Sessions (D9, D21):** a 15-minute access JWT and a 7-day refresh token, both in httpOnly cookies. The refresh token is stored hashed and rotates. A used token works once more for 30 seconds, so parallel requests do not sign the user out. A reuse after that revokes the whole token family.
- **Authorization on the backend (D10):** a global `JwtAuthGuard`, `@Roles()`, `@Verified()` and ownership checks in the services. The UI is never the only protection.
- **Errors (D7):** one exception filter gives every GraphQL error an `extensions.code`. Validation errors carry the errors of each field, and the forms show them under the field.
- **Delete rules (D13, D18):** deleting a user deletes everything the user owns. A catalog item that is in use cannot be deleted.
- **Avatars (D11):** an upload to `POST /api/users/:id/avatar`, at most 5 MB, checked by the file content and stored in PostgreSQL. No extra storage service.
- **PDF on the backend (D12):** a CV is exported from the same persisted data as its preview.
- **Language in the URL (D27, D32):** every route is under `/en` or `/pl`, and both languages are fully translated.
- **Tests with each step (D14, D15):** unit, integration and E2E tests ship with the feature, and the other developer reviews every pull request.

## Environment variables

| Variable | App | Description | Default |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | frontend | Public URL of the app | none, required |
| `BACKEND_URL` | frontend | Backend origin for the rewrites and the server-side requests | none, required |
| `DATABASE_URL` | backend | PostgreSQL connection string | none, required |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | backend | Signing of the access token and keyed hashing of the refresh tokens. 32 characters or more. The `.env.example` values are for local use only; make new ones for a deployed server (`openssl rand -hex 32`) | none, required |
| `NODE_ENV` | backend | `development`, `test` or `production`. In production the auth cookies are `Secure`, and `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT` and `MAIL_FROM` must be set | `development` |
| `PORT` | backend | HTTP port | `4000` |
| `FRONTEND_URL` | backend | Absolute links in emails | `http://localhost:3000`, required in production |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | backend | Mail. The defaults reach Mailpit. `SMTP_USER` and `SMTP_PASS` are optional, but set both or neither | `localhost`, `1025`, no login |
| `THROTTLE_LIMIT`, `THROTTLE_TTL_SECONDS` | backend | Rate limit per client IP and operation: at most `THROTTLE_LIMIT` calls in `THROTTLE_TTL_SECONDS` seconds | `10` and `60` |
| `TRUST_PROXY_HOPS` | backend | Number of proxies in front of the backend. Set it in production, or every user shares the IP of the proxy for the rate limit | `0` |
| `TEST_DATABASE_URL` | backend | Integration test database. The name must end in `_test` | `cv_builder_test` on localhost |
| `SEED_ALLOW_REMOTE` | backend | Only `prisma/seed.ts` reads it. `1` lets `db:seed` run on a database that is not local. `NODE_ENV=production` is refused even with it | unset |

Examples live in each app's `.env.example`; the table is mirrored in [PLAN.md §10](PLAN.md). Both apps fail fast on a missing required value. Do not commit `.env` or `.env.local`: both are git-ignored.

## API documentation

The contract is [backend/schema.gql](backend/schema.gql), generated from the code-first types and committed. The endpoint is `http://localhost:4000/graphql` locally, and `/graphql` on the frontend origin through the rewrite. The pages in [docs/pages/](docs/pages/) say what each screen needs from the API.

### Authentication

`signIn` and `signUp` set two httpOnly cookies, `access_token` (15 minutes) and `refresh_token` (7 days). Send the cookies back with each request. `refresh` swaps the refresh token for a new pair, and `signOut` clears both cookies. An operation without a valid session fails with `UNAUTHENTICATED`, except the public ones in the table below.

### Pagination, sorting and errors

- A list query takes `page: { number, size }` (default `1` and `10`), `search` and `sort: { field, direction }`, and returns `{ items, total }`.
- An error has `extensions.code`: `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT`, `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS` or `INTERNAL_SERVER_ERROR`. `BAD_USER_INPUT` adds `fieldErrors`. Some errors add a `reason`, for example `EMAIL_TAKEN`.

### Main operations

| Module | Queries | Mutations | Access |
|---|---|---|---|
| Auth | `me`, `health` | `signIn`, `signUp`, `signOut`, `refresh`, `forgotPassword`, `resetPassword` | public |
| Auth | | `verifyEmail`, `resendVerificationCode`, `changePassword` | signed in |
| Users | `users`, `user` | `createUser`, `updateUser`, `deleteUser` | read: signed in. Write: Admin |
| Users | | `updateProfile` | the owner or an Admin |
| User skills and languages | `userSkills`, `userLanguages` | `addUserSkill`, `updateUserSkill`, `removeUserSkills`, `addUserLanguage`, `updateUserLanguage`, `removeUserLanguages` | read: signed in. Write: the owner or an Admin, verified email |
| Catalogs | `skillCatalog`, `skills`, `skillCategories`, `languages`, `departments`, `positions`, `projects` | `create`, `update` and `delete` for `Skill`, `Language`, `Department`, `Position` and `Project` | Admin |
| Option lists | `skillOptions`, `languageOptions`, `departmentOptions`, `positionOptions`, `projectRoles` | | signed in |
| CVs | `cvs`, `cv`, `cvPreview`, `exportCvPdf` | `createCv`, `updateCv`, `deleteCv` | the owner or an Admin, verified email for writes |
| CV skills and projects | `cvSkills`, `availableCvSkills`, `cvProjects`, `availableCvProjects` | `addCvSkill`, `updateCvSkill`, `removeCvSkills`, `addCvProject`, `updateCvProject`, `removeCvProjects` | the owner of the CV or an Admin, verified email for writes |

The avatar uses REST, not GraphQL: `GET`, `POST` and `DELETE` on `/api/users/:id/avatar`.

Every operation with its arguments and types: [backend/schema.gql](backend/schema.gql). Per-module notes: the `README.md` in each folder of `backend/src/modules/`.

## E2E tests

Playwright drives a real browser through the whole app against a freshly seeded database. Run `pnpm test:e2e` with Docker running; install the browser once per machine with `pnpm --filter @cv-builder/e2e exec playwright install chromium`. Details: [e2e/README.md](e2e/README.md).

| Area | Cases | What the cases check |
|---|---|---|
| `smoke` | 3 | The employees page opens with a healthy backend. An admin signs in, creates a CV, adds a skill and a project, and sees both in the preview |
| `session` | 9 | Route protection, refresh of an expired access token before render, a dead refresh token ends the session |
| `auth`, `sign-up`, `verify-email` | 22 | Sign in with a wrong password keeps the values. Sign up mails the code, and the code verifies the account once |
| `forgot-password`, `reset-password` | 14 | The same answer for a known and an unknown email. The mailed link sets a new password once |
| `error-reasons` | 13 | The frontend reads each `extensions.reason`, and the spec checks the code and the reason on the wire |
| `i18n`, `settings`, `app-shell`, `error-pages` | 23 | Language in the URL, theme and language settings, password change, sidebar by role, device error below 768 px, not found, no internet |
| `users`, `user-profile` | 31 | Search, sort and pages, admin create, update and delete, own and read-only profiles |
| `skills`, `languages`, `user-skills`, `user-languages` | 34 | Add, change and remove with a reload check, the tabs of an employee, a removed skill leaves the CVs |
| `catalogs` | 55 | Departments, positions, skills and languages: the same list tests for each catalog, create, update, delete, and the in-use block |
| `projects` | 40 | The admin page: search, sort, pages, create, update, delete, keyboard use, themes, tablet width |
| `cvs`, `user-cvs` | 23 | CVs list and CRUD, ownership, the CVs of an employee in an admin tab |
| CV details, skills, projects, preview | 31 | Details form with a dirty check, mastery per CV, project dates and roles, PDF download, a dead session redirects to sign-in |

Total: 298 tests. Count them with `pnpm --filter @cv-builder/e2e exec playwright test --list | tail -1`. Some `test()` calls run more than once: the theme tests run once per theme, the session-end tests once per tab and delay, and the catalog list tests once per catalog.

Result on 2026-12-03 (`pnpm test:e2e`, 1.1 minutes): 297 passed and 1 failed. The failing test was `projects/projects.a11y.spec.ts`, "only one row menu is open at a time": the test clicked outside the open row menu before Radix had added its click-outside listener (about 25 ms after the menu shows), so the menu stayed open. The test now repeats the click until the menu closes (PR #167), and the E2E job in CI passed after that change. Each case is listed in [e2e/README.md](e2e/README.md#test-cases-per-area), with how to read the report and the open notes.

## Workflow

- Branches: `main` (releases), `development` (integration), feature branches `feature/<ticket>-<name>` from `development`; pull requests go into `development` and need the other developer's approval.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat(cvs): add CV table`, with the ticket key at the end.
- Git hooks (Husky, installed by `pnpm install`): ESLint and Prettier run on staged files; commitlint checks the message.
- CI (GitHub Actions, [.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on pull requests to `development`: format, lint, typecheck, tests, builds of both apps, and a check that `backend/schema.gql` is up to date; a separate `e2e` job runs the Playwright tests and uploads their HTML report. It is not a required check (no branch protection on the free plan), so read its result before asking for a review.
