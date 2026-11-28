// Test Dates page: list upcoming events and filter by type.
const list = document.querySelector("#date-list");
const chips = document.querySelectorAll(".chip");

function showDates(type) {
  const events = upcomingEvents().filter((e) => type === "all" || e.type === type);
  list.innerHTML = events.length ? events.map(dateRow).join("") : "<p>No upcoming dates listed.</p>";
}

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    showDates(chip.dataset.type);
  });
});

document.querySelector("#updated").textContent = LAST_UPDATED;
showDates("all");
