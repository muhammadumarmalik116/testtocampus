// Home page: next event in the hero card and the next three below.
// If the student starred tests, we show only those dates.
const all = upcomingEvents();
const mine = all.filter((e) => myTests().includes(e.testId));
const events = mine.length ? mine : all;

if (myTests().length) {
  document.querySelector("#home-note").textContent = mine.length
    ? "Showing dates for your saved tests."
    : "Your saved tests have no upcoming dates listed, so these are all dates.";
}

if (events.length > 0) {
  const next = events[0];
  document.querySelector("#next-days").textContent = daysLeft(next.date);
  document.querySelector("#next-unit").textContent = daysLeft(next.date) === 1 ? "day to go" : "days to go";
  document.querySelector("#next-title").textContent = next.title;
  document.querySelector("#next-date").textContent = niceDate(next.date) + " · " + next.type;
  document.querySelector("#home-dates").innerHTML = events.slice(0, 3).map(dateRow).join("");
} else {
  document.querySelector("#next-title").textContent = "New dates coming soon";
  document.querySelector("#home-dates").innerHTML = "<p>No upcoming dates listed.</p>";
}
