import { Args, Mutation, Query, Resolver } from "@nestjs/graphql";
import { CurrentUser, requireUser, Verified } from "../../../common/auth";
import type { AuthUser } from "../../../common/auth";
import { AddUserLanguageInput } from "./dto/add-user-language.input";
import { RemoveUserLanguagesInput } from "./dto/remove-user-languages.input";
import { UpdateUserLanguageInput } from "./dto/update-user-language.input";
import { UserLanguagesArgs } from "./dto/user-languages.args";
import { UserLanguage } from "./models/user-language";
import { UserLanguagesService } from "./user-languages.service";

/** Reading needs a session; adding, changing and removing also need a verified email (D16). */
@Resolver(() => UserLanguage)
export class UserLanguagesResolver {
  constructor(private readonly service: UserLanguagesService) {}

  @Query(() => [UserLanguage])
  userLanguages(@Args() { userId }: UserLanguagesArgs): Promise<UserLanguage[]> {
    return this.service.list(userId);
  }

  @Verified()
  @Mutation(() => UserLanguage)
  addUserLanguage(
    @CurrentUser() user: AuthUser | undefined,
    @Args("input") input: AddUserLanguageInput,
  ): Promise<UserLanguage> {
    return this.service.add(requireUser(user), input);
  }

  @Verified()
  @Mutation(() => UserLanguage)
  updateUserLanguage(
    @CurrentUser() user: AuthUser | undefined,
    @Args("input") input: UpdateUserLanguageInput,
  ): Promise<UserLanguage> {
    return this.service.update(requireUser(user), input);
  }

  @Verified()
  @Mutation(() => Boolean)
  async removeUserLanguages(
    @CurrentUser() user: AuthUser | undefined,
    @Args("input") input: RemoveUserLanguagesInput,
  ): Promise<boolean> {
    await this.service.remove(requireUser(user), input);
    return true;
  }
}
