import { ArgsType, Field, ID } from "@nestjs/graphql";
import { IsUUID } from "class-validator";

/** `userLanguages(userId: "...")`. A user has few languages, so there is no paging. */
@ArgsType()
export class UserLanguagesArgs {
  @Field(() => ID)
  @IsUUID()
  userId!: string;
}
