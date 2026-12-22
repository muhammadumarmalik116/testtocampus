import { expect, test } from "@playwright/test";
import { makeAdmin, service, signIn, uniqueEmail } from "./helpers";

test("daily challenge: play, rank, leaderboard, then wrong answers come back for revision", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const email = uniqueEmail("daily");

  // Signed-out visitors can look, and are asked to sign in to play.
  await page.goto("/daily?test=fast");
  await expect(page.getByRole("link", { name: "Sign in free to play" })).toBeVisible();

  await signIn(page, email, "/dashboard");
  await page.goto("/account");
  await page.getByLabel("Your name").fill("Bilal Ahmed");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.goto("/daily?test=fast");
  await page.getByRole("button", { name: "Start the challenge" }).click();
  await page.waitForURL(/\/quiz\//);
  // Answer every question with the first option; no answers are shown until the end.
  const { data: user } = await service.from("profiles").select("id").eq("email", email).single();
  const { data: attempt } = await service.from("quiz_attempts").select("question_ids").eq("user_id", user!.id).single();
  const total = attempt!.question_ids.length;
  for (let i = 0; i < total; i++) {
    await page.getByRole("group", { name: "Answer options" }).getByRole("button").first().click();
    await expect(page.locator(".review")).toHaveCount(0);
    if (i < total - 1) await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "Submit challenge" }).click();
  await expect(page.getByRole("link", { name: "See the leaderboard" })).toBeVisible();
  await page.goto("/daily?test=fast");
  await expect(page.locator("tr.me")).toContainText("Bilal A. (you)");
  await expect(page.getByRole("button", { name: "See my result" })).toBeVisible();

  // Nothing is due on the first day. Move the queue to today and revise.
  await page.goto("/revise");
  await expect(page.getByText("All caught up.")).toBeVisible();
  const { data: queue } = await service.from("review_queue").update({ due_on: "2026-01-01" }).eq("user_id", user!.id).select();
  expect(queue!.length).toBeGreaterThan(0);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await page.goto("/revise");
  await page.getByRole("button", { name: `Revise ${queue!.length} now` }).click();
  await page.waitForURL(/\/quiz\//);
  await page.getByRole("group", { name: "Answer options" }).getByRole("button").first().click();
  await expect(page.locator(".review")).toBeVisible();
});

test("admin posts and deletes news, and everyone can read it", async ({ page, browser }) => {
  const email = uniqueEmail("news");
  await signIn(page, email, "/dashboard");
  await makeAdmin(email);
  const title = `Rumour test ${Date.now()}`;
  await page.goto("/admin/news");
  await page.getByLabel("Label").selectOption("rumour");
  await page.getByLabel("Headline").fill(title);
  await page.getByLabel("Details").fill("No official notice says this.");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("cell", { name: title })).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/news");
  await expect(visitor.getByRole("heading", { name: title })).toBeVisible();

  await page.getByRole("row").filter({ hasText: title }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("cell", { name: title })).toHaveCount(0);
});

test("the app can be installed and shows an offline page", async ({ page, context, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.goto("/dates");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
});
