import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

// Automated accessibility check (WCAG 2.1 AA rules) in light and dark mode.
// Animations are turned off so colours are measured at their final values.
test.use({ contextOptions: { reducedMotion: "reduce" } });
const PUBLIC = ["/", "/tests", "/tests/net", "/dates", "/prep", "/calculator", "/pricing", "/about", "/quizzes", "/login", "/terms", "/daily", "/news", "/offline", "/mock", "/mcqs", "/mcqs/mdcat/biology", "/corrections"];

for (const theme of ["light", "dark"]) {
  test(`public pages pass axe in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const path of PUBLIC) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations.map((v) => `${path}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
    }
  });
}

test("signed-in pages pass axe", async ({ page }) => {
  await signIn(page, uniqueEmail("a11y"), "/dashboard");
  for (const path of ["/dashboard", "/account", "/checkout/season", "/dashboard/mistakes", "/revise", "/daily", "/plan", "/topics?test=mdcat"]) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${path}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
  }
});
