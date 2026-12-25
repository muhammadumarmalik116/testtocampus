import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";
import { hasSessionCookie } from "./session-cookie";

describe("safeNext", () => {
  it("keeps our own pages", () => {
    expect(safeNext("/quiz/1?a=b#c")).toBe("/quiz/1?a=b#c");
    expect(safeNext("/mock?test=mdcat")).toBe("/mock?test=mdcat");
  });
  it.each(["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/.//evil.com", "https://evil.com", "javascript:alert(1)", "", null, undefined])("refuses %j", (next) => {
    expect(safeNext(next)).toBe("/dashboard");
  });
});

describe("hasSessionCookie", () => {
  it("knows a login from a pending sign-in link", () => {
    expect(hasSessionCookie(["theme", "sb-abc-auth-token.0"])).toBe(true);
    expect(hasSessionCookie(["sb-abc-auth-token"])).toBe(true);
    expect(hasSessionCookie(["sb-abc-auth-token-code-verifier"])).toBe(false);
  });
});
