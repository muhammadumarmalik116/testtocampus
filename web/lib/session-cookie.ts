// Supabase keeps the login in "sb-<project>-auth-token" (split into .0, .1 when long).
// "...-auth-token-code-verifier" only means that someone asked for a sign-in link.
const NAME = /^sb-.+-auth-token(\.\d+)?$/;
export const hasSessionCookie = (names: string[]) => names.some((n) => NAME.test(n));
