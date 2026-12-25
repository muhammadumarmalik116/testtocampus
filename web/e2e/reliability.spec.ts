import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

test("public pages come from the cache with security headers", async ({ request }) => {
  for (const path of ["/", "/tests", "/tests/mdcat", "/dates", "/news", "/pricing", "/mcqs", "/mcqs/mdcat/biology", "/corrections"]) {
    await request.get(path);
    const h = (await request.get(path)).headers();
    expect(h["cache-control"], path).toContain("s-maxage=300");
    expect(h["set-cookie"], path).toBeUndefined();
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"], path).toBe("DENY");
  }
  for (const path of ["/login", "/quizzes", "/mock", "/daily", "/api/me"]) {
    expect((await request.get(path)).headers()["cache-control"], path).toContain("no-store");
  }
});

test("login never sends anyone to another website", async ({ page }) => {
  await signIn(page, uniqueEmail("redirect"));
  for (const next of ["/\\example.com", "//example.com", "/%09/example.com"]) {
    await page.goto(`/login?next=${next}`);
    await expect(page).toHaveURL(/localhost:3000\/dashboard/);
  }
});

test("a cached page still shows the signed-in menu, and signing out removes it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
  await signIn(page, uniqueEmail("menu"));
  await page.goto("/dates");
  await expect(page.getByRole("banner").getByRole("link", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeHidden();
  expect(await (await page.request.get("/dates")).text()).not.toContain("menu.");
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("a lost connection does not lose quiz answers", async ({ page, context }) => {
  await signIn(page, uniqueEmail("offline"), "/daily");
  await page.getByRole("button", { name: "Start the challenge" }).click();
  await page.waitForURL(/\/quiz\//);
  const options = page.getByRole("group", { name: "Answer options" }).getByRole("button");
  await options.first().click();
  await context.setOffline(true);
  await expect(page.getByText("You are offline.")).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Submit challenge" }).click();
  await expect(page.getByText("No connection. Your answers are saved")).toBeVisible();
  await context.setOffline(false);
  await expect(options.first()).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Submit challenge" }).click();
  await expect(page.getByRole("heading", { name: /out of 10 correct/ })).toBeVisible();
});

test("a public page opened before can be read offline", async ({ page, context }) => {
  await page.goto("/dates");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.goto("/dates");
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match("/dates")))).toBe(true);
  await context.setOffline(true);
  await page.goto("/dates");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Dates");
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("offline");
  await context.setOffline(false);
});

test.describe("hosting", () => {
  test.use({ serviceWorkers: "block" });   // it would answer before page.route can change the page

  // Netlify adds a comment to <head> and a script after </html>. Neither may cost a visitor their theme or menu.
  for (const [name, change] of [
    ["Netlify's additions", (html: string) => html.replace(/(<meta charSet="utf-8"\/>)/i, "$1\n<!-- hosted on Netlify -->") + '<script async src="/sw.js?hud"></script>'],
    ["a page React has to rebuild", (html: string) => html.replace(/<a class="skip"(.*?)<\/a>/, '<b class="skip"$1</b>')],
  ] as const) {
    test(`theme and signed-in menu survive ${name}`, async ({ page }) => {
      await signIn(page, uniqueEmail("hosted"));
      await page.evaluate(() => localStorage.setItem("theme", "dark"));
      const errors: string[] = [];
      let changed = false;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/dates", async (route) => {
        const response = await route.fetch();
        const html = await response.text();
        expect(change(html)).not.toBe(html);
        changed = true;
        await route.fulfill({ response, body: change(html) });
      });
      await page.goto("/dates");
      await page.waitForLoadState("networkidle");
      expect(changed).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(page.getByRole("banner").getByRole("link", { name: "Dashboard" })).toBeVisible();
      if (name.startsWith("Netlify")) expect(errors.filter((e) => /#418|[Hh]ydrat/.test(e))).toEqual([]);
      else expect(errors.join()).toMatch(/#418|[Hh]ydrat/);
    });
  }
});
