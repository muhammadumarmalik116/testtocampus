import { expect, test } from "@playwright/test";
import { makeAdmin, openPayments, signIn, uniqueEmail } from "./helpers";

test("a student signs up, practises, takes the free mock, pays, and gets a pass approved", async ({ browser }) => {
  const studentEmail = uniqueEmail("student");
  const student = await (await browser.newContext()).newPage();
  student.on("dialog", (d) => d.accept());

  // Sign up with an email link and set up the profile.
  await signIn(student, studentEmail, "/dashboard");
  await expect(student.getByText(/Free plan: 25 of 25 practice questions left today/)).toBeVisible();
  await student.goto("/account");
  await student.getByLabel("Your name").fill("Ayesha Khan");
  await student.getByLabel("MDCAT").check();
  await student.getByRole("button", { name: "Save" }).click();
  await expect(student.getByText("Saved.")).toBeVisible();

  // Practice: each answer is checked at once.
  await student.goto("/quizzes?test=mdcat");
  await student.getByLabel("Questions").selectOption("5");
  await student.getByRole("button", { name: "Start" }).click();
  await student.waitForURL(/\/quiz\//);
  for (let i = 0; i < 5; i++) {
    await student.getByRole("group", { name: "Answer options" }).getByRole("button").first().click();
    await expect(student.locator(".review")).toBeVisible();
    if (i < 4) await student.getByRole("button", { name: "Next" }).click();
  }
  await student.getByRole("button", { name: "Finish" }).click();
  await expect(student.getByRole("heading", { name: /out of 5 correct/ })).toBeVisible();

  // The dashboard counts it and the daily allowance drops.
  await student.goto("/dashboard");
  await expect(student.getByText(/Free plan: 20 of 25/)).toBeVisible();
  await expect(student.getByText("questions answered").locator("..")).toContainText("5");

  // Report an error on a question.
  await student.goto("/dashboard/mistakes");
  const report = student.getByRole("button", { name: "Report an error" }).first();
  if (await report.isVisible()) {
    await report.click();
    await student.getByLabel("What is wrong with this question?").fill("Option C also looks right");
    await student.getByRole("button", { name: "Send report" }).click();
    await expect(student.getByText("We will check this question.")).toBeVisible();
  }

  // One free timed mock, then mocks need a pass.
  await student.goto("/quizzes?test=mdcat");
  await student.getByLabel(/Timed mock/).check();
  await student.getByRole("button", { name: "Start" }).click();
  await student.waitForURL(/\/quiz\//);
  await expect(student.getByRole("timer")).toBeVisible();
  await student.getByRole("group", { name: "Answer options" }).getByRole("button").first().click();
  await student.getByRole("button", { name: "Submit mock" }).click();
  await expect(student.getByText(/Rank \d+ of \d+ students/)).toBeVisible();
  await student.goto("/quizzes?test=mdcat");
  await student.getByLabel(/Timed mock/).check();
  await expect(student.getByRole("link", { name: "Unlock unlimited mocks" })).toBeVisible();

  // Pay for the MDCAT Pass.
  await openPayments();
  await student.goto("/checkout/pass_mdcat");
  await student.getByLabel("Easypaisa").check();
  await student.getByLabel("Transaction ID (TID)").fill(`TID${Date.now()}`);
  await student.getByLabel(/Paid from/).fill("03001234567");
  await student.getByLabel(/Screenshot/).setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64") });
  await student.getByRole("button", { name: "Submit payment for approval" }).click();
  await student.waitForURL(/\/account\?paid=1/);
  await expect(student.getByText("pending", { exact: true })).toBeVisible();

  // A student cannot open the admin pages.
  await student.goto("/admin");
  await expect(student.getByRole("heading", { name: "This page is not on the syllabus" })).toBeVisible();

  // The admin approves the payment.
  const adminEmail = uniqueEmail("admin");
  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, adminEmail, "/dashboard");
  await makeAdmin(adminEmail);
  await admin.goto("/admin/payments");
  const row = admin.getByRole("row").filter({ hasText: studentEmail });
  await expect(row.getByRole("link", { name: "Screenshot" })).toBeVisible();
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(row).toHaveCount(0);
  await admin.goto("/admin/reports");
  await expect(admin.locator("h1")).toHaveText("Admin");

  // The student now has the pass: Premium badge, unlimited mocks.
  await student.goto("/dashboard");
  await expect(student.getByText("Your pass is active.")).toBeVisible();
  await expect(student.locator(".premium-pill")).toBeVisible();
  await student.goto("/quizzes?test=mdcat");
  await student.getByLabel(/Timed mock/).check();
  await expect(student.getByText(/Your pass includes unlimited mocks/)).toBeVisible();
});
