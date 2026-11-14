// Needs a real PostgreSQL database with the migrations applied:
//
//   TEST_DB_URL=postgresql://user:pass@localhost:5432/darstrip_test npm test
//
// Skipped otherwise, so `npm test` works without a database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { validRoute } from "./helpers/route.js";

const url = process.env.TEST_DB_URL;

describe("saveTrip cap (PostgreSQL)", { skip: !url && "set TEST_DB_URL to run" }, async () => {
  let db;
  let service;
  const sessions = [];

  if (url) {
    process.env.DB_URL = url;
    delete process.env.DB_SSL;
    db = (await import("../backend/db.js")).default;
    service = await import("../backend/services/TripsService.js");
  }

  const newSession = () => {
    const id = randomUUID();
    sessions.push(id);
    return id;
  };

  after(async () => {
    if (!db) return;
    await db.query("DELETE FROM trips WHERE session_id = ANY($1::text[])", [sessions]);
    await db.end();
  });

  it("never stores more than the cap when saves arrive concurrently", async () => {
    const session = newSession();
    const attempts = service.MAX_TRIPS_PER_SESSION + 25;

    const results = await Promise.all(
      Array.from({ length: attempts }, () => service.saveTrip(session, validRoute())),
    );

    const saved = results.filter(Boolean).length;
    const [{ count }] = await db.all(
      "SELECT count(*)::int AS count FROM trips WHERE session_id = $1",
      [session],
    );

    assert.equal(saved, service.MAX_TRIPS_PER_SESSION);
    assert.equal(count, service.MAX_TRIPS_PER_SESSION);
  });

  it("does not let one session's cap block another", async () => {
    const full = newSession();
    const other = newSession();
    await Promise.all(
      Array.from({ length: service.MAX_TRIPS_PER_SESSION }, () => service.saveTrip(full, validRoute())),
    );

    assert.equal(await service.saveTrip(full, validRoute()), null);
    assert.ok(await service.saveTrip(other, validRoute()));
  });

  it("returns the summary with the generated title", async () => {
    const trip = await service.saveTrip(newSession(), validRoute());
    assert.equal(trip.title, "Austin round trip");
    assert.equal(trip.stopCount, 1);
  });
});
