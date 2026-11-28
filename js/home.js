// Home page: show the next event in the hero card and the next three below.
const events = upcomingEvents();

if (events.length > 0) {
  const next = events[0];
  document.querySelector("#next-days").textContent = daysLeft(next.date);
  document.querySelector("#next-title").textContent = next.title;
  document.querySelector("#next-date").textContent = niceDate(next.date) + " · " + next.type;
  document.querySelector("#home-dates").innerHTML = events.slice(0, 3).map(dateRow).join("");
} else {
  document.querySelector("#next-title").textContent = "New dates coming soon";
  document.querySelector("#home-dates").innerHTML = "<p>No upcoming dates listed.</p>";
}
