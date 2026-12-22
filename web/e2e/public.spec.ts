import { expect, test } from "@playwright/test";

test("public pages load without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const [path, heading] of [["/", "Every entry test."], ["/tests", "Entry Tests"], ["/tests/mdcat", "MDCAT"], ["/dates", "Test Dates"],
    ["/prep", "Prep Material"], ["/calculator", "Aggregate Calculator"], ["/pricing", "Pricing"], ["/about", "About & Contact"], ["/quizzes", "Quizzes & Mock Tests"], ["/daily", "Daily Challenge"], ["/news", "news"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
  }
  expect(errors).toEqual([]);
});

test("search and compare tests", async ({ page }) => {
  await page.goto("/tests?q=nust");
  await expect(page.getByText(/Showing 1 of 10 tests/)).toBeVisible();
  await page.getByLabel("Search tests").fill("");
  await page.getByRole("button", { name: "Medical" }).click();
  await page.getByRole("checkbox", { name: "Compare" }).first().check();
  await page.getByRole("checkbox", { name: "Compare" }).nth(1).check();
  await expect(page.getByRole("heading", { name: "Comparison" })).toBeVisible();
});

test("calculator works out the NUST aggregate", async ({ page }) => {
  await page.goto("/calculator");
  await page.getByLabel("Entry test: obtained").fill("150");
  await page.getByLabel("Intermediate: obtained").fill("900");
  await page.getByLabel("Matric: obtained").fill("1000");
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(page.getByText("77.61%")).toBeVisible();
});

test("calendar file for a date", async ({ page, request }) => {
  await page.goto("/dates");
  const href = await page.getByRole("link", { name: "Add to calendar" }).first().getAttribute("href");
  const res = await request.get(href!);
  expect(res.headers()["content-type"]).toContain("text/calendar");
  expect(await res.text()).toContain("BEGIN:VEVENT");
});

test("contact form sends a message", async ({ page }) => {
  await page.goto("/about");
  await page.getByLabel("Name").fill("Test Student");
  await page.getByLabel("Email").fill("student@example.com");
  await page.getByLabel("Message").fill("When will NET-3 registration open?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Your message has been sent.")).toBeVisible();
});

test("signed-out visitors are sent to sign in", async ({ page }) => {
  for (const path of ["/dashboard", "/account", "/checkout/season", "/admin", "/dashboard/mistakes", "/revise"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/[/]/g, "%2F")}`));
  }
});
