import { expect, test, type Page } from "@playwright/test";
import { makeAdmin, openPayments, service, signIn, uniqueEmail } from "./helpers";

// The weekend mock opens Friday to Sunday; tests move it to any day they run on.
const today = () => new Date(Date.now() + 5 * 3600_000);   // Pakistan time
const setWindow = (first_day: number, days: number) => service.from("app_settings").upsert({ key: "weekly_mock", value: { first_day, days } });
const answerFirst = (page: Page) => page.getByRole("group", { name: "Answer options" }).getByRole("button").first().click();

test("study plan and topic practice", async ({ page }) => {
  // A topic to practise (the shared test questions have none).
  const topic = `Kinematics ${Date.now()}`;
  const { error } = await service.from("questions").insert([0, 1].map((i) => ({
    test_id: "net", subject: "Physics", topic, body: `${topic} question ${i}?`, options: ["Right", "B", "C", "D"], correct: 0, explanation: "Because.", is_premium: false,
  })));
  expect(error).toBeNull();
  await signIn(page, uniqueEmail("planner"), "/plan");
  await page.getByLabel(/Which test/).selectOption("net");
  await page.getByLabel("When is it?").fill(new Date(Date.now() + 40 * 86400_000).toISOString().slice(0, 10));
  await page.getByLabel("Questions a day").selectOption("20");
  await page.getByRole("button", { name: "Make my plan" }).click();
  await expect(page.getByRole("heading", { name: "Your next 7 days" })).toBeVisible();
  await expect(page.locator(".plan-days > li")).toHaveCount(7);

  await page.goto("/topics?test=net");
  await page.getByRole("button", { name: `Practise ${topic}` }).click();
  await page.waitForURL(/\/quiz\//);
  await answerFirst(page);
  await expect(page.getByText("Correct!")).toBeVisible();
  await page.goto("/topics?test=net");
  await expect(page.locator("#main .topic-card").filter({ hasText: topic })).toContainText("100% right of 1 answered");
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Open my plan" })).toBeVisible();
});

test("weekend mock: one timed paper, answers hidden until it closes, then shown", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const isoDay = today().getUTCDay() || 7;
  try {
    // Open today only. The bank must fill 40 questions for NET.
    await setWindow(isoDay, 1);
    await service.from("questions").insert(["Mathematics", "Physics", "English"].flatMap((subject) => Array.from({ length: 20 }, (_, i) => ({
      test_id: "net", subject, topic: "", body: `Weekend ${subject} ${Date.now()} ${i}?`, options: ["A1", "B1", "C1", "D1"], correct: 0, explanation: "A1.", is_premium: true,
    }))));
    await signIn(page, uniqueEmail("weekend"), "/mock");
    await page.goto("/mock?test=net");
    await page.getByRole("button", { name: "Start the mock" }).click();
    await page.waitForURL(/\/quiz\//);
    await expect(page.getByRole("timer")).toBeVisible();
    await answerFirst(page);
    await page.getByRole("button", { name: "Submit mock" }).click();
    await expect(page.getByText(/Rank \d+ of \d+/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Answers open when the mock closes" })).toBeVisible();
    await expect(page.getByText("Correct answer:")).toHaveCount(0);
    const result = page.url();
    await page.goto("/mock?test=net");
    await expect(page.locator("tr.me")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start the mock" })).toHaveCount(0);

    // The paper is over: same result page, now with every answer.
    const { data } = await service.from("quiz_attempts").select("id, challenge_date").eq("id", result.split("/").pop()!).single();
    const before = new Date(Date.parse(data!.challenge_date) - 7 * 86400_000).toISOString().slice(0, 10);
    await service.from("quiz_attempts").update({ challenge_date: before }).eq("id", data!.id);
    await page.goto(result);
    await expect(page.getByRole("heading", { name: "Review your answers" })).toBeVisible();
  } finally {
    await setWindow(5, 3);
  }
});

test("teacher review, corrections, discount code and import", async ({ browser }) => {
  const stamp = Date.now();
  const adminEmail = uniqueEmail("boss"), teacherEmail = uniqueEmail("teacher"), buyerEmail = uniqueEmail("buyer");
  const admin = await (await browser.newContext()).newPage();
  const teacher = await (await browser.newContext()).newPage();
  const buyer = await (await browser.newContext()).newPage();
  await signIn(admin, adminEmail, "/dashboard");
  await makeAdmin(adminEmail);
  await signIn(teacher, teacherEmail, "/dashboard");

  // Import two questions from a CSV file; a bad row is refused with its number.
  const csv = (answer: string) => Buffer.from(`test,subject,topic,question,a,b,c,d,answer,explanation,access\nnat,Import ${stamp},Sets,"First, ${stamp}?",1,2,3,4,B,Two.,free\nnat,Import ${stamp},Sets,Second ${stamp}?,1,2,3,4,${answer},One.,pass\n`);
  await admin.goto("/admin/import");
  await admin.getByLabel("CSV file").setInputFiles({ name: "q.csv", mimeType: "text/csv", buffer: csv("E") });
  await expect(admin.getByText("Row 3: the answer must be A, B, C or D.")).toBeVisible();
  await admin.getByLabel("CSV file").setInputFiles({ name: "q.csv", mimeType: "text/csv", buffer: csv("A") });
  await admin.getByRole("button", { name: "Add 2 questions" }).click();
  await expect(admin.getByText("2 questions added.")).toBeVisible();

  // Only a teacher the admin added can open the review page, and Admin stays closed to them.
  expect((await teacher.goto("/review"))!.status()).toBe(404);
  await admin.goto("/admin/team");
  await admin.getByLabel("Their email").fill(teacherEmail);
  await admin.getByRole("button", { name: "Add teacher" }).click();
  await expect(admin.getByText("can now check questions")).toBeVisible();
  expect((await teacher.goto("/admin"))!.status()).toBe(404);
  await teacher.goto("/review");
  await teacher.getByLabel("Test").selectOption("nat");
  await teacher.getByLabel("Subject").selectOption(`Import ${stamp}`);
  await expect(teacher.getByText("0 checked · 2 left")).toBeVisible();
  await teacher.getByRole("button", { name: "It is correct" }).click();
  await expect(teacher.getByText("1 checked · 1 left")).toBeVisible();
  await teacher.getByRole("button", { name: "Something is wrong" }).click();
  await teacher.getByLabel("What is wrong?").fill(`Answer should be D ${stamp}`);
  await teacher.getByRole("button", { name: "Send and hide it" }).click();
  await expect(teacher.getByText("Every question here has been checked.")).toBeVisible();

  // The admin fixes it and shows the note in public.
  await admin.goto("/admin/reports");
  const report = admin.getByRole("row").filter({ hasText: `Answer should be D ${stamp}` });
  await report.getByLabel("Resolution note").fill(`Answer key corrected ${stamp}`);
  await report.getByLabel(/public Corrections/).check();
  await report.getByRole("button", { name: "Fixed" }).click();
  await expect(report.getByText("(public)")).toBeVisible();
  await buyer.goto("/corrections");
  await expect(buyer.getByText(`Answer key corrected ${stamp}`)).toBeVisible();

  // A discount code from a shared link lowers the price the student pays.
  const code = `E2E${String(stamp).slice(-8)}`;
  await admin.goto("/admin/codes");
  await admin.getByLabel("Code", { exact: true }).fill(code.toLowerCase());
  await admin.getByLabel("Discount (%)").fill("50");
  await admin.getByRole("button", { name: "Make code" }).click();
  await expect(admin.getByText(`Code ${code} is ready.`)).toBeVisible();
  const { data: plan } = await service.from("plans").select("price_pkr").eq("id", "season").single();
  const half = Math.round(plan!.price_pkr / 2);
  await signIn(buyer, buyerEmail, "/dashboard");
  await service.from("app_settings").upsert({ key: "payment_accounts", value: { easypaisa: { title: "Easypaisa", account_name: "SET IN ADMIN", account_number: "SET IN ADMIN" } } });
  await buyer.goto("/checkout/season");
  await expect(buyer.getByText("Payments open soon.")).toBeVisible();
  await openPayments();
  await buyer.goto(`/checkout/season?code=${code}`);
  await expect(buyer.getByText(`Send exactly Rs ${half.toLocaleString("en-PK")} to:`)).toBeVisible();
  await buyer.getByLabel("Transaction ID (TID)").fill(`P${stamp}`);
  await buyer.getByLabel(/Paid from/).fill("03211234567");
  await buyer.getByRole("button", { name: "Submit payment for approval" }).click();
  await buyer.waitForURL(/paid=1/);
  const { data: paid } = await service.from("payments").select("amount_pkr, promo_code").eq("txn_ref", `P${stamp}`).single();
  expect(paid).toEqual({ amount_pkr: half, promo_code: code });
  await buyer.goto(`/checkout/season?code=${code}`);
  await expect(buyer.getByText(/This code is not valid/)).toBeVisible();
});

test("sample questions are public and hide the answer until opened", async ({ page }) => {
  await page.goto("/mcqs");
  await page.getByRole("link", { name: "MDCAT Biology MCQs" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "MDCAT Biology MCQs" })).toBeVisible();
  const answer = page.locator(".sample details").first();
  await expect(answer.locator("p").first()).toBeHidden();
  await answer.locator("summary").click();
  await expect(answer.locator("p").first()).toBeVisible();
  expect((await page.goto("/mcqs/mdcat/nothing"))!.status()).toBe(404);
});
