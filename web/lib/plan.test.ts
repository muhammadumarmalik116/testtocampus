import { describe, expect, it } from "vitest";
import { buildWeek, estimateScore, mockEvery, rankTopics } from "./plan";

const stat = (subject: string, topic: string, answered: number, correct: number, questions = 10) => ({ subject, topic, questions, free: 2, answered, correct });
const sections = [{ subject: "Biology", count: 80 }, { subject: "English", count: 20 }];

describe("study plan", () => {
  it("puts weak topics in heavy sections first", () => {
    const r = rankTopics([stat("Biology", "Cells", 20, 19), stat("Biology", "Enzymes", 20, 4), stat("English", "Grammar", 20, 4)], sections);
    expect(r[0].topic).toBe("Enzymes");
    expect(r.map((x) => x.accuracy)).toContain(20);
  });
  it("leaves out subjects that are not in the paper", () => {
    expect(rankTopics([stat("Maths", "Limits", 5, 0)], sections)).toEqual([]);
  });
  it("works for tests without a known paper format", () => {
    expect(rankTopics([stat("Maths", "Limits", 5, 0), stat("Maths", "Sets", 5, 5)], null)[0].topic).toBe("Limits");
  });
  it("one lucky answer does not make a topic strong", () => {
    const r = rankTopics([stat("Biology", "One right", 1, 1), stat("Biology", "Mostly right", 20, 18)], sections);
    expect(r[0].topic).toBe("One right");
  });
  it("plans seven days, with the weekend mock on Saturday and mocks more often near the test", () => {
    const focus = rankTopics([stat("Biology", "A", 0, 0), stat("Biology", "B", 0, 0), stat("Biology", "C", 0, 0)], sections);
    const week = buildWeek({ today: "2026-12-23", examDate: "2027-03-23", daily: 30, focus, weekend: true });
    expect(week).toHaveLength(7);
    expect(week.find((d) => d.date === "2026-12-26")!.tasks.some((t) => t.kind === "weekend")).toBe(true);
    expect(mockEvery(10)).toBeLessThan(mockEvery(200));
  });
  it("stops at the test and keeps the last day light", () => {
    const focus = rankTopics([stat("Biology", "A", 0, 0)], sections);
    const week = buildWeek({ today: "2026-12-23", examDate: "2026-12-26", daily: 30, focus, weekend: false });
    expect(week).toHaveLength(3);
    expect(week[2].tasks.map((t) => t.kind)).toEqual(["revise"]);
    expect(buildWeek({ today: "2026-12-23", examDate: "2026-12-23", daily: 30, focus, weekend: false })).toEqual([]);
  });
});

describe("score estimate", () => {
  it("weights accuracy by the paper and waits for enough answers", () => {
    expect(estimateScore([stat("Biology", "Cells", 10, 5), stat("English", "Grammar", 9, 9)], sections)).toBeNull();
    expect(estimateScore([stat("Biology", "Cells", 10, 5), stat("English", "Grammar", 10, 10)], sections)).toEqual({ score: 60, total: 100 });
    expect(estimateScore([], null)).toBeNull();
  });
});
