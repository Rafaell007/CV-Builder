import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { Role } from "../../src/generated/prisma/enums";
import { PrismaService } from "../../src/prisma/prisma.service";
import { createTestApp } from "../support/create-test-app";
import { createUser } from "../support/create-user";
import { graphqlRequest, toCookiePair } from "../support/graphql-request";
import type { GraphQLBody } from "../support/graphql-request";

const SIGN_IN = `mutation ($input: SignInInput!) { signIn(input: $input) { id } }`;
const FIELDS = `id userId languageId name proficiency createdAt updatedAt`;
const LIST = `query ($userId: ID!) { userLanguages(userId: $userId) { ${FIELDS} } }`;
const ADD = `mutation ($input: AddUserLanguageInput!) { addUserLanguage(input: $input) { ${FIELDS} } }`;
const UPDATE = `mutation ($input: UpdateUserLanguageInput!) { updateUserLanguage(input: $input) { ${FIELDS} } }`;
const REMOVE = `mutation ($input: RemoveUserLanguagesInput!) { removeUserLanguages(input: $input) }`;

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

interface Link {
  id: string;
  userId: string;
  languageId: string;
  name: string;
  proficiency: string;
}

type Who = { id: string; cookie: string };

describe("user languages", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let admin: Who;
  let ann: Who;
  let ben: Who;
  let unverified: Who;
  let english: string;
  let german: string;
  let polish: string;

  async function addUser(email: string, role: Role = Role.USER, isVerified = true): Promise<Who> {
    const user = await createUser(app, { email, role, isVerified });
    const { setCookies } = await graphqlRequest(app, SIGN_IN, {
      variables: { input: { email, password: "Password123!" } },
    });
    const access = setCookies.find((cookie) => cookie.startsWith("access_token="));
    return { id: user.id, cookie: toCookiePair(access ?? "") };
  }

  function call(who: Who | null, query: string, variables: Record<string, unknown> = {}) {
    return graphqlRequest(app, query, { cookies: who ? [who.cookie] : [], variables });
  }

  function errorOf(body: GraphQLBody) {
    return body.errors?.[0];
  }

  async function list(who: Who, userId: string): Promise<Link[]> {
    const { body } = await call(who, LIST, { userId });
    expect(body.errors).toBeUndefined();
    return body.data?.["userLanguages"] as Link[];
  }

  function add(who: Who, overrides: Record<string, unknown> = {}) {
    return call(who, ADD, {
      input: { userId: ann.id, languageId: english, proficiency: "B2", ...overrides },
    });
  }

  async function addedLink(who: Who, overrides: Record<string, unknown> = {}): Promise<Link> {
    const { body } = await add(who, overrides);
    expect(body.errors).toBeUndefined();
    return body.data?.["addUserLanguage"] as Link;
  }

  /** GraphQL refuses a value outside an enum before the resolver runs, with HTTP 400, so `call` does not fit. */
  async function refusedByGraphQL(
    who: Who,
    query: string,
    variables: Record<string, unknown>,
  ): Promise<GraphQLBody> {
    const response = await request(app.getHttpServer())
      .post("/graphql")
      .set("Cookie", who.cookie)
      .send({ query, variables })
      .expect(400);
    return response.body as GraphQLBody;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    admin = await addUser("admin@example.com", Role.ADMIN);
    ann = await addUser("ann@example.com");
    ben = await addUser("ben@example.com");
    unverified = await addUser("new@example.com", Role.USER, false);

    const language = async (name: string, iso: string) =>
      (await prisma.language.create({ data: { name, iso, nativeName: name } })).id;
    english = await language("English", "EN");
    german = await language("German", "DE");
    polish = await language("Polish", "PL");
  });

  beforeEach(async () => {
    await prisma.userLanguage.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("userLanguages query", () => {
    it("lists the user's languages, sorted by name", async () => {
      await addedLink(ann, { languageId: german });
      await addedLink(ann, { languageId: english });
      await addedLink(ann, { languageId: polish, proficiency: "C1" });

      const links = await list(ann, ann.id);

      expect(links.map((link) => link.name)).toEqual(["English", "German", "Polish"]);
      expect(links[2]).toMatchObject({ userId: ann.id, languageId: polish, proficiency: "C1" });
    });

    it("shows only the languages of the requested user", async () => {
      await addedLink(ann);
      await addedLink(ben, { userId: ben.id, languageId: german });

      expect((await list(ann, ann.id)).map((link) => link.name)).toEqual(["English"]);
    });

    it("lets any signed-in user read another user's languages (user languages page)", async () => {
      await addedLink(ann);

      expect(await list(ben, ann.id)).toHaveLength(1);
      expect(await list(unverified, ann.id)).toHaveLength(1);
    });

    it("answers NOT_FOUND for an unknown user and BAD_USER_INPUT for an id that is not a UUID", async () => {
      const missing = await call(ann, LIST, { userId: MISSING_ID });
      const invalid = await call(ann, LIST, { userId: "abc" });

      expect(errorOf(missing.body)?.extensions.code).toBe("NOT_FOUND");
      expect(errorOf(invalid.body)?.extensions.code).toBe("BAD_USER_INPUT");
    });

    it("needs a session", async () => {
      const { body } = await call(null, LIST, { userId: ann.id });

      expect(errorOf(body)?.extensions.code).toBe("UNAUTHENTICATED");
    });
  });

  describe("addUserLanguage", () => {
    it("lets the owner add a language and stores it", async () => {
      const link = await addedLink(ann);

      expect(link).toMatchObject({
        userId: ann.id,
        languageId: english,
        name: "English",
        proficiency: "B2",
      });
      expect(await prisma.userLanguage.count({ where: { userId: ann.id } })).toBe(1);
    });

    it("needs a session", async () => {
      const { body } = await call(null, ADD, {
        input: { userId: ann.id, languageId: english, proficiency: "B2" },
      });

      expect(errorOf(body)?.extensions.code).toBe("UNAUTHENTICATED");
      expect(await prisma.userLanguage.count()).toBe(0);
    });

    it("lets an admin add a language to another user", async () => {
      const link = await addedLink(admin);

      expect(link.userId).toBe(ann.id);
    });

    it("refuses another user as FORBIDDEN, also for an unknown user id", async () => {
      const other = await add(ben);
      const missing = await add(ben, { userId: MISSING_ID });

      expect(errorOf(other.body)?.extensions.code).toBe("FORBIDDEN");
      expect(errorOf(missing.body)?.extensions.code).toBe("FORBIDDEN");
      expect(await prisma.userLanguage.count()).toBe(0);
    });

    it("answers NOT_FOUND to an admin for an unknown user", async () => {
      const { body } = await add(admin, { userId: MISSING_ID });

      expect(errorOf(body)?.extensions.code).toBe("NOT_FOUND");
    });

    it("requires a verified email (D16)", async () => {
      const { body } = await add(unverified, { userId: unverified.id });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
      expect(errorOf(body)?.extensions.reason).toBe("EMAIL_NOT_VERIFIED");
    });

    it("answers BAD_USER_INPUT on languageId for a language that is not in the catalog", async () => {
      const { body } = await add(ann, { languageId: MISSING_ID });

      expect(errorOf(body)?.extensions.code).toBe("BAD_USER_INPUT");
      expect(errorOf(body)?.extensions.fieldErrors).toEqual([
        { field: "languageId", messages: ["Language not found"] },
      ]);
    });

    it.each(["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"])(
      "stores the level %s",
      async (proficiency) => {
        const link = await addedLink(ann, { proficiency });

        expect(link.proficiency).toBe(proficiency);
      },
    );

    it.each(["C3", "native", "", null])("refuses the level %p", async (proficiency) => {
      const body = await refusedByGraphQL(ann, ADD, {
        input: { userId: ann.id, languageId: english, proficiency },
      });

      expect(errorOf(body)?.extensions.code).toBe("BAD_USER_INPUT");
      expect(await prisma.userLanguage.count()).toBe(0);
    });

    it("answers CONFLICT when the user already has the language", async () => {
      await addedLink(ann);

      const { body } = await add(ann);

      expect(errorOf(body)?.extensions.code).toBe("CONFLICT");
      expect(await prisma.userLanguage.count({ where: { userId: ann.id } })).toBe(1);
    });

    it("gives one link and one CONFLICT for two parallel requests", async () => {
      const results = await Promise.all([add(ann), add(admin)]);

      const codes = results.map(({ body }) => errorOf(body)?.extensions.code);
      expect(codes.filter((code) => code === undefined)).toHaveLength(1);
      expect(codes.filter((code) => code === "CONFLICT")).toHaveLength(1);
      expect(await prisma.userLanguage.count({ where: { userId: ann.id } })).toBe(1);
    });
  });

  describe("updateUserLanguage", () => {
    it("lets the owner and an admin change the proficiency", async () => {
      const link = await addedLink(ann);

      const byOwner = await call(ann, UPDATE, { input: { id: link.id, proficiency: "C1" } });
      const byAdmin = await call(admin, UPDATE, { input: { id: link.id, proficiency: "A1" } });

      expect(byOwner.body.data?.["updateUserLanguage"]).toMatchObject({ proficiency: "C1" });
      expect(byAdmin.body.data?.["updateUserLanguage"]).toMatchObject({ proficiency: "A1" });
      expect(
        (await prisma.userLanguage.findUniqueOrThrow({ where: { id: link.id } })).proficiency,
      ).toBe("A1");
    });

    it("refuses another user as FORBIDDEN and keeps the proficiency", async () => {
      const link = await addedLink(ann);

      const { body } = await call(ben, UPDATE, { input: { id: link.id, proficiency: "C1" } });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
      expect(
        (await prisma.userLanguage.findUniqueOrThrow({ where: { id: link.id } })).proficiency,
      ).toBe("B2");
    });

    it("answers FORBIDDEN, not NOT_FOUND, to a user who sends an unknown link", async () => {
      const { body } = await call(ben, UPDATE, { input: { id: MISSING_ID, proficiency: "C1" } });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
    });

    it("answers NOT_FOUND to an admin for an unknown link and BAD_USER_INPUT for an unknown level", async () => {
      const link = await addedLink(ann);

      const missing = await call(admin, UPDATE, { input: { id: MISSING_ID, proficiency: "C1" } });
      const invalid = await refusedByGraphQL(ann, UPDATE, {
        input: { id: link.id, proficiency: "C3" },
      });

      expect(errorOf(missing.body)?.extensions.code).toBe("NOT_FOUND");
      expect(errorOf(invalid)?.extensions.code).toBe("BAD_USER_INPUT");
    });

    it("requires a verified email (D16)", async () => {
      const { body } = await call(unverified, UPDATE, {
        input: { id: MISSING_ID, proficiency: "C1" },
      });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
      expect(errorOf(body)?.extensions.reason).toBe("EMAIL_NOT_VERIFIED");
    });

    it("needs a session and keeps the proficiency", async () => {
      const link = await addedLink(ann);

      const { body } = await call(null, UPDATE, { input: { id: link.id, proficiency: "C1" } });

      expect(errorOf(body)?.extensions.code).toBe("UNAUTHENTICATED");
      expect((await list(ann, ann.id))[0]?.proficiency).toBe("B2");
    });
  });

  describe("removeUserLanguages", () => {
    async function giveAnnLanguages(): Promise<Link[]> {
      const links = [
        await addedLink(ann, { languageId: english }),
        await addedLink(ann, { languageId: german }),
        await addedLink(ann, { languageId: polish }),
      ];
      await addedLink(ben, { userId: ben.id, languageId: english });
      return links;
    }

    it("removes the selected languages of the user", async () => {
      const [englishLink, germanLink] = await giveAnnLanguages();

      const { body } = await call(ann, REMOVE, {
        input: { userId: ann.id, ids: [englishLink!.id, germanLink!.id] },
      });

      expect(body.data?.["removeUserLanguages"]).toBe(true);
      expect((await list(ann, ann.id)).map((link) => link.name)).toEqual(["Polish"]);
    });

    it("keeps the same language of other users, and the catalog language", async () => {
      const [englishLink] = await giveAnnLanguages();

      await call(ann, REMOVE, { input: { userId: ann.id, ids: [englishLink!.id] } });

      expect((await list(ben, ben.id)).map((link) => link.name)).toEqual(["English"]);
      expect(await prisma.language.count({ where: { id: english } })).toBe(1);
    });

    it("lets an admin remove the languages of another user", async () => {
      const [englishLink] = await giveAnnLanguages();

      const { body } = await call(admin, REMOVE, {
        input: { userId: ann.id, ids: [englishLink!.id] },
      });

      expect(body.data?.["removeUserLanguages"]).toBe(true);
      expect(await list(ann, ann.id)).toHaveLength(2);
    });

    it("refuses another user as FORBIDDEN and removes nothing", async () => {
      const [englishLink] = await giveAnnLanguages();

      const { body } = await call(ben, REMOVE, {
        input: { userId: ann.id, ids: [englishLink!.id] },
      });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
      expect(await list(ann, ann.id)).toHaveLength(3);
    });

    it("removes nothing when one id belongs to another user or does not exist", async () => {
      const [englishLink] = await giveAnnLanguages();
      const benLink = (await list(ben, ben.id))[0]!;

      const foreign = await call(ann, REMOVE, {
        input: { userId: ann.id, ids: [englishLink!.id, benLink.id] },
      });
      const missing = await call(ann, REMOVE, {
        input: { userId: ann.id, ids: [englishLink!.id, MISSING_ID] },
      });

      expect(errorOf(foreign.body)?.extensions.code).toBe("NOT_FOUND");
      expect(errorOf(missing.body)?.extensions.code).toBe("NOT_FOUND");
      expect(await list(ann, ann.id)).toHaveLength(3);
      expect(await list(ben, ben.id)).toHaveLength(1);
    });

    it("requires a verified email (D16)", async () => {
      const { body } = await call(unverified, REMOVE, {
        input: { userId: unverified.id, ids: [MISSING_ID] },
      });

      expect(errorOf(body)?.extensions.code).toBe("FORBIDDEN");
      expect(errorOf(body)?.extensions.reason).toBe("EMAIL_NOT_VERIFIED");
    });

    it("needs a session and removes nothing", async () => {
      const link = await addedLink(ann);

      const { body } = await call(null, REMOVE, { input: { userId: ann.id, ids: [link.id] } });

      expect(errorOf(body)?.extensions.code).toBe("UNAUTHENTICATED");
      expect(await list(ann, ann.id)).toHaveLength(1);
    });
  });
});
