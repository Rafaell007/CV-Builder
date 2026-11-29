import { Field, ID, InputType } from "@nestjs/graphql";
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsUUID } from "class-validator";
import { canonicalId } from "../../user-lock";
import { MAX_REMOVED_USER_LANGUAGES } from "../user-languages.constants";

/** The user is part of the input, so the service can check that every id belongs to that user. */
@InputType()
export class RemoveUserLanguagesInput {
  @Field(() => ID)
  @IsUUID()
  userId!: string;

  /** Ids of user-language links, not of catalog languages. */
  @Field(() => [ID])
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_REMOVED_USER_LANGUAGES)
  // "ABC…" and "abc…" are one link for PostgreSQL.
  @ArrayUnique((id: string) => canonicalId(id))
  @IsUUID("all", { each: true })
  ids!: string[];
}
