// Merit aggregate = each score as a fraction of its total, multiplied by its weightage.
// Only formulas with a source are listed. "Custom" lets the student type the weights.
export type Formula = { name: string; w: [number, number, number] | null; total: number | null; source: string; note: string };

export const FORMULAS: Formula[] = [
  { name: "NUST (NET)", w: [75, 15, 10], total: 200, source: "https://nust.edu.pk/admissions/undergraduates/merit-criteria-for-admission-on-net-basis/", note: "Official NUST page" },
  { name: "FAST: Computing or Business", w: [50, 40, 10], total: 100, source: "https://nu.edu.pk/admissions/eligibilitycriteria", note: "Official FAST page" },
  { name: "FAST: Engineering", w: [33, 50, 17], total: 100, source: "https://nu.edu.pk/admissions/eligibilitycriteria", note: "Official FAST page" },
  { name: "MBBS / BDS (MDCAT)", w: [50, 40, 10], total: 180, source: "https://www.app.com.pk/?p=1298899", note: "News report of PMDC 2026-27 rules, confirm with PMDC" },
  { name: "Custom (type your own)", w: null, total: null, source: "", note: "Use the weightage from your university's prospectus" },
];

export function aggregate(weights: [number, number, number], parts: [number, number][]):
  { points: number[]; total: number } | { error: string } {
  if (!weights.every((w) => w >= 0) || Math.abs(weights[0] + weights[1] + weights[2] - 100) > 0.01) {
    return { error: "The three weightages must add up to 100." };
  }
  if (!parts.every(([got, total]) => total > 0 && got >= 0 && got <= total)) {
    return { error: "Fill every box. Obtained marks cannot be more than the total." };
  }
  const points = parts.map(([got, total], i) => (got / total) * weights[i]);
  return { points, total: points.reduce((a, b) => a + b, 0) };
}
