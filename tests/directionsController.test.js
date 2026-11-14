import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { getRoute } from "../backend/controllers/DirectionsCodeController.js";
import { jsonResponse, mockRes } from "./helpers/http.js";

const austin = { latitude: 30.27, longitude: -97.74 };
const stop = (i) => ({ latitude: 30.3 + i * 0.01, longitude: -97.7 });

const mapboxRoute = {
  routes: [
    {
      geometry: { type: "LineString", coordinates: [[0, 0], [1, 1]] },
      distance: 1609.34,
      duration: 3600,
      legs: [{ distance: 1609.34, duration: 3600 }],
    },
  ],
};

async function call(body) {
  const res = mockRes();
  await getRoute({ body }, res);
  return res;
}

let fetchMock;

beforeEach(() => {
  process.env.MAPBOX_ACCESS_TOKEN = "test-token";
  mock.method(console, "error", () => {});
  fetchMock = mock.method(globalThis, "fetch", async () => jsonResponse(mapboxRoute));
});

afterEach(() => mock.restoreAll());

describe("getRoute: validation", () => {
  const rejects = (name, body, pattern) =>
    it(name, async () => {
      const res = await call(body);
      assert.equal(res.statusCode, 400);
      assert.match(res.body.error, pattern);
      assert.equal(fetchMock.mock.callCount(), 0);
    });

  rejects("a missing body", undefined, /start/);
  rejects("a missing start", { waypoints: [stop(0)] }, /start/);
  rejects("string coordinates", { start: { latitude: "30", longitude: "-97" }, waypoints: [stop(0)] }, /start/);
  rejects("a start out of range", { start: { latitude: 100, longitude: 0 }, waypoints: [stop(0)] }, /start/);
  rejects("an invalid end", { start: austin, end: { latitude: NaN, longitude: 1 }, waypoints: [stop(0)] }, /end/);
  rejects("no waypoints", { start: austin, waypoints: [] }, /waypoint/);
  rejects("waypoints that aren't an array", { start: austin, waypoints: "x" }, /waypoint/);
  rejects("a waypoint without coordinates", { start: austin, waypoints: [stop(0), { name: "x" }] }, /waypoint/);
  rejects(
    "too many waypoints",
    { start: austin, waypoints: Array.from({ length: 24 }, (_, i) => stop(i)) },
    /At most 23/,
  );
  rejects("a non-boolean roundTrip", { start: austin, waypoints: [stop(0)], roundTrip: "yes" }, /roundTrip/);
});

describe("getRoute: accepted requests", () => {
  it("accepts a start at latitude 0 / longitude 0", async () => {
    const res = await call({ start: { latitude: 0, longitude: 0 }, waypoints: [stop(0)] });
    assert.equal(res.statusCode, 200);
  });

  it("accepts the maximum number of waypoints", async () => {
    const res = await call({
      start: austin,
      waypoints: Array.from({ length: 23 }, (_, i) => stop(i)),
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.stops.length, 23);
  });

  it("builds a one-way route", async () => {
    const res = await call({
      start: austin,
      end: { latitude: 39.74, longitude: -104.99 },
      waypoints: [stop(0)],
      roundTrip: false,
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.distanceMiles, 1);
  });

  it("returns 404 when Mapbox finds no route", async () => {
    fetchMock.mock.mockImplementation(async () => jsonResponse({ routes: [] }));
    const res = await call({ start: austin, waypoints: [stop(0)] });
    assert.equal(res.statusCode, 404);
  });
});
