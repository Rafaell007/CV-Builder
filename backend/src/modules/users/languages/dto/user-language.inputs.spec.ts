import { randomUUID } from "node:crypto";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { Proficiency } from "../../../languages/models/proficiency.enum";
import { MAX_REMOVED_USER_LANGUAGES } from "../user-languages.constants";
import { AddUserLanguageInput } from "./add-user-language.input";
import { RemoveUserLanguagesInput } from "./remove-user-languages.input";
import { UpdateUserLanguageInput } from "./update-user-language.input";

const ID = "6f1d3c52-8a0e-4f6c-9a43-2b7d5e1c9a10";

type InputClass = new () => object;

async function failedFields(type: InputClass, plain: Record<string, unknown>): Promise<string[]> {
  const errors = await validate(plainToInstance(type, plain));
  return errors.map((error) => error.property);
}

describe("AddUserLanguageInput", () => {
  const valid = { userId: ID, languageId: ID, proficiency: Proficiency.B2 };

  it.each(Object.values(Proficiency))("accepts the level %s", async (proficiency) => {
    await expect(failedFields(AddUserLanguageInput, { ...valid, proficiency })).resolves.toEqual(
      [],
    );
  });

  it.each(["C3", "", undefined])("refuses the level %p", async (proficiency) => {
    await expect(failedFields(AddUserLanguageInput, { ...valid, proficiency })).resolves.toEqual([
      "proficiency",
    ]);
  });

  it("refuses a language id that is not a UUID", async () => {
    await expect(failedFields(AddUserLanguageInput, { ...valid, languageId: "" })).resolves.toEqual(
      ["languageId"],
    );
  });
});

describe("UpdateUserLanguageInput", () => {
  it("accepts a level and refuses an unknown one", async () => {
    await expect(
      failedFields(UpdateUserLanguageInput, { id: ID, proficiency: Proficiency.C1 }),
    ).resolves.toEqual([]);
    await expect(
      failedFields(UpdateUserLanguageInput, { id: ID, proficiency: "C3" }),
    ).resolves.toEqual(["proficiency"]);
  });
});

describe("RemoveUserLanguagesInput", () => {
  it("needs at least one id, all different, and at most the limit", async () => {
    const ids = Array.from({ length: MAX_REMOVED_USER_LANGUAGES + 1 }, () => randomUUID());

    await expect(
      failedFields(RemoveUserLanguagesInput, {
        userId: ID,
        ids: ids.slice(0, MAX_REMOVED_USER_LANGUAGES),
      }),
    ).resolves.toEqual([]);
    await expect(failedFields(RemoveUserLanguagesInput, { userId: ID, ids })).resolves.toEqual([
      "ids",
    ]);
    await expect(failedFields(RemoveUserLanguagesInput, { userId: ID, ids: [] })).resolves.toEqual([
      "ids",
    ]);
    await expect(
      failedFields(RemoveUserLanguagesInput, { userId: ID, ids: [ID, ID] }),
    ).resolves.toEqual(["ids"]);
    await expect(
      failedFields(RemoveUserLanguagesInput, { userId: ID, ids: [ID, ID.toUpperCase()] }),
    ).resolves.toEqual(["ids"]);
  });
});
