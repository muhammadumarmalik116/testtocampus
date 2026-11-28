// Entry Tests page: search box + field filter work together.
const searchBox = document.querySelector("#search");
const cards = document.querySelectorAll(".test-card");
const chips = document.querySelectorAll(".chip");
const noResult = document.querySelector("#no-result");
let selectedField = "all";

function filterTests() {
  const words = searchBox.value.trim().toLowerCase();
  let shown = 0;

  cards.forEach((card) => {
    const matchesText = card.textContent.toLowerCase().includes(words);
    const matchesField = selectedField === "all" || card.dataset.field.split(" ").includes(selectedField);
    const visible = matchesText && matchesField;
    card.classList.toggle("hidden", !visible);
    if (visible) shown++;
  });

  noResult.hidden = shown > 0;
}

searchBox.addEventListener("input", filterTests);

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
