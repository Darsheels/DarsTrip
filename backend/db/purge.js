// Deletes saved trips older than TRIP_RETENTION_DAYS (default 90).
//
//   npm run db:purge
//
// Trips belong to anonymous browser sessions, so abandoned ones would
// otherwise pile up forever. Run this on a schedule (cron, your host's job
// runner) rather than at startup.
import db from "../db.js";

const DEFAULT_RETENTION_DAYS = 90;

const parsed = Number.parseInt(process.env.TRIP_RETENTION_DAYS ?? "", 10);
const retentionDays =
  Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_RETENTION_DAYS;

try {
  const result = await db.query(
    "DELETE FROM trips WHERE created_at < now() - make_interval(days => $1::int)",
    [retentionDays],
  );
  console.log(
    `Deleted ${result.rowCount} trip(s) older than ${retentionDays} days.`,
  );
} catch (err) {
  console.error("Purge failed:", err.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
