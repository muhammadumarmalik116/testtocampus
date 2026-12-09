// Aggregate = each score as a fraction of its total, multiplied by its weightage.
// Only formulas with a source are listed. "Custom" lets the student type the weights.
const FORMULAS = [
  { name: "NUST (NET)", w: [75, 15, 10], total: 200, source: "https://nust.edu.pk/admissions/undergraduates/merit-criteria-for-admission-on-net-basis/", note: "Official NUST page" },
  { name: "FAST: Computing or Business", w: [50, 40, 10], total: 100, source: "https://nu.edu.pk/admissions/eligibilitycriteria", note: "Official FAST page" },
  { name: "FAST: Engineering", w: [33, 50, 17], total: 100, source: "https://nu.edu.pk/admissions/eligibilitycriteria", note: "Official FAST page" },
  { name: "MBBS / BDS (MDCAT)", w: [50, 40, 10], total: 180, source: "https://www.app.com.pk/?p=1298899", note: "News report of PMDC 2026-27 rules, confirm with PMDC" },
  { name: "Custom (type your own)", w: ["", "", ""], total: "", source: "", note: "Use the weightage from your university's prospectus" }
];

const select = document.querySelector("#formula");
const get = (id) => document.querySelector("#" + id);
select.innerHTML = FORMULAS.map((f, i) => `<option value="${i}">${f.name}</option>`).join("");

function loadFormula() {
  const f = FORMULAS[select.value];
  const custom = f.source === "";
  ["w-test", "w-hssc", "w-ssc"].forEach((id, i) => {
    get(id).value = f.w[i];
    get(id).readOnly = !custom;
  });
  get("test-total").value = f.total;
  get("test-got").value = "";
  get("formula-source").innerHTML = f.note + (custom ? "." : `. <a href="${f.source}" target="_blank" rel="noopener">View source</a>`);
  get("calc-result").innerHTML = "";
  get("calc-error").textContent = "";
}

// Empty boxes become NaN, so they fail the checks below
const read = (id) => get(id).value === "" ? NaN : Number(get(id).value);

get("calc").addEventListener("submit", (event) => {
  event.preventDefault();
  get("calc-result").innerHTML = "";
  const weights = [read("w-test"), read("w-hssc"), read("w-ssc")];
  if (!weights.every((w) => w >= 0) || Math.abs(weights[0] + weights[1] + weights[2] - 100) > 0.01) {
    get("calc-error").textContent = "The three weightages must add up to 100.";
    return;
  }
  const parts = ["test", "hssc", "ssc"].map((key) => [read(key + "-got"), read(key + "-total")]);
  if (!parts.every(([got, total]) => total > 0 && got >= 0 && got <= total)) {
    get("calc-error").textContent = "Fill every box. Obtained marks cannot be more than the total.";
    return;
  }
  get("calc-error").textContent = "";
  const points = parts.map(([got, total], i) => (got / total) * weights[i]);
  const sum = points[0] + points[1] + points[2];
  // Breakdown bar: each coloured part is as wide as the points it adds to the total
  get("calc-result").innerHTML = `<div class="card"><p class="muted">Your estimated aggregate</p>
    <div class="big-number" id="agg-number">0.00%</div>
    <div class="agg-bar" aria-hidden="true">
      <span class="part-test" style="--w:${points[0]}%"></span><span class="part-hssc" style="--w:${points[1]}%"></span><span class="part-ssc" style="--w:${points[2]}%"></span>
    </div>
    <p><span class="key part-test"></span>Test ${points[0].toFixed(2)} + <span class="key part-hssc"></span>Intermediate ${points[1].toFixed(2)} + <span class="key part-ssc"></span>Matric ${points[2].toFixed(2)}</p></div>`;
  countTo(get("agg-number"), sum);
});

// Count the result up from 0 to the final value in about one second
function countTo(element, value) {
  if (reduceMotion) { element.textContent = value.toFixed(2) + "%"; return; }
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / 1000, 1);
    element.textContent = (value * progress).toFixed(2) + "%";
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

select.addEventListener("change", loadFormula);
// Hide an old result as soon as any mark or weight changes
get("calc").addEventListener("input", () => { get("calc-result").innerHTML = ""; });
loadFormula();
