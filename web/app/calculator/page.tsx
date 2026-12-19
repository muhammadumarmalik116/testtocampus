import type { Metadata } from "next";
import Calculator from "./Calculator";

export const metadata: Metadata = { title: "Aggregate Calculator", description: "Estimate your merit aggregate with NUST, FAST and MDCAT formulas." };

export default function CalculatorPage() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>Aggregate Calculator</h1><p>An estimate of your merit aggregate. It does not promise admission.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Calculate your aggregate</h2>
        <Calculator />
      </section>
    </>
  );
}
