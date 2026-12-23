import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import path from "node:path";

// Reads .env.local (written for the local Supabase) so tests can use the service key.
const env = Object.fromEntries(readFileSync(path.join(__dirname, "..", ".env.local"), "utf8")
  .split("\n").filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));

export const service = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const MAILPIT = "http://127.0.0.1:54324";

// Signs in through the real email-link flow, reading the email from the local mail catcher (Mailpit).
export async function signIn(page: Page, email: string, next = "/dashboard") {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: "DELETE" });
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("Check your email.")).toBeVisible();
  let link = "";
  for (let i = 0; i < 30 && !link; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json();
      link = (msg.Text.match(/https?:\/\/\S+/) ?? [""])[0].replace(/\)$/, "");
    }
    if (!link) await page.waitForTimeout(500);
  }
  expect(link, "sign-in email arrived").toBeTruthy();
  await page.goto(link);
  await page.waitForURL((url) => url.pathname === next);
}

export async function makeAdmin(email: string) {
  const { error } = await service.from("profiles").update({ role: "admin" }).eq("email", email);
  if (error) throw error;
}

// Checkout stays closed until the admin has entered real account numbers.
export async function openPayments() {
  const { error } = await service.from("app_settings").upsert({ key: "payment_accounts", value: { easypaisa: { title: "Easypaisa", account_name: "Test to Campus", account_number: "0300 1112223" } } });
  if (error) throw error;
}

export const uniqueEmail = (who: string) => `${who}.${Date.now()}@example.com`;
