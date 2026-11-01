import db from "./db.js";

try {
  const rows = await db.all("SELECT now() AS time, current_database() AS db");
  console.log(rows[0]);
} catch (err) {
  console.error("Database check failed:", err.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
