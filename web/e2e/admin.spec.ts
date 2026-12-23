import { expect, test } from "@playwright/test";
import { makeAdmin, signIn, uniqueEmail } from "./helpers";

test("admin sets payment accounts and prices, adds a question and a date, rejects a payment", async ({ browser }) => {
  const adminEmail = uniqueEmail("admin");
  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, adminEmail, "/dashboard");
  await makeAdmin(adminEmail);

  // Payment accounts shown at checkout.
  await admin.goto("/admin/settings");
  await admin.locator("#easypaisa_number").fill("0300 1112223");
  await admin.locator("#easypaisa_name").fill("Test to Campus");
  await admin.locator("#jazzcash_number").fill("");
  await admin.getByRole("button", { name: "Save settings" }).click();
  await admin.waitForLoadState("networkidle");
  await admin.goto("/checkout/season");
  await expect(admin.getByText("0300 1112223")).toBeVisible();
  await expect(admin.getByLabel("JazzCash")).toHaveCount(0);

  // A price change shows on the pricing page.
  await admin.goto("/admin/settings");
  const season = admin.locator("form").filter({ has: admin.locator('input[name="id"][value="season"]') });
  await season.getByLabel("Price (Rs)").fill("1749");
  await season.getByRole("button", { name: "Save" }).click();
  await admin.waitForLoadState("networkidle");
  await admin.goto("/pricing");
  await expect(admin.getByText("Rs 1,749")).toBeVisible();

  // Add a question (unique, so the test can run again on the same database).
  const question = `The unit of power (${Date.now()}) is the:`;
  await admin.goto("/admin/questions/new");
  await admin.getByLabel("Test", { exact: true }).selectOption("ecat");
  await admin.getByLabel("Subject").fill("Physics");
  await admin.getByLabel("Question", { exact: true }).fill(question);
  for (const [i, text] of ["Joule", "Watt", "Newton", "Pascal"].entries()) await admin.getByLabel(`Option ${"ABCD"[i]}`, { exact: true }).fill(text);
  await admin.getByLabel("Option B is correct").check();
  await admin.getByLabel("Explanation").fill("Power is work per second, measured in watts.");
  await admin.getByRole("button", { name: "Save question" }).click();
  await expect(admin.getByText("Question saved.")).toBeVisible();
  await expect(admin.getByRole("cell", { name: question })).toBeVisible();

  // Add a date (also unique).
  const dateTitle = `ECAT registration opens (test ${Date.now()})`;
  await admin.goto("/admin/dates");
  await admin.getByLabel("Date", { exact: true }).fill("2027-02-15");
  await admin.getByLabel("Title").fill(dateTitle);
  await admin.getByRole("button", { name: "Add date" }).click();
  await admin.waitForLoadState("networkidle");
  await admin.goto("/dates");
  await expect(admin.getByText(dateTitle)).toBeVisible();

  // A student's payment is rejected: no pass.
  const studentEmail = uniqueEmail("payer");
  const student = await (await browser.newContext()).newPage();
  await signIn(student, studentEmail, "/checkout/pass_single");
  await student.getByLabel("Choose your test").selectOption("net");
  await student.getByLabel("Transaction ID (TID)").fill(`R${Date.now()}`);
  await student.getByLabel(/Paid from/).fill("03211234567");
  await student.getByRole("button", { name: "Submit payment for approval" }).click();
  await student.waitForURL(/paid=1/);
  await admin.goto("/admin/payments");
  const row = admin.getByRole("row").filter({ hasText: studentEmail });
  await row.getByLabel("Note").fill("No such transaction found");
  await row.getByRole("button", { name: "Reject" }).click();
  await expect(row).toHaveCount(0);
  await student.goto("/account");
  await expect(student.getByText("rejected", { exact: true })).toBeVisible();
  await expect(student.getByText("No such transaction found")).toBeVisible();
  await expect(student.locator(".premium-pill")).toHaveCount(0);
});
