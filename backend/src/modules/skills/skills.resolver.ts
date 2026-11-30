import { ParseUUIDPipe } from "@nestjs/common";
import { Args, ID, Mutation, Query, Resolver } from "@nestjs/graphql";
import { Roles } from "../../common/auth";
import { ListArgs } from "../../common/pagination";
import { Role } from "../auth/models/role.enum";
import { EnvironmentSkill } from "../projects/models/environment-skill";
import { CreateSkillInput } from "./dto/create-skill.input";
import { UpdateSkillInput } from "./dto/update-skill.input";
import { Skill } from "./models/skill";
import { SkillCategory } from "./models/skill-category";
import { SkillPage } from "./models/skill-page";
import { SkillsService } from "./skills.service";

/**
 * The skills catalog is managed by admins only (PLAN.md §8), so every operation has `@Roles(Role.ADMIN)`, except
 * `skillOptions`: a user picks their own skills on the Skills page, so it is for every signed-in user. New operations
 * need their own `@Roles`: there is none on the class.
 */
@Resolver(() => Skill)
export class SkillsResolver {
  constructor(private readonly service: SkillsService) {}

  /** Every skill as `{ id, name }`, for the Environment field of the project forms. */
  @Roles(Role.ADMIN)
  @Query(() => [EnvironmentSkill], { name: "skills" })
  list(): Promise<EnvironmentSkill[]> {
    return this.service.list();
  }

  /** Every skill with its category, for the Add skill modal of a user. Open to every signed-in user. */
  @Query(() => [Skill], { name: "skillOptions" })
  listOptions(): Promise<Skill[]> {
    return this.service.listOptions();
  }

  /** One page of the catalog for the admin Skills page. */
  @Roles(Role.ADMIN)
  @Query(() => SkillPage, { name: "skillCatalog" })
  listPage(@Args() args: ListArgs): Promise<SkillPage> {
    return this.service.listPage(args);
  }

  @Roles(Role.ADMIN)
  @Query(() => [SkillCategory], { name: "skillCategories" })
  listCategories(): Promise<SkillCategory[]> {
    return this.service.listCategories();
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Skill)
  createSkill(@Args("input") input: CreateSkillInput): Promise<Skill> {
    return this.service.create(input);
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Skill)
  updateSkill(@Args("input") input: UpdateSkillInput): Promise<Skill> {
    return this.service.update(input);
  }

  @Roles(Role.ADMIN)
  @Mutation(() => Boolean)
  async deleteSkill(@Args("id", { type: () => ID }, ParseUUIDPipe) id: string): Promise<boolean> {
    await this.service.delete(id);
    return true;
  }
}
