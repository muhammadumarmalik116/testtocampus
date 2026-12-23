import { describe, it, expect } from "vitest";
import { aggregate, FORMULAS } from "./merit";

describe("aggregate", () => {
  it("NUST: 150/200 test, 900/1100 HSSC, 1000/1100 matric", () => {
    const r = aggregate([75, 15, 10], [[150, 200], [900, 1100], [1000, 1100]]);
    if ("error" in r) throw new Error(r.error);
    expect(r.points.map((p) => p.toFixed(2))).toEqual(["56.25", "12.27", "9.09"]);
    expect(r.total.toFixed(2)).toBe("77.61");
  });
  it("weights must add up to 100", () => {
    expect(aggregate([50, 40, 5], [[1, 1], [1, 1], [1, 1]])).toEqual({ error: "The three weightages must add up to 100." });
  });
  it("obtained cannot be more than total, and nothing may be blank", () => {
    const msg = { error: "Fill every box. Obtained marks cannot be more than the total." };
    expect(aggregate([50, 40, 10], [[120, 100], [1, 1], [1, 1]])).toEqual(msg);
    expect(aggregate([50, 40, 10], [[NaN, 100], [1, 1], [1, 1]])).toEqual(msg);
  });
  it("keeps the old site's formulas", () => {
    expect(FORMULAS.map((f) => f.name)).toContain("NUST (NET)");
  });
});
