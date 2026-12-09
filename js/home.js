// Home page: live countdown, numbers, rotating word, question of the day, next three dates.
// If the student starred tests, we show only those dates.
const all = upcomingEvents();
const mine = all.filter((e) => myTests().includes(e.testId));
const events = mine.length ? mine : all;

if (myTests().length) {
  document.querySelector("#home-note").textContent = mine.length
    ? "Showing dates for your saved tests."
    : "Your saved tests have no upcoming dates listed, so these are all dates.";
}

// 1. Live countdown to the next event (days, hours, minutes, seconds)
const two = (n) => String(n).padStart(2, "0");

function updateCountdown(event) {
  const [year, month, day] = event.date.split("-").map(Number);
  // A test starts on its day, so we count to midnight at the start of that day.
  // A deadline lasts the whole day, so we count to the end of that day.
  const target = event.type === "Deadline" ? new Date(year, month - 1, day, 23, 59, 59) : new Date(year, month - 1, day);
  const msLeft = target - new Date();
  if (msLeft <= 0) {
    // The day has started, so there is nothing left to count
    document.querySelector("#countdown").innerHTML = '<p class="today">Happening today</p>';
    return false;
  }
  const secondsLeft = Math.floor(msLeft / 1000);
  document.querySelector("#cd-days").textContent = Math.floor(secondsLeft / 86400);
  document.querySelector("#cd-hours").textContent = two(Math.floor(secondsLeft / 3600) % 24);
  document.querySelector("#cd-mins").textContent = two(Math.floor(secondsLeft / 60) % 60);
  document.querySelector("#cd-secs").textContent = two(secondsLeft % 60);
  return true;
}

if (events.length > 0) {
  const next = events[0];
  document.querySelector("#next-title").textContent = next.title;
  document.querySelector("#next-date").textContent = niceDate(next.date) + " · " + next.type;
  document.querySelector("#home-dates").innerHTML = events.slice(0, 3).map(dateRow).join("");
  // setInterval runs the function again every 1000 ms (one second)
  if (updateCountdown(next)) {
    const timer = setInterval(() => { if (!updateCountdown(next)) clearInterval(timer); }, 1000);
  }
} else {
  document.querySelector("#next-title").textContent = "New dates coming soon";
  document.querySelector("#home-dates").innerHTML = "<p>No upcoming dates listed.</p>";
}

// 2. Numbers for the stats band. effects.js counts each one up from 0.
const allQuestions = Object.values(QUIZZES).flatMap((quiz) => quiz.questions);
document.querySelector("#stat-tests").dataset.count = TESTS.length;
document.querySelector("#stat-questions").dataset.count = allQuestions.length;
document.querySelector("#stat-dates").dataset.count = all.length;

// 3. Rotating word in the hero: "Preparing for MDCAT / ECAT / NUST NET ..."
const word = document.querySelector("#rotating-word");
const names = TESTS.map((t) => t.name);
let wordIndex = 0;
if (!reduceMotion) {
  setInterval(() => {
    word.classList.add("out");                 // CSS fades the old word out
    setTimeout(() => {
      wordIndex = (wordIndex + 1) % names.length;
      word.textContent = names[wordIndex];
      word.classList.remove("out");            // and the new word fades in
    }, 300);
  }, 2200);
}

// 4. Question of the day: the same question for everyone on the same day.
// Days since 1 Jan 1970, divided by the number of questions; the remainder picks one.
const dayNumber = Math.floor(Date.now() / 86400000);
const daily = allQuestions[dayNumber % allQuestions.length];
const qotd = document.querySelector("#qotd");
const quizName = Object.values(QUIZZES).find((quiz) => quiz.questions.includes(daily)).name;

// Options are kept in their stored order, so the correct one (index 0) is moved to a
// position that also depends on the day; otherwise it would always be first.
const options = [...daily.o];
const rightPos = dayNumber % options.length;
[options[0], options[rightPos]] = [options[rightPos], options[0]];

qotd.innerHTML = `<p class="muted small">${quizName} · ${daily.s}</p>
  <h3>${daily.q}</h3>
  <div class="qotd-options">${options.map((text, i) => `<button type="button" class="option" data-i="${i}">${text}</button>`).join("")}</div>
  <p class="qotd-result" role="status"></p>`;

qotd.addEventListener("click", (event) => {
  const choice = event.target.closest(".option");
  if (!choice || qotd.classList.contains("answered")) return;
  qotd.classList.add("answered");
  const correct = Number(choice.dataset.i) === rightPos;
  qotd.querySelectorAll(".option").forEach((button, i) => {
    button.disabled = true;
    if (i === rightPos) button.classList.add("correct");   // always show the right answer
  });
  if (!correct) choice.classList.add("wrong");             // CSS shakes the wrong one
  qotd.querySelector(".qotd-result").innerHTML = (correct ? "<strong>Correct!</strong> " : "<strong>Not quite.</strong> ") +
    daily.e + ' <a href="quizzes.html">Practise more</a>';
  if (correct) confetti();
});
