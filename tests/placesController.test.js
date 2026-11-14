import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { getNearbyPlaces } from "../backend/controllers/PlacesCodeController.js";
import { errorResponse, feature, jsonResponse, mockRes } from "./helpers/http.js";

const base = { latitude: "30.27", longitude: "-97.74", routeType: "Coastal drive" };

async function call(query) {
  const res = mockRes();
  await getNearbyPlaces({ query }, res);
  return res;
}

beforeEach(() => {
  process.env.MAPBOX_ACCESS_TOKEN = "test-token";
  mock.method(console, "error", () => {});
});

afterEach(() => mock.restoreAll());

describe("getNearbyPlaces: input validation (no Mapbox call is made)", () => {
  const rejects = (name, query, pattern) =>
    it(name, async () => {
      const fetchMock = mock.method(globalThis, "fetch", async () => {
        throw new Error("fetch should not be called");
      });
      const res = await call(query);
      assert.equal(res.statusCode, 400);
      assert.match(res.body.error, pattern);
      assert.equal(fetchMock.mock.callCount(), 0);
    });

  rejects("missing params", {}, /Missing required/);
  rejects("non-numeric latitude", { ...base, latitude: "abc" }, /valid numbers/);
  rejects("latitude out of range", { ...base, latitude: "91" }, /valid numbers/);
  rejects("longitude out of range", { ...base, longitude: "181" }, /valid numbers/);
  rejects("a repeated latitude param", { ...base, latitude: ["1", "2"] }, /valid numbers/);
  rejects("a repeated routeType param", { ...base, routeType: ["a", "b"] }, /routeType/);
  rejects("a repeated tripLength param", { ...base, tripLength: ["a", "b"] }, /tripLength/);
  rejects("endLatitude without endLongitude", { ...base, endLatitude: "40" }, /both be valid/);
  rejects("a non-numeric end", { ...base, endLatitude: "x", endLongitude: "y" }, /both be valid/);
});

describe("getNearbyPlaces: with Mapbox stubbed", () => {
  it("accepts a latitude of 0", async () => {
    mock.method(globalThis, "fetch", async () =>
      jsonResponse({ features: [feature("Equator Cafe", 0.1, 0.1)] }),
    );
    const res = await call({ ...base, latitude: "0", longitude: "0" });
    assert.equal(res.statusCode, 200);
  });

  it("handles a repeated interests param without throwing", async () => {
    mock.method(globalThis, "fetch", async () =>
      jsonResponse({ features: [feature("Place", 30.3, -97.7)] }),
    );
    const res = await call({ ...base, interests: ["Food", "Hiking"] });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.interests, ["Food", "Hiking"]);
  });

  it("runs one search per distinct interest, however often it repeats", async () => {
    const fetchMock = mock.method(globalThis, "fetch", async () =>
      jsonResponse({ features: [feature("Place", 30.3, -97.7)] }),
    );
    const res = await call({ ...base, interests: "Food,Food,Food,Food" });
    assert.equal(res.statusCode, 200);
    // The route-type search plus a single Food search (round trip = one anchor).
    assert.equal(fetchMock.mock.callCount(), 2);
  });

  it("reports searches Mapbox rejected instead of hiding them", async () => {
    mock.method(globalThis, "fetch", async (url) =>
      String(url).includes("/category/restaurant")
        ? errorResponse(422)
        : jsonResponse({ features: [feature("Beach", 30.3, -97.7)] }),
    );
    const res = await call({ ...base, interests: "Food" });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.failedSearches, ["Food"]);
    assert.equal(res.body.places.length, 1);
  });

  it("returns 502 when every search fails", async () => {
    mock.method(globalThis, "fetch", async () => errorResponse(500));
    const res = await call(base);
    assert.equal(res.statusCode, 502);
  });

  it("returns 404 when nothing is in range", async () => {
    mock.method(globalThis, "fetch", async () => jsonResponse({ features: [] }));
    const res = await call(base);
    assert.equal(res.statusCode, 404);
  });
});
