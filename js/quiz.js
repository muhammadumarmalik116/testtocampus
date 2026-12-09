// Quiz engine. Three modes: practice (10 random), mock (all 30, timed), mistakes (retry).
const box = document.querySelector("#quiz");
const MODE_NAMES = { practice: "Practice", mock: "Mock test", mistakes: "Mistake review" };
let quizKey = "";
let mode = "practice";
let questions = [];   // shuffled copy used for this attempt
let current = 0;
let answers = [];     // chosen option index for each question
let flags = [];       // true = marked to check later
let endTime = 0;
let timerId = null;

// Fisher-Yates shuffle: returns a new array in random order
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadJSON(key) {
  try {
    const saved = JSON.parse(readItem(key));
    return Array.isArray(saved) ? saved.filter(Boolean) : [];
  } catch (e) { return []; }
}
// Mistakes are stored as question texts, one list for each quiz
const mistakesOf = (key) => loadJSON("mistakes-" + key);

function bestScore(key, which) {
  const saved = readItem("best-" + which + "-" + key);
  return saved === null ? "none yet" : saved;
}

function showMenu() {
  clearInterval(timerId);
  const history = loadJSON("history");
  box.innerHTML = `<div class="grid">${Object.keys(QUIZZES).map((key) => {
    const wrong = mistakesOf(key).length;
    return `<article class="card">
      <h2>${QUIZZES[key].name}</h2>
      <p>Best practice: <strong>${bestScore(key, "practice")}</strong> / 10<br>Best mock: <strong>${bestScore(key, "mock")}</strong> / 30</p>
      <div class="row">
        <button class="btn" data-quiz="${key}" data-mode="practice">Practice (10)</button>
        <button class="btn outline" data-quiz="${key}" data-mode="mock">Mock (30 in 30 min)</button>
        ${wrong ? `<button class="btn outline" data-quiz="${key}" data-mode="mistakes">Retry mistakes (${wrong})</button>` : ""}
      </div>
    </article>`;
  }).join("")}</div>
  <h2 style="margin-top:2rem">My progress</h2>
  ${history.length ? `<div class="table-wrap"><table>
    <tr><th>Date</th><th>Test</th><th>Mode</th><th>Score</th></tr>
    ${history.map((h) => `<tr><td>${h.date}</td><td>${h.name}</td><td>${MODE_NAMES[h.mode]}</td><td>${h.score} / ${h.total}</td></tr>`).join("")}
  </table></div>` : '<p class="muted">Finish a quiz and your last 10 scores appear here. They stay in this browser only, and are not kept if saving is turned off.</p>'}`;

  box.querySelectorAll("[data-quiz]").forEach((button) => {
    button.addEventListener("click", () => startQuiz(button.dataset.quiz, button.dataset.mode));
  });
}

function startQuiz(key, chosenMode) {
  clearInterval(timerId);
  quizKey = key;
  mode = chosenMode;
  let pool = QUIZZES[key].questions;
  if (mode === "mistakes") pool = pool.filter((item) => mistakesOf(key).includes(item.q));
  pool = shuffle(pool);
  if (mode === "practice") pool = pool.slice(0, 10);
  // shuffle the options too, and remember where the correct one went
  questions = pool.map((item) => {
    const options = shuffle(item.o);
    return { ...item, o: options, a: options.indexOf(item.o[item.a]) };
  });
  if (!questions.length) return showMenu();
  current = 0;
  answers = [];
  flags = [];
  if (mode === "mock") {
    endTime = Date.now() + 30 * 60 * 1000;
    timerId = setInterval(tick, 1000);
  }
  showQuestion();
}

// Time left is worked out from the end time, so it stays right even if the tab sleeps
function timeText() {
  const seconds = Math.max(0, Math.round((endTime - Date.now()) / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function tick() {
  if (Date.now() >= endTime) return showResult();
  const clock = box.querySelector("#clock");
  if (clock) clock.textContent = timeText();
  // Last 5 minutes: the clock turns red and pulses (CSS class "warn")
  const timer = box.querySelector(".timer");
  if (timer) timer.classList.toggle("warn", endTime - Date.now() < 5 * 60 * 1000);
}

function showQuestion() {
  const item = questions[current];
  const total = questions.length;
  const isLast = current === total - 1;
  const mock = mode === "mock";

  box.innerHTML = `<div class="card quiz-box">
    <p class="muted">${QUIZZES[quizKey].name} · ${MODE_NAMES[mode]} · ${item.s} · Question ${current + 1} of ${total}</p>
    ${mock ? `<p class="timer ${endTime - Date.now() < 5 * 60 * 1000 ? "warn" : ""}">Time left: <strong id="clock">${timeText()}</strong></p>` : ""}
    <div class="progress"><div style="width:${((current + 1) / total) * 100}%"></div></div>
    <h2>${item.q}</h2>
    ${item.o.map((text, i) => `<button class="option ${answers[current] === i ? "selected" : ""}" aria-pressed="${answers[current] === i}" data-i="${i}">${text}</button>`).join("")}
    <div class="row">
      <button class="btn outline" id="back" ${current === 0 ? "disabled" : ""}>Previous</button>
      <button class="btn" id="next" ${!mock && answers[current] === undefined ? "disabled" : ""}>${isLast ? "Finish" : "Next"}</button>
      ${mock ? `<button class="btn outline" id="flag" aria-pressed="${!!flags[current]}">${flags[current] ? "★ Flagged" : "☆ Flag for later"}</button>
      <button class="btn outline" id="submit">Submit test</button>` : ""}
      <button class="btn outline" id="quit">Quit</button>
    </div>
    ${mock ? `<div class="jump" aria-label="Jump to question">${questions.map((q, i) =>
      `<button class="${answers[i] !== undefined ? "done" : ""} ${flags[i] ? "flagged" : ""} ${i === current ? "here" : ""}" data-go="${i}" aria-label="Question ${i + 1}${answers[i] !== undefined ? ", answered" : ""}${flags[i] ? ", flagged" : ""}">${i + 1}${flags[i] ? "★" : ""}</button>`).join("")}</div>
      <p class="small muted">Filled = answered, ★ = flagged.</p>` : ""}
  </div>`;

  const on = (selector, action) => {
    const element = box.querySelector(selector);
    if (element) element.addEventListener("click", action);
  };
  box.querySelectorAll(".option").forEach((option) => {
    option.addEventListener("click", () => {
      answers[current] = Number(option.dataset.i);
      showQuestion();
      box.querySelector("#next").focus();
    });
  });
  box.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => { current = Number(button.dataset.go); showQuestion(); });
  });
  on("#back", () => { current--; showQuestion(); });
  on("#next", () => {
    if (isLast) return mock ? confirmSubmit() : showResult();
    current++;
    showQuestion();
  });
  on("#flag", () => { flags[current] = !flags[current]; showQuestion(); box.querySelector("#flag").focus(); });
  on("#submit", confirmSubmit);
  on("#quit", () => { if (confirm("Quit this attempt? It will not be saved.")) showMenu(); });
}

function confirmSubmit() {
  const left = questions.filter((q, i) => answers[i] === undefined).length;
  if (!left || confirm(left + " question(s) not answered. Submit anyway?")) showResult();
}

function showResult() {
  clearInterval(timerId);
  const total = questions.length;
  const score = questions.filter((item, i) => answers[i] === item.a).length;

  // Update the mistake list: add wrong ones, remove ones now answered correctly
  let wrong = mistakesOf(quizKey);
  questions.forEach((item, i) => {
    wrong = wrong.filter((text) => text !== item.q);
    if (answers[i] !== item.a) wrong.push(item.q);
  });
  saveItem("mistakes-" + quizKey, JSON.stringify(wrong));

  if (mode !== "mistakes") {
    const oldBest = Number(readItem("best-" + mode + "-" + quizKey) || 0);
    saveItem("best-" + mode + "-" + quizKey, Math.max(score, oldBest));
  }
  const entry = { date: new Date().toLocaleDateString("en-GB"), name: QUIZZES[quizKey].name, mode: mode, score: score, total: total };
  saveItem("history", JSON.stringify([entry, ...loadJSON("history")].slice(0, 10)));

  // Score for each subject
  const subjects = [...new Set(questions.map((q) => q.s))];
  const bySubject = subjects.map((s) => {
    const indexes = questions.map((q, i) => i).filter((i) => questions[i].s === s);
    const right = indexes.filter((i) => answers[i] === questions[i].a).length;
    return `<li>${s}: <strong>${right} / ${indexes.length}</strong></li>`;
  }).join("");

  const review = questions.map((item, i) => `
    <div class="card review ${answers[i] === item.a ? "right" : "wrong"}">
      <h3>${i + 1}. ${item.q}</h3>
      <p>Your answer: ${answers[i] === undefined ? "Not answered" : item.o[answers[i]]} ${answers[i] === item.a ? "(correct)" : "(wrong)"}</p>
      <p>Correct answer: <strong>${item.o[item.a]}</strong></p>
      <p class="muted">${item.e}</p>
    </div>`).join("");

  // A message that matches the score
  const percent = Math.round((score / total) * 100);
  const message = percent >= 80 ? "Excellent work!" : percent >= 50 ? "Good effort, keep going." : "Keep practising, you will get there.";

  box.innerHTML = `<div class="quiz-box">
    <div class="card result-card">
      <!-- Score ring: a conic-gradient circle; quiz.js grows --p from 0 to the score -->
      <div class="score-ring" style="--p:0"><span id="ring-text">0%</span></div>
      <h2>${QUIZZES[quizKey].name}: you scored ${score} / ${total}</h2>
      <p class="muted">${message}</p>
      <h3>By subject</h3><ul>${bySubject}</ul>
      <div class="row">
        <button class="btn" id="retry">Try again</button>
        <button class="btn outline" id="menu">All quizzes</button>
      </div>
    </div>
    <h2 style="margin-top:2rem">Answer review</h2>${review}
  </div>`;

  box.querySelector("#retry").addEventListener("click", () => startQuiz(quizKey, mode));
  box.querySelector("#menu").addEventListener("click", showMenu);
  window.scrollTo(0, 0);
  animateRing(percent);
  if (percent >= 80) confetti();   // celebrate a high score (effects.js)
}

// Fill the score ring step by step, from 0% up to the student's percentage
function animateRing(percent) {
  const ring = box.querySelector(".score-ring");
  const text = box.querySelector("#ring-text");
  let shown = reduceMotion ? percent : 0;
  function step() {
    ring.style.setProperty("--p", shown);   // CSS reads --p to colour that much of the circle
    text.textContent = shown + "%";
    if (shown < percent) {
      shown++;
      requestAnimationFrame(step);
    }
  }
  step();
}

showMenu();
