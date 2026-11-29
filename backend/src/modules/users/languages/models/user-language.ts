import { Field, ID, ObjectType } from "@nestjs/graphql";
import { Proficiency } from "../../../languages/models/proficiency.enum";

/**
 * A language of one user (user languages page). `id` is the id of the user-language link, `languageId`
 * is the id of the catalog language.
 */
@ObjectType()
export class UserLanguage {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  userId!: string;

  @Field(() => ID)
  languageId!: string;

  @Field()
  name!: string;

  @Field(() => Proficiency)
  proficiency!: Proficiency;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
