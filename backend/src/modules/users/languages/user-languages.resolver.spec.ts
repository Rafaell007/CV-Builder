import { UnauthorizedException } from "@nestjs/common";
import type { AuthUser } from "../../../common/auth";
import { VERIFIED_KEY } from "../../../common/auth/decorators";
import { Proficiency, Role } from "../../../generated/prisma/enums";
import type { AddUserLanguageInput } from "./dto/add-user-language.input";
import type { RemoveUserLanguagesInput } from "./dto/remove-user-languages.input";
import type { UpdateUserLanguageInput } from "./dto/update-user-language.input";
import { UserLanguagesResolver } from "./user-languages.resolver";
import type { UserLanguagesService } from "./user-languages.service";

const USER: AuthUser = { id: "user-1", role: Role.USER, isVerified: true };
const LINK = { id: "link-1" };

const ADD: AddUserLanguageInput = {
  userId: "user-1",
  languageId: "language-1",
  proficiency: Proficiency.B2,
};
const UPDATE: UpdateUserLanguageInput = { id: "link-1", proficiency: Proficiency.C1 };
const REMOVE: RemoveUserLanguagesInput = { userId: "user-1", ids: ["link-1"] };

function setup() {
  const service = {
    list: jest.fn().mockResolvedValue([LINK]),
    add: jest.fn().mockResolvedValue(LINK),
    update: jest.fn().mockResolvedValue(LINK),
    remove: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<UserLanguagesService>;
  return { resolver: new UserLanguagesResolver(service), service };
}

describe("UserLanguagesResolver", () => {
  it("passes the signed-in user and the input to the service", async () => {
    const { resolver, service } = setup();

    await expect(resolver.userLanguages({ userId: "user-1" })).resolves.toEqual([LINK]);
    await expect(resolver.addUserLanguage(USER, ADD)).resolves.toBe(LINK);
    await expect(resolver.updateUserLanguage(USER, UPDATE)).resolves.toBe(LINK);
    await expect(resolver.removeUserLanguages(USER, REMOVE)).resolves.toBe(true);

    expect(service.list).toHaveBeenCalledWith("user-1");
    expect(service.add).toHaveBeenCalledWith(USER, ADD);
    expect(service.update).toHaveBeenCalledWith(USER, UPDATE);
    expect(service.remove).toHaveBeenCalledWith(USER, REMOVE);
  });

  it("refuses the mutations without a user", async () => {
    const { resolver, service } = setup();

    expect(() => resolver.addUserLanguage(undefined, ADD)).toThrow(UnauthorizedException);
    expect(() => resolver.updateUserLanguage(undefined, UPDATE)).toThrow(UnauthorizedException);
    await expect(resolver.removeUserLanguages(undefined, REMOVE)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(service.add).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(service.remove).not.toHaveBeenCalled();
  });

  it("passes on the error when the service cannot remove the languages", async () => {
    const { resolver, service } = setup();
    const failure = new Error("remove failed");
    service.remove.mockRejectedValue(failure);

    await expect(resolver.removeUserLanguages(USER, REMOVE)).rejects.toBe(failure);
  });

  it("requires a verified email for the three mutations only (D16)", () => {
    const verified = (handler: unknown): unknown =>
      Reflect.getMetadata(VERIFIED_KEY, handler as object) as unknown;

    expect(verified(UserLanguagesResolver.prototype.addUserLanguage)).toBe(true);
    expect(verified(UserLanguagesResolver.prototype.updateUserLanguage)).toBe(true);
    expect(verified(UserLanguagesResolver.prototype.removeUserLanguages)).toBe(true);
    expect(verified(UserLanguagesResolver.prototype.userLanguages)).toBeUndefined();
  });
});
