import { getDatabase } from "@/lib/db";
import { getSettingsFromBindings } from "@/lib/env";
import { processOutbox } from "@/lib/notifications";

async function retryDueNotifications(env: CloudflareEnv): Promise<void> {
  const db = await getDatabase(env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL);
  if (!db) throw new Error("The notification Worker requires DATABASE_URL or a Hyperdrive binding.");

  const summary = await processOutbox(db, getSettingsFromBindings(env), { limit: 50 });
  console.info("[notification-cron] Outbox run finished.", summary);
}

const notificationsCron = {
  scheduled(_controller: ScheduledController, env: CloudflareEnv, context: ExecutionContext) {
    context.waitUntil(retryDueNotifications(env));
  },
};

export default notificationsCron;
