import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Who is signed in, for the header and other small personal parts of pages that are cached for everyone.
export async function GET() {
  const session = await getSession();
  return NextResponse.json(
    session ? { signedIn: true, role: session.profile?.role ?? "student", premium: session.premium, tests: session.profile?.target_tests ?? [] } : { signedIn: false },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
