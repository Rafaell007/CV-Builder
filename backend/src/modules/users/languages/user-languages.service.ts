import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AuthUser } from "../../../common/auth";
import { toTransactionConflict, ValidationFailedException } from "../../../common/errors";
import { Prisma } from "../../../generated/prisma/client";
import { PrismaService } from "../../../prisma/prisma.service";
import { Role } from "../../auth/models/role.enum";
import { canonicalId, lockActorAndTarget } from "../user-lock";
import type { AddUserLanguageInput } from "./dto/add-user-language.input";
import type { RemoveUserLanguagesInput } from "./dto/remove-user-languages.input";
import type { UpdateUserLanguageInput } from "./dto/update-user-language.input";
import type { UserLanguage } from "./models/user-language";

const WITH_NAME = {
  language: { select: { name: true } },
} satisfies Prisma.UserLanguageInclude;

// The id keeps the order stable when names are equal.
const LANGUAGE_ORDER = [
  { language: { name: "asc" } },
  { id: "asc" },
] satisfies Prisma.UserLanguageOrderByWithRelationInput[];

type UserLanguageRow = Prisma.UserLanguageGetPayload<{ include: typeof WITH_NAME }>;

/**
 * The languages of one user (user languages page, Languages page). Every signed-in user may read them; only the
 * owner or an admin may change them. The writes lock the actor and the user like `UsersService.updateProfile`,
 * with the same order of checks: `FORBIDDEN` (neither the owner nor an admin, also for an unknown user, so a
 * user cannot probe ids), `NOT_FOUND`, then the input. The CV preview reads these rows, so a change shows there at once.
 */
@Injectable()
export class UserLanguagesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<UserLanguage[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (user === null) throw new NotFoundException("User not found");
    const rows = await this.prisma.userLanguage.findMany({
      where: { userId },
      include: WITH_NAME,
      orderBy: LANGUAGE_ORDER,
    });
    return rows.map(toUserLanguage);
  }

  async add(
    actor: AuthUser,
    { userId: sentUserId, languageId, proficiency }: AddUserLanguageInput,
  ): Promise<UserLanguage> {
    const userId = canonicalId(sentUserId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockActorAndTarget(tx, userId, actor.id, { ownerMayAct: true });
        const language = await tx.language.findUnique({
          where: { id: languageId },
          select: { id: true },
        });
        if (language === null) throw languageNotFound();
        const row = await tx.userLanguage.create({
          data: { userId, languageId, proficiency },
          include: WITH_NAME,
        });
        return toUserLanguage(row);
      });
    } catch (error) {
      throw translateDatabaseError(error);
    }
  }

  async update(
    actor: AuthUser,
    { id, proficiency }: UpdateUserLanguageInput,
  ): Promise<UserLanguage> {
    // The user is found through the link, so a user cannot change a link of another user by sending its id.
    const existing = await this.prisma.userLanguage.findUnique({
      where: { id },
      select: { userId: true },
    });
    // Same order of checks as add and remove: only an admin learns that a link does not exist.
    if (existing === null) {
      throw actor.role === Role.ADMIN
        ? userLanguageNotFound()
        : new ForbiddenException("You are not allowed to do this");
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockActorAndTarget(tx, existing.userId, actor.id, { ownerMayAct: true });
        const row = await tx.userLanguage.update({
          // The user id stays in the filter: the link cannot have moved, but the write never leaves this user.
          where: { id, userId: existing.userId },
          data: { proficiency },
          include: WITH_NAME,
        });
        return toUserLanguage(row);
      });
    } catch (error) {
      throw translateDatabaseError(error);
    }
  }

  /**
   * Removes the links from the user. The catalog languages stay. One id that does not belong to this user:
   * nothing is removed.
   */
  async remove(
    actor: AuthUser,
    { userId: sentUserId, ids: sentIds }: RemoveUserLanguagesInput,
  ): Promise<void> {
    const userId = canonicalId(sentUserId);
    // The input check compares the ids as text; "ABC…" and "abc…" are one link for PostgreSQL.
    const ids = [...new Set(sentIds.map(canonicalId))];
    try {
      await this.prisma.$transaction(async (tx) => {
        await lockActorAndTarget(tx, userId, actor.id, { ownerMayAct: true });
        const { count } = await tx.userLanguage.deleteMany({ where: { id: { in: ids }, userId } });
        // The throw rolls the whole delete back.
        if (count !== ids.length) throw userLanguageNotFound();
      });
    } catch (error) {
      throw translateDatabaseError(error);
    }
  }
}

function userLanguageNotFound(): NotFoundException {
  return new NotFoundException("User language not found");
}

function languageNotFound(): ValidationFailedException {
  return new ValidationFailedException([{ field: "languageId", messages: ["Language not found"] }]);
}

/**
 * - P2002: the user already has the language (the unique index). It also covers two requests that add the
 *   same language at the same time.
 * - P2003: the language was deleted from the catalog after the check.
 * - P2025: a parallel remove deleted the link after `update` read it and before it got the user lock.
 * - P2034, P2028: the transaction was stopped; nothing was saved (`CONCURRENT_CHANGE`).
 */
function translateDatabaseError(error: unknown): unknown {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return error;
  switch (error.code) {
    case "P2002":
      return new ConflictException("The user already has this language");
    case "P2003":
      return languageNotFound();
    case "P2025":
      return userLanguageNotFound();
    default:
      return toTransactionConflict(error);
  }
}

function toUserLanguage({ language, ...link }: UserLanguageRow): UserLanguage {
  return { ...link, name: language.name };
}
