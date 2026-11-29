import { Field, ID, InputType } from "@nestjs/graphql";
import { IsEnum, IsUUID } from "class-validator";
import { Proficiency } from "../../../languages/models/proficiency.enum";
import { PROFICIENCY_NOT_SUPPORTED_MESSAGE } from "../user-languages.constants";

@InputType()
export class AddUserLanguageInput {
  @Field(() => ID)
  @IsUUID()
  userId!: string;

  /** The id of a catalog language. */
  @Field(() => ID)
  @IsUUID("all", { message: "Language is required" })
  languageId!: string;

  @Field(() => Proficiency)
  @IsEnum(Proficiency, { message: PROFICIENCY_NOT_SUPPORTED_MESSAGE })
  proficiency!: Proficiency;
}
