import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { AuthUser } from "../../../common/auth";
import { ValidationFailedException } from "../../../common/errors";
import { Prisma } from "../../../generated/prisma/client";
import { Proficiency } from "../../../generated/prisma/enums";
import type { PrismaService } from "../../../prisma/prisma.service";
import { Role } from "../../auth/models/role.enum";
import { UserLanguagesService } from "./user-languages.service";

const OWNER_ID = "6f1d3c52-8a0e-4f6c-9a43-2b7d5e1c9a10";
const OTHER_ID = "0b8e9a3c-1f2d-4e5a-8b6c-7d9e0f1a2b3c";
const ADMIN_ID = "9c7b6a5d-4e3f-4a1b-9c8d-7e6f5a4b3c2d";
const LANGUAGE_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

const OWNER: AuthUser = { id: OWNER_ID, role: Role.USER, isVerified: true };
const OTHER: AuthUser = { id: OTHER_ID, role: Role.USER, isVerified: true };
const ADMIN: AuthUser = { id: ADMIN_ID, role: Role.ADMIN, isVerified: true };

const CREATED_AT = new Date("2026-11-29T10:00:00.000Z");

const prisma = {
  user: { findUnique: jest.fn() },
  language: { findUnique: jest.fn() },
  userLanguage: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  },
  $queryRaw: jest.fn(),
  $transaction: jest.fn(),
};

/** The rows `lockActorAndTarget` reads: the users that exist among the target and the actor. */
function lockedRows(...rows: { id: string; role: Role }[]): void {
  prisma.$queryRaw.mockResolvedValue(rows);
}

const owner = { id: OWNER_ID, role: Role.USER };
const other = { id: OTHER_ID, role: Role.USER };
const admin = { id: ADMIN_ID, role: Role.ADMIN };

function storedLink(overrides: Partial<{ id: string; proficiency: Proficiency }> = {}) {
  return {
    id: "link-1",
    userId: OWNER_ID,
    languageId: LANGUAGE_ID,
    proficiency: Proficiency.B2,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    language: { name: "English" },
    ...overrides,
  };
}

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError(code, { code, clientVersion: "7" });
}

function createService(): UserLanguagesService {
  return new UserLanguagesService(prisma as unknown as PrismaService);
}

beforeEach(() => {
  jest.resetAllMocks();
  prisma.$transaction.mockImplementation((work: (tx: typeof prisma) => Promise<unknown>) =>
    work(prisma),
  );
});

describe("UserLanguagesService.list", () => {
  it("returns the user's languages with the name, sorted by name and id", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: OWNER_ID });
    prisma.userLanguage.findMany.mockResolvedValue([storedLink()]);

    await expect(createService().list(OWNER_ID)).resolves.toEqual([
      {
        id: "link-1",
        userId: OWNER_ID,
        languageId: LANGUAGE_ID,
        name: "English",
        proficiency: Proficiency.B2,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      },
    ]);
    expect(prisma.userLanguage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: OWNER_ID },
        orderBy: [{ language: { name: "asc" } }, { id: "asc" }],
      }),
    );
  });

  it("answers NOT_FOUND for an unknown user", async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(createService().list(OWNER_ID)).rejects.toThrow(NotFoundException);
    expect(prisma.userLanguage.findMany).not.toHaveBeenCalled();
  });
});

describe("UserLanguagesService.add", () => {
  const input = { userId: OWNER_ID, languageId: LANGUAGE_ID, proficiency: Proficiency.B2 };

  it("lets the owner add a language", async () => {
    lockedRows(owner);
    prisma.language.findUnique.mockResolvedValue({ id: LANGUAGE_ID });
    prisma.userLanguage.create.mockResolvedValue(storedLink());

    const result = await createService().add(OWNER, input);

    expect(result).toMatchObject({ id: "link-1", languageId: LANGUAGE_ID, name: "English" });
    expect(prisma.userLanguage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId: OWNER_ID, languageId: LANGUAGE_ID, proficiency: Proficiency.B2 },
      }),
    );
  });

  it("lets an admin add a language to another user", async () => {
    lockedRows(owner, admin);
    prisma.language.findUnique.mockResolvedValue({ id: LANGUAGE_ID });
    prisma.userLanguage.create.mockResolvedValue(storedLink());

    await createService().add(ADMIN, input);

    expect(prisma.userLanguage.create).toHaveBeenCalled();
  });

  it("matches a user id sent in upper case with the locked row", async () => {
    lockedRows(owner);
    prisma.language.findUnique.mockResolvedValue({ id: LANGUAGE_ID });
    prisma.userLanguage.create.mockResolvedValue(storedLink());

    await createService().add(OWNER, { ...input, userId: OWNER_ID.toUpperCase() });

    expect(prisma.userLanguage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: OWNER_ID }) }),
    );
  });

  it("refuses another user as FORBIDDEN, before it looks at the language", async () => {
    lockedRows(owner, other);

    await expect(createService().add(OTHER, input)).rejects.toThrow(ForbiddenException);
    expect(prisma.language.findUnique).not.toHaveBeenCalled();
    expect(prisma.userLanguage.create).not.toHaveBeenCalled();
  });

  it("answers BAD_USER_INPUT on languageId for a language that is not in the catalog", async () => {
    lockedRows(owner);
    prisma.language.findUnique.mockResolvedValue(null);

    const error = await createService()
      .add(OWNER, input)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationFailedException);
    expect((error as ValidationFailedException).fieldErrors).toEqual([
      { field: "languageId", messages: ["Language not found"] },
    ]);
    expect(prisma.userLanguage.create).not.toHaveBeenCalled();
  });

  it("answers CONFLICT when the user already has the language", async () => {
    lockedRows(owner);
    prisma.language.findUnique.mockResolvedValue({ id: LANGUAGE_ID });
    prisma.userLanguage.create.mockRejectedValue(prismaError("P2002"));

    await expect(createService().add(OWNER, input)).rejects.toThrow(ConflictException);
  });

  it("answers BAD_USER_INPUT when the language was deleted after the check", async () => {
    lockedRows(owner);
    prisma.language.findUnique.mockResolvedValue({ id: LANGUAGE_ID });
    prisma.userLanguage.create.mockRejectedValue(prismaError("P2003"));

    await expect(createService().add(OWNER, input)).rejects.toThrow(ValidationFailedException);
  });

  it("turns a transaction timeout into a CONFLICT to try again", async () => {
    prisma.$transaction.mockRejectedValue(prismaError("P2028"));

    await expect(createService().add(OWNER, input)).rejects.toThrow(ConflictException);
  });
});

describe("UserLanguagesService.update", () => {
  const input = { id: "link-1", proficiency: Proficiency.C1 };

  it("lets the owner change the proficiency, and finds the user through the link", async () => {
    prisma.userLanguage.findUnique.mockResolvedValue({ userId: OWNER_ID });
    lockedRows(owner);
    prisma.userLanguage.update.mockResolvedValue(storedLink({ proficiency: Proficiency.C1 }));

    const result = await createService().update(OWNER, input);

    expect(result.proficiency).toBe(Proficiency.C1);
    expect(prisma.userLanguage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "link-1", userId: OWNER_ID },
        data: { proficiency: Proficiency.C1 },
      }),
    );
  });

  it("lets an admin change the language of another user", async () => {
    prisma.userLanguage.findUnique.mockResolvedValue({ userId: OWNER_ID });
    lockedRows(owner, admin);
    prisma.userLanguage.update.mockResolvedValue(storedLink());

    await createService().update(ADMIN, input);

    expect(prisma.userLanguage.update).toHaveBeenCalled();
  });

  it("refuses another user as FORBIDDEN", async () => {
    prisma.userLanguage.findUnique.mockResolvedValue({ userId: OWNER_ID });
    lockedRows(owner, other);

    await expect(createService().update(OTHER, input)).rejects.toThrow(ForbiddenException);
    expect(prisma.userLanguage.update).not.toHaveBeenCalled();
  });

  it("answers FORBIDDEN to a user and NOT_FOUND to an admin for an unknown link", async () => {
    prisma.userLanguage.findUnique.mockResolvedValue(null);

    await expect(createService().update(OWNER, input)).rejects.toThrow(ForbiddenException);
    await expect(createService().update(ADMIN, input)).rejects.toThrow(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("answers NOT_FOUND when the link was removed before the update", async () => {
    prisma.userLanguage.findUnique.mockResolvedValue({ userId: OWNER_ID });
    lockedRows(owner);
    prisma.userLanguage.update.mockRejectedValue(prismaError("P2025"));

    await expect(createService().update(OWNER, input)).rejects.toThrow(NotFoundException);
  });
});

describe("UserLanguagesService.remove", () => {
  const input = { userId: OWNER_ID, ids: ["link-1", "link-2"] };

  it("removes the links of this user only", async () => {
    lockedRows(owner);
    prisma.userLanguage.deleteMany.mockResolvedValue({ count: 2 });

    await createService().remove(OWNER, input);

    expect(prisma.userLanguage.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["link-1", "link-2"] }, userId: OWNER_ID },
    });
  });

  it("treats one id sent twice in different letter case as one link", async () => {
    lockedRows(owner);
    prisma.userLanguage.deleteMany.mockResolvedValue({ count: 1 });
    const id = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

    await createService().remove(OWNER, { userId: OWNER_ID, ids: [id.toUpperCase(), id] });

    expect(prisma.userLanguage.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [id] }, userId: OWNER_ID },
    });
  });

  it("lets an admin remove the languages of another user", async () => {
    lockedRows(owner, admin);
    prisma.userLanguage.deleteMany.mockResolvedValue({ count: 2 });

    await createService().remove(ADMIN, input);

    expect(prisma.userLanguage.deleteMany).toHaveBeenCalled();
  });

  it("refuses another user as FORBIDDEN and removes nothing", async () => {
    lockedRows(owner, other);

    await expect(createService().remove(OTHER, input)).rejects.toThrow(ForbiddenException);
    expect(prisma.userLanguage.deleteMany).not.toHaveBeenCalled();
  });

  // The integration test shows that the throw rolls the delete back.
  it("answers NOT_FOUND inside the transaction when one id does not belong to the user", async () => {
    lockedRows(owner);
    prisma.userLanguage.deleteMany.mockResolvedValue({ count: 1 });
    let transactionFailed = false;
    prisma.$transaction.mockImplementation(async (work: (tx: typeof prisma) => Promise<unknown>) =>
      work(prisma).catch((error: unknown) => {
        transactionFailed = true;
        throw error;
      }),
    );

    await expect(createService().remove(OWNER, input)).rejects.toThrow(NotFoundException);
    expect(transactionFailed).toBe(true);
  });
});
