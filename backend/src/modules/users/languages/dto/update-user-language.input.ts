import { Field, ID, InputType } from "@nestjs/graphql";
import { IsEnum, IsUUID } from "class-validator";
import { Proficiency } from "../../../languages/models/proficiency.enum";
import { PROFICIENCY_NOT_SUPPORTED_MESSAGE } from "../user-languages.constants";

/** The language of a user-language link cannot change (page doc: the Language field is disabled). Only the proficiency can. */
@InputType()
export class UpdateUserLanguageInput {
  /** The id of the user-language link, not of the catalog language. */
  @Field(() => ID)
  @IsUUID()
  id!: string;

  @Field(() => Proficiency)
  @IsEnum(Proficiency, { message: PROFICIENCY_NOT_SUPPORTED_MESSAGE })
  proficiency!: Proficiency;
}
