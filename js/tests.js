// Entry Tests page: draw cards, search + filter, save to My tests, compare.
const grid = document.querySelector("#test-grid");
const searchBox = document.querySelector("#search");
const chips = document.querySelectorAll(".chips .chip");
const noResult = document.querySelector("#no-result");
const compareBox = document.querySelector("#compare");
let selectedField = "all";
let compareIds = [];
document.querySelector("#updated").textContent = LAST_UPDATED;

grid.innerHTML = TESTS.map((t) => `
  <article class="card test-card" data-id="${t.id}" data-field="${t.fields.join(" ")}">
    ${t.fields.map((f) => `<span class="tag">${FIELD_NAMES[f]}</span>`).join("")}
    <h2>${t.name}</h2>
    <dl>
      <dt>Organiser</dt><dd>${t.organiser}</dd>
      <dt>Dates</dt><dd>${t.dateNote}</dd>
      <dt>Syllabus overview</dt><dd>${t.pattern}</dd>
    </dl>
    <p><a href="test.html?id=${t.id}">Full details</a> · <a href="${t.link}" target="_blank" rel="noopener">Official website</a></p>
    <p class="row">${starButton(t.id)}<label class="check"><input type="checkbox" data-compare="${t.id}"> Compare</label></p>
  </article>`).join("");
const cards = document.querySelectorAll(".test-card");

function filterTests() {
  const words = searchBox.value.trim().toLowerCase();
  let shown = 0;
  cards.forEach((card) => {
    const test = TESTS.find((t) => t.id === card.dataset.id);
    // Search only the facts about the test, not button labels
    const text = [test.name, test.organiser, test.pattern, ...test.fields.map((f) => FIELD_NAMES[f])].join(" ").toLowerCase();
    const matchesField = selectedField === "all" || selectedField === "mine" && myTests().includes(test.id) || test.fields.includes(selectedField);
    const visible = text.includes(words) && matchesField;
    card.classList.toggle("hidden", !visible);
    if (visible) shown++;
  });
  noResult.hidden = shown > 0;
  document.querySelector("#result-count").textContent = "Showing " + shown + " of " + TESTS.length + " tests";
}

function showCompare() {
  if (compareIds.length < 2) {
    compareBox.innerHTML = compareIds.length ? '<p class="card">Tick one more test to compare.</p>' : "";
    return;
  }
  const chosen = compareIds.map((id) => TESTS.find((t) => t.id === id));
  const rows = [["Organiser", "organiser"], ["Dates", "dateNote"], ["Pattern", "pattern"], ["Marking", "marking"], ["Eligibility", "eligibility"], ["Fee", "fee"], ["Merit", "merit"]];
  compareBox.innerHTML = `<h2 style="margin-top:2rem">Comparison</h2><div class="table-wrap"><table>
    <tr><th></th>${chosen.map((t) => `<th>${t.name}</th>`).join("")}</tr>
    ${rows.map(([label, key]) => `<tr><th>${label}</th>${chosen.map((t) => `<td>${t[key]}</td>`).join("")}</tr>`).join("")}
  </table></div>`;
}

grid.addEventListener("change", (event) => {
  const box = event.target.closest("[data-compare]");
  if (!box) return;
  if (box.checked && compareIds.length === 3) {
    box.checked = false;
    showToast("You can compare up to three tests.");
    return;
  }
  compareIds = box.checked ? [...compareIds, box.dataset.compare] : compareIds.filter((id) => id !== box.dataset.compare);
  showCompare();
  if (compareIds.length > 1 && box.checked) compareBox.scrollIntoView();
});

grid.addEventListener("click", (event) => {
  const star = event.target.closest("[data-star]");
  if (!star) return;
  const id = star.dataset.star;
  toggleMyTest(id);
  showToast(myTests().includes(id) ? "Saved to My tests" : "Removed from My tests");
  const parent = star.parentElement;
  star.outerHTML = starButton(id);
  parent.querySelector("[data-star]").focus();
  filterTests();
});

searchBox.addEventListener("input", filterTests);
// Keyboard shortcut: press "/" anywhere on the page to jump into the search box
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== searchBox) {
    event.preventDefault();
    searchBox.focus();
  }
});
chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    selectedField = chip.dataset.field;
    filterTests();
  });
});

// If the user searched from the Home page, the word arrives in the address: tests.html?q=nust
searchBox.value = new URLSearchParams(window.location.search).get("q") || "";
filterTests();
