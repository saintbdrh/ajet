import type { AdminRole } from "@/lib/admin";
import { hasRole } from "@/lib/admin-dev";
import type { Database } from "@/lib/db";

type StaffAuthorization = { email: string; role: AdminRole; extraRoles?: readonly AdminRole[] };

/**
 * The role the database's row security sees (migration 0006 allows owner and dispatcher to read flight legs). Someone
 * with dispatcher as a combined role acts as a dispatcher here; otherwise their main role, unchanged.
 */
const databaseRole = (who: StaffAuthorization): AdminRole =>
  who.role === "owner" ? "owner" : hasRole(who, "dispatcher") ? "dispatcher" : who.role;

export async function withStaffDatabase<T>(
  db: Database,
  authorization: StaffAuthorization,
  run: (tx: Database) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.prepare("SELECT set_config('app.staff_role', ?, true), set_config('app.actor_email', ?, true)")
      .bind(databaseRole(authorization), authorization.email).run();
    return run(tx);
  });
}
