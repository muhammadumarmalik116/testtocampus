// Small drawings for cards and empty screens. Plain SVG in the site's own colours, so they cost
// almost nothing to load and follow light and dark mode.
const PICTURES = {
  // An answer sheet with three questions filled in
  practice: <><rect className="a-paper" x="14" y="8" width="68" height="64" rx="6" />{[22, 40, 58].map((cy, row) => [28, 44, 60].map((cx, i) => <circle key={`${cx}-${cy}`} className={i === [1, 0, 2][row] ? "a-fill" : "a-line"} cx={cx + 4} cy={cy} r="5.5" />))}</>,
  // A calendar with one day marked by a flag
  plan: <><rect className="a-paper" x="12" y="14" width="72" height="58" rx="6" /><path className="a-line" d="M12 30h72M30 8v12M66 8v12" />{[24, 38, 52].map((cx) => <circle key={cx} className="a-fill" cx={cx} cy="42" r="3.5" />)}<path className="a-line" d="M66 62V38" /><path className="a-warm" d="M66 38h13l-4 5 4 5H66z" /></>,
  // Reviews spaced further and further apart: 1, 3, 7 and 14 days
  revise: <><path className="a-line" d="M8 62h80" /><path className="a-line" d="M12 62q4-14 8 0M20 62q8-26 16 0M36 62q12-40 24 0" /><path className="a-teal" d="M60 62q12-60 26-26" /><circle className="a-fill" cx="12" cy="62" r="4" /><circle className="a-fill" cx="20" cy="62" r="4" /><circle className="a-fill" cx="36" cy="62" r="4" /><circle className="a-fill" cx="60" cy="62" r="4" /><circle className="a-warm" cx="86" cy="36" r="5.5" /></>,
  // Matric, inter and test marks stacked into one aggregate
  merit: <><path className="a-line" d="M10 70h76" /><rect className="a-soft" x="18" y="46" width="14" height="24" rx="2" /><rect className="a-warm" x="40" y="34" width="14" height="36" rx="2" /><rect className="a-fill" x="62" y="14" width="14" height="56" rx="2" /><path className="a-line" d="M18 34L44 20 66 8" /></>,
  // A winners' stand with nobody on it yet
  podium: <><rect className="a-soft" x="12" y="48" width="24" height="24" rx="2" /><rect className="a-fill" x="36" y="34" width="24" height="38" rx="2" /><rect className="a-soft" x="60" y="56" width="24" height="16" rx="2" /><path className="a-warm" d="M48 6l4 8 9 1-6.5 6 1.5 9-8-4.5-8 4.5 1.5-9-6.5-6 9-1z" /></>,
  // A phone with no signal and a saved page
  offline: <><rect className="a-paper" x="30" y="6" width="38" height="68" rx="7" /><path className="a-line" d="M44 13h10M38 34q11-10 22 0M43 41q6-5 12 0" /><circle className="a-fill" cx="49" cy="48" r="3" /><path className="a-warm-line" d="M36 56l26-30" /></>,
};
export type ArtName = keyof typeof PICTURES;

export default function Art({ name }: { name: ArtName }) {
  return <svg className={`art art-${name}`} viewBox="0 0 96 80" width="96" height="80" aria-hidden="true" focusable="false">{PICTURES[name]}</svg>;
}
