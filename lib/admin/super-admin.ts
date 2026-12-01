import "server-only";
import { superAdminByKey, superAdmins, type SuperAdminKey } from "./admin-account";
import type { Db, Profile } from "./types";

/** Profile (name, photo, stored password, session version) of one super admin account. */
export function profileOf(db: Db, key: SuperAdminKey): Profile {
  if (key === "admin") return db.profile;
  return db.ownerProfile ?? { name: superAdminByKey("owner")?.defaultName ?? "MakerBangla Owner", title: "Owner" };
}

/** Same, for writing: creates the owner's profile on first change. */
export function editableProfile(db: Db, key: SuperAdminKey): Profile {
  if (key === "admin") return db.profile;
  db.ownerProfile ??= profileOf(db, "owner");
  return db.ownerProfile;
}

/** The current password hash: one changed in Settings wins over the environment value. */
export const storedHash = (db: Db, key: SuperAdminKey) => profileOf(db, key).passwordHash ?? superAdminByKey(key)?.passwordHash ?? "";

/** How the shared owner seat ("admin" in assignee pickers and team lists) is shown: the shop owner when configured. */
export function ownerSeat(db: Db) {
  const p = profileOf(db, superAdmins.some((a) => a.key === "owner") ? "owner" : "admin");
  return { id: "admin", name: p.name, photo: p.photo };
}
