import { describe, it, expect } from "vitest";
import { daysLeft, todayInPakistan, daysLabel, formatDate } from "./dates";

describe("dates in Pakistan time", () => {
  it("uses Pakistan's date even when UTC is still the day before", () => {
    // 20:00 UTC on 19 Dec is 01:00 on 20 Dec in Pakistan
    expect(todayInPakistan(new Date("2026-12-19T20:00:00Z"))).toBe("2026-12-20");
  });
  it("counts whole days", () => {
    const now = new Date("2026-12-19T05:00:00Z");
    expect(daysLeft("2026-12-19", now)).toBe(0);
    expect(daysLeft("2026-12-20", now)).toBe(1);
    expect(daysLeft("2027-01-04", now)).toBe(16);
    expect(daysLeft("2026-12-18", now)).toBe(-1);
  });
  it("labels", () => {
    expect(daysLabel(0)).toBe("Today");
    expect(daysLabel(1)).toBe("Tomorrow");
    expect(daysLabel(5)).toBe("5 days left");
    expect(formatDate("2026-12-20")).toBe("20 Dec 2026");
  });
});
