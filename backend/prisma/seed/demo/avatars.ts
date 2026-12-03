import type { Db, IdsByName } from "../ids";
import { idOf } from "../ids";
import { createAvatarPng } from "./avatar-image";
import { DEMO_USERS } from "./demo-users";

// upsert on the user id: a second run replaces the picture with the same picture.
export async function seedDemoAvatars(db: Db, userIds: IdsByName): Promise<void> {
  for (const [index, user] of DEMO_USERS.entries()) {
    // A plain Uint8Array: the Bytes column type does not accept a Buffer.
    const data = new Uint8Array(createAvatarPng(index + 1));
    const userId = idOf(userIds, user.email);
    await db.avatar.upsert({
      where: { userId },
      update: { data, mimeType: "image/png" },
      create: { userId, data, mimeType: "image/png" },
    });
  }
}
