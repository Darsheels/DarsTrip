import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  distanceToSegmentKm,
  haversineKm,
  interpolate,
  progressAlong,
} from "../backend/utils/geo.js";

const pt = (latitude, longitude) => ({ latitude, longitude });

describe("haversineKm", () => {
  it("is 0 for the same point", () => {
    assert.equal(haversineKm(pt(30, -97), pt(30, -97)), 0);
  });

  it("is about 111.2 km per degree of latitude", () => {
    assert.ok(Math.abs(haversineKm(pt(0, 0), pt(1, 0)) - 111.19) < 0.5);
  });

  it("is symmetric", () => {
    const a = pt(30.27, -97.74);
    const b = pt(39.74, -104.99);
    assert.ok(Math.abs(haversineKm(a, b) - haversineKm(b, a)) < 1e-9);
  });

  it("puts Austin and Denver roughly 1,200 km apart", () => {
    const km = haversineKm(pt(30.27, -97.74), pt(39.74, -104.99));
    assert.ok(km > 1150 && km < 1250, `got ${km}`);
  });
});

describe("interpolate", () => {
  it("returns the endpoints at t=0 and t=1 and the midpoint at t=0.5", () => {
    const a = pt(10, 20);
    const b = pt(20, 40);
    assert.deepEqual(interpolate(a, b, 0), a);
    assert.deepEqual(interpolate(a, b, 1), b);
    assert.deepEqual(interpolate(a, b, 0.5), pt(15, 30));
  });
});

describe("progressAlong", () => {
  const start = pt(0, 0);
  const end = pt(0, 10);

  it("is ~0.5 for a point halfway along the line", () => {
    assert.ok(Math.abs(progressAlong(start, end, pt(0, 5)) - 0.5) < 1e-9);
  });

  it("clamps points behind the start and past the end", () => {
    assert.equal(progressAlong(start, end, pt(0, -5)), 0);
    assert.equal(progressAlong(start, end, pt(0, 20)), 1);
  });

  it("ignores sideways offset", () => {
    assert.ok(Math.abs(progressAlong(start, end, pt(3, 5)) - 0.5) < 1e-9);
  });

  it("is 0 when start and end are the same point", () => {
    assert.equal(progressAlong(start, start, pt(1, 1)), 0);
  });
});

describe("distanceToSegmentKm", () => {
  const start = pt(0, 0);
  const end = pt(0, 10);

  it("is ~0 for a point on the segment", () => {
    assert.ok(distanceToSegmentKm(start, end, pt(0, 4)) < 0.001);
  });

  it("is the perpendicular distance for a point beside the segment", () => {
    const km = distanceToSegmentKm(start, end, pt(1, 5));
    assert.ok(Math.abs(km - 111.19) < 0.5, `got ${km}`);
  });

  it("measures from the nearest endpoint for points past the end", () => {
    const km = distanceToSegmentKm(start, end, pt(0, 11));
    assert.ok(Math.abs(km - 111.19) < 0.5, `got ${km}`);
  });
});
