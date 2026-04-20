import cron from "node-cron";

import { runDailySummaries } from "@/lib/digest-service";

let schedulerInitialized = false;

export function initializeLocalScheduler() {
  if (schedulerInitialized) {
    return;
  }

  schedulerInitialized = true;

  const timezone = process.env.SUMMARY_TIMEZONE ?? "Etc/UTC";

  cron.schedule(
    "0 8 * * *",
    async () => {
      try {
        await runDailySummaries();
      } catch (error) {
        console.error("Daily summary cron failed:", error);
      }
    },
    { timezone }
  );
}
