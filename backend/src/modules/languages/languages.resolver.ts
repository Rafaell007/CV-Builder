import { ParseUUIDPipe } from "@nestjs/common";
import { Args, ID, Mutation, Query, Resolver } from "@nestjs/graphql";
import { Roles } from "../../common/auth";
import { ListArgs } from "../../common/pagination";
import { Role } from "../auth/models/role.enum";
import { LanguagesService } from "./languages.service";
import { CreateLanguageInput } from "./dto/create-language.input";
import { UpdateLanguageInput } from "./dto/update-language.input";
import { Language } from "./models/language";
import { LanguagePage } from "./models/language-page";

/**
 * The language catalog is managed by admins only (PLAN.md §8), so every operation has `@Roles(Role.ADMIN)`, except
 * `languageOptions`: a user picks their own languages on the Languages page, so it is for every signed-in user. New
 * operations need their own `@Roles`: there is none on the class.
 */
@Resolver(() => Language)
export class LanguagesResolver {
  constructor(private readonly service: LanguagesService) {}

  /** Every language, for the Add language modal of a user. Open to every signed-in user. */
  @Query(() => [Language], { name: "languageOptions" })
  listOptions(): Promise<Language[]> {
    return this.service.listOptions();
  }

  /** One page of the catalog for the admin Languages page. */
  @Roles(Role.ADMIN)
  @Query(() => LanguagePage, { name: "languages" })
  list(@Args() args: ListArgs): Promise<LanguagePage> {
    return this.service.list(args);
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Language)
  createLanguage(@Args("input") input: CreateLanguageInput): Promise<Language> {
    return this.service.create(input);
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Language)
  updateLanguage(@Args("input") input: UpdateLanguageInput): Promise<Language> {
    return this.service.update(input);
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Boolean)
  async deleteLanguage(
    @Args("id", { type: () => ID }, ParseUUIDPipe) id: string,
  ): Promise<boolean> {
    await this.service.delete(id);
    return true;
  }
}
