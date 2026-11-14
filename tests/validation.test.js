import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isValidLatitude,
  isValidLongitude,
  isValidPoint,
  parseCoordinate,
} from "../backend/utils/validation.js";

describe("isValidPoint", () => {
  it("accepts 0 as a coordinate", () => {
    assert.equal(isValidPoint({ latitude: 0, longitude: 0 }), true);
  });

  it("rejects out-of-range, non-numeric and missing values", () => {
    assert.equal(isValidPoint({ latitude: 91, longitude: 0 }), false);
    assert.equal(isValidPoint({ latitude: 0, longitude: -181 }), false);
    assert.equal(isValidPoint({ latitude: "30", longitude: "-97" }), false);
    assert.equal(isValidPoint({ latitude: NaN, longitude: 0 }), false);
    assert.equal(isValidPoint({ latitude: 0 }), false);
    assert.equal(isValidPoint(null), false);
    assert.equal(isValidPoint(undefined), false);
    assert.equal(isValidPoint("30,-97"), false);
  });
});

describe("range checks", () => {
  it("accepts the limits and rejects beyond them", () => {
    assert.equal(isValidLatitude(90), true);
    assert.equal(isValidLatitude(-90), true);
    assert.equal(isValidLatitude(90.0001), false);
    assert.equal(isValidLongitude(180), true);
    assert.equal(isValidLongitude(-180), true);
    assert.equal(isValidLongitude(180.0001), false);
  });
});

describe("parseCoordinate", () => {
  it("parses numeric strings, including 0", () => {
    assert.equal(parseCoordinate("30.5"), 30.5);
    assert.equal(parseCoordinate("-97.74"), -97.74);
    assert.equal(parseCoordinate("0"), 0);
  });

  it("returns NaN for anything else", () => {
    for (const value of ["", "  ", "abc", undefined, null, ["1", "2"], {}, 5]) {
      assert.ok(Number.isNaN(parseCoordinate(value)), `value: ${String(value)}`);
    }
  });
});
