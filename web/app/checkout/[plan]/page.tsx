import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlans, getSetting, getTests } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { PaymentAccount } from "@/lib/types";
import CheckoutForm from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout({ params, searchParams }: { params: Promise<{ plan: string }>; searchParams: Promise<{ code?: string }> }) {
  const { plan: planId } = await params;
  const code = ((await searchParams).code ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 20).toUpperCase();
  await requireUser(`/checkout/${planId}${code ? `?code=${code}` : ""}`);
  const [plans, tests, saved] = await Promise.all([getPlans(), getTests(), getSetting<Record<string, PaymentAccount>>("payment_accounts", {})]);
  const plan = plans.find((p) => p.id === planId);
  if (!plan) notFound();
  // Only methods the admin has filled in: nobody should be asked to pay into a placeholder.
  const accounts = Object.fromEntries(Object.entries(saved).filter(([, a]) => a.account_number && !a.account_number.startsWith("SET IN")));
  const supabase = await createClient();
  const { data: reference } = await supabase.rpc("my_reference_code");

  return (
    <>
      <div className="page-head"><div className="container">
        <h1>{plan.name}</h1>
        <p>Rs {plan.price_pkr.toLocaleString("en-PK")}, paid once · {plan.valid_until ? `valid until ${formatDate(plan.valid_until)}` : `${plan.days} days from approval`}</p>
      </div></div>
      <section className="container">
        <h2 className="sr-only">Pay</h2>
        {Object.keys(accounts).length === 0 ? (
          <p className="card empty">Payments open soon. Until then you can practise free every day. <Link href="/quizzes">Start practising</Link></p>
        ) : <CheckoutForm plan={plan} tests={tests} accounts={accounts} reference={reference ?? ""} startCode={code} />}
      </section>
    </>
  );
}
