import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlans, getSetting, getTests } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { PaymentAccount } from "@/lib/types";
import CheckoutForm from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout({ params }: { params: Promise<{ plan: string }> }) {
  const { plan: planId } = await params;
  await requireUser(`/checkout/${planId}`);
  const [plans, tests, accounts] = await Promise.all([getPlans(), getTests(), getSetting<Record<string, PaymentAccount>>("payment_accounts", {})]);
  const plan = plans.find((p) => p.id === planId);
  if (!plan) notFound();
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
        <CheckoutForm plan={plan} tests={tests} accounts={accounts} reference={reference ?? ""} />
      </section>
    </>
  );
}
