import { registerEnumType } from "@nestjs/graphql";
import { Proficiency } from "../../../generated/prisma/enums";

// Makes the Prisma enum part of the GraphQL schema without exposing Prisma types in resolvers.
// Shared by the CV preview and the languages of a user.
registerEnumType(Proficiency, { name: "Proficiency" });

export { Proficiency };
