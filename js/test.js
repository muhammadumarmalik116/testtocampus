// One page for all tests: test.html?id=net shows NUST NET.
const id = new URLSearchParams(window.location.search).get("id");
const test = TESTS.find((t) => t.id === id);
const detail = document.querySelector("#test-detail");

function showDetail() {
  const dates = upcomingEvents().filter((e) => e.testId === test.id);
  const parts = [["Eligibility", "eligibility"], ["Test pattern", "pattern"], ["Marking", "marking"], ["Fee", "fee"], ["How to apply", "apply"], ["Merit formula", "merit"]];
  // The hidden h2 keeps the heading order h1 > h2 > h3 for screen readers (Lighthouse checks this)
  detail.innerHTML = `
    <h2 class="sr-only">Key facts</h2>
    <p class="row">${starButton(test.id)}<a class="btn" href="${test.link}" target="_blank" rel="noopener">Official website</a></p>
    <div class="grid" style="margin:1.5rem 0">${parts.map(([label, key]) => `<article class="card"><h3>${label}</h3><p>${test[key]}</p></article>`).join("")}</div>
    <h2>Dates</h2>
    <p>${test.dateNote}</p>
    ${dates.map(dateRow).join("")}
    ${test.source ? `<p class="small"><a href="${test.source}" target="_blank" rel="noopener">Source used for this page</a></p>` : ""}
    <p class="muted small">Last updated ${LAST_UPDATED}. Rules change every year, so confirm before you apply.</p>
    <p><a href="tests.html">Back to all tests</a></p>`;
}

if (test) {
  document.title = test.name + " | Test to Campus";
  document.querySelector("#test-name").textContent = test.name;
  document.querySelector("#test-organiser").textContent = test.organiser;
  showDetail();
  detail.addEventListener("click", (event) => {
    if (!event.target.closest("[data-star]")) return;
    toggleMyTest(test.id);
    showDetail();
    detail.querySelector("[data-star]").focus();
  });
} else {
  detail.innerHTML = '<p>Test not found. <a href="tests.html">See all tests</a>.</p>';
}
