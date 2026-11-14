import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  interestToCategory,
  resolveInterestCategories,
  resolveSearchParams,
  routeTypeToCategory,
} from "../backend/utils/TripMapping.js";

const MILE = 1609;

describe("resolveSearchParams", () => {
  it("maps route type and trip length", () => {
    assert.deepEqual(
      resolveSearchParams({ routeType: "Coastal drive", tripLength: "1 week" }),
      { category: "beach", radiusMeters: 500 * MILE },
    );
  });

  it("falls back to sensible defaults for unknown values", () => {
    assert.deepEqual(resolveSearchParams({ routeType: "???", tripLength: "???" }), {
      category: "tourist_attraction",
      radiusMeters: 300 * MILE,
    });
  });

  it("has an entry for every route type the form offers", () => {
    for (const type of ["Coastal drive", "Mountain loop", "National parks", "Weekend escape"]) {
      assert.ok(routeTypeToCategory[type], type);
    }
  });
});

describe("resolveInterestCategories", () => {
  it("maps known interests in order", () => {
    assert.deepEqual(resolveInterestCategories(["Food", "Hiking"]), [
      { interest: "Food", category: "restaurant" },
      { interest: "Hiking", category: "trailhead" },
    ]);
  });

  it("drops unknown interests", () => {
    assert.deepEqual(resolveInterestCategories(["Nope", "Music"]), [
      { interest: "Music", category: interestToCategory.Music },
    ]);
  });

  it("collapses repeats so one request can't multiply Mapbox calls", () => {
    assert.equal(resolveInterestCategories(Array(50).fill("Food")).length, 1);
  });

  it("defaults to no interests", () => {
    assert.deepEqual(resolveInterestCategories(), []);
  });
});
