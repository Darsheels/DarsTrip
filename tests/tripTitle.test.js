import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTitle, cityName as backendCityName } from "../backend/utils/TripTitle.js";
import { cityName as frontendCityName, tripTitle } from "../src/utils/format.js";

const cases = [
  {
    route: {
      start: { label: "Austin, Texas, United States" },
      end: { label: "Denver, Colorado, United States" },
    },
    title: "Austin to Denver",
  },
  {
    route: { start: { label: "Austin, Texas, United States" }, end: null },
    title: "Austin round trip",
  },
  { route: { start: { label: "" }, end: null }, title: "Your start round trip" },
  { route: { start: {}, end: null }, title: "Your start round trip" },
  {
    route: { start: { label: "Austin, Texas" }, end: { label: "" } },
    title: "Austin round trip",
  },
];

// The frontend and backend each keep a copy of this logic (the backend never
// imports from src/). This test is what keeps the two from drifting apart.
describe("trip title", () => {
  for (const { route, title } of cases) {
    it(`"${title}" is the same on the frontend and the backend`, () => {
      assert.equal(buildTitle(route), title);
      assert.equal(tripTitle(route), title);
    });
  }

  it("cityName agrees on both sides", () => {
    for (const label of ["Austin, Texas, United States", "  Paris , France", "", undefined, null]) {
      assert.equal(backendCityName(label), frontendCityName(label));
    }
  });
});
