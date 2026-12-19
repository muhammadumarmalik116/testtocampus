import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { buildSeed, loadSiteData } from "./build-seed.mjs";

const dataSrc = readFileSync(new URL("../../js/data.js", import.meta.url), "utf8");
const questionsSrc = readFileSync(new URL("../../js/questions.js", import.meta.url), "utf8");

describe("buildSeed", () => {
  const { tests, events, quizzes } = loadSiteData(dataSrc, questionsSrc);
  const sql = buildSeed(dataSrc, questionsSrc);

  it("reads all 10 tests and every event from the old site", () => {
    expect(tests).toHaveLength(10);
    expect(events.length).toBeGreaterThan(10);
  });

  it("inserts every test, event and question", () => {
    expect(sql).toContain("('mdcat', 'MDCAT'");
    for (const e of events) expect(sql).toContain(e.title.replace(/'/g, "''"));
    const total = Object.values(quizzes).reduce((n, q) => n + q.questions.length, 0);
    const rows = sql.split("\n").filter((l) => /::text\[\], [0-3], /.test(l));
    expect(rows).toHaveLength(total);
  });

  it("escapes single quotes", () => {
    expect(sql).toContain("'Honest'' starts with a vowel sound.'");
  });

  it("adds plans and settings", () => {
    expect(sql).toContain("'free_daily_questions'");
    expect(sql).toContain("insert into public.plans"); expect(sql).toContain("('season', 'All-Tests Season Pass'");
  });
});

describe("option shuffling", () => {
  it("does not always put the right answer first", () => {
    const sql = buildSeed(dataSrc, questionsSrc);
    const corrects = [...sql.matchAll(/::text\[\], ([0-3]), /g)].map((m) => Number(m[1]));
    expect(new Set(corrects).size).toBe(4);
  });
});

describe("mock formats", () => {
  it("adds the MDCAT 180-question format", () => {
    const sql = buildSeed(dataSrc, questionsSrc);
    expect(sql).toMatch(/update public.tests set mock_format = '.*"Biology","count":81.*'::jsonb where id = 'mdcat'/);
  });
});
