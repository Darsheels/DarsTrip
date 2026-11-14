import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_GEOMETRY_POINTS,
  MAX_STOPS,
  getDurationMinutes,
  validateRoute,
} from "../backend/utils/TripValidation.js";
import { validRoute } from "./helpers/route.js";

const stop = (overrides = {}) => ({ ...validRoute().stops[0], ...overrides });

describe("validateRoute: accepts", () => {
  it("a complete round trip", () => {
    assert.equal(validateRoute(validRoute()), null);
  });

  it("a one-way trip", () => {
    const route = validRoute({
      end: { latitude: 39.74, longitude: -104.99, label: "Denver, Colorado" },
      trip: { routeType: "Mountain loop", tripLength: "1 week", interests: [] },
    });
    assert.equal(validateRoute(route), null);
  });

  it("a route with no legs, no trip and durationHours only", () => {
    const route = validRoute({ legs: undefined, trip: undefined, durationMinutes: undefined });
    assert.equal(validateRoute(route), null);
  });

  it("coordinates at 0,0", () => {
    const route = validRoute({
      start: { latitude: 0, longitude: 0, label: "Null Island" },
    });
    assert.equal(validateRoute(route), null);
  });
});

describe("validateRoute: rejects", () => {
  const bad = (name, route, pattern) =>
    it(name, () => {
      const problem = validateRoute(route);
      assert.ok(problem, "expected a validation error");
      if (pattern) assert.match(problem, pattern);
    });

  bad("a non-object body", "route", /route object/);
  bad("an array body", [], /route object/);
  bad("null", null, /route object/);
  bad("a start without coordinates", validRoute({ start: { label: "x" } }), /start/);
  bad("a start out of range", validRoute({ start: { latitude: 95, longitude: 0 } }), /start/);
  bad("an over-long label", validRoute({ start: { latitude: 1, longitude: 1, label: "x".repeat(301) } }), /start\.label/);
  bad("an invalid end", validRoute({ end: { latitude: "a", longitude: 1 } }), /end/);
  bad("no stops", validRoute({ stops: [] }), /non-empty/);
  bad("too many stops", validRoute({ stops: Array.from({ length: MAX_STOPS + 1 }, () => stop()) }), /at most/);
  bad("a stop whose name is an object", validRoute({ stops: [stop({ name: { x: 1 } })] }), /name/);
  bad("a stop with a blank name", validRoute({ stops: [stop({ name: "  " })] }), /name/);
  bad("a stop with a non-string address", validRoute({ stops: [stop({ address: 5 })] }), /address/);
  bad("a stop without a reason", validRoute({ stops: [stop({ reason: undefined })] }), /reason/);
  bad("a stop with NaN distanceKm", validRoute({ stops: [stop({ distanceKm: NaN })] }), /distanceKm/);
  bad("a stop with negative distanceKm", validRoute({ stops: [stop({ distanceKm: -1 })] }), /distanceKm/);
  bad("legs that aren't an array", validRoute({ legs: "x" }), /legs/);
  bad("too many legs", validRoute({ legs: Array(5).fill({ distanceMiles: 1, durationMinutes: 1 }) }), /legs/);
  bad("a leg with a bad number", validRoute({ legs: [{ distanceMiles: "1", durationMinutes: 1 }] }), /leg/);
  bad("geometry of the wrong type", validRoute({ geometry: { type: "Point", coordinates: [0, 0] } }), /geometry/);
  bad("geometry with one point", validRoute({ geometry: { type: "LineString", coordinates: [[0, 0]] } }), /geometry/);
  bad(
    "geometry with a malformed coordinate",
    validRoute({ geometry: { type: "LineString", coordinates: [[0, 0], ["a", 1]] } }),
    /pairs/,
  );
  bad(
    "geometry with an out-of-range coordinate",
    validRoute({ geometry: { type: "LineString", coordinates: [[0, 0], [200, 1]] } }),
    /pairs/,
  );
  bad(
    "geometry with too many points",
    validRoute({
      geometry: {
        type: "LineString",
        coordinates: Array.from({ length: MAX_GEOMETRY_POINTS + 1 }, () => [0, 0]),
      },
    }),
    /between 2 and/,
  );
  bad("a negative distance", validRoute({ distanceMiles: -1 }), /distanceMiles/);
  bad("no usable duration", validRoute({ durationMinutes: undefined, durationHours: undefined }), /duration/);
  bad("a trip that is an array", validRoute({ trip: [] }), /trip/);
  bad("interests that aren't strings", validRoute({ trip: { interests: [1] } }), /interests/);
  bad("too many interests", validRoute({ trip: { interests: Array(21).fill("Food") } }), /interests/);
});

describe("getDurationMinutes", () => {
  it("prefers durationMinutes, falls back to durationHours, else null", () => {
    assert.equal(getDurationMinutes({ durationMinutes: 12.4 }), 12);
    assert.equal(getDurationMinutes({ durationHours: 1.5 }), 90);
    assert.equal(getDurationMinutes({ durationMinutes: -1, durationHours: 1 }), 60);
    assert.equal(getDurationMinutes({}), null);
  });
});
