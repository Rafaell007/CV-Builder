import type { Db, IdsByName } from "../ids";
import { createAvatarPng } from "./avatar-image";

// The picture of a user comes from their place in `userIds`, which is the order of DEMO_USERS.
// upsert on the user id: a second run replaces the picture with the same picture.
export async function seedDemoAvatars(db: Db, userIds: IdsByName): Promise<void> {
  for (const [index, userId] of [...userIds.values()].entries()) {
    // A plain Uint8Array: the Bytes column type does not accept a Buffer.
    const data = new Uint8Array(createAvatarPng(index + 1));
    await db.avatar.upsert({
      where: { userId },
      update: { data, mimeType: "image/png" },
      create: { userId, data, mimeType: "image/png" },
    });
  }
}
