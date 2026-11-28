// Quiz engine: one function for each screen (menu, question, result).
const box = document.querySelector("#quiz");
let quizKey = "";
let current = 0;      // which question we are on
let answers = [];     // what the student picked

function bestScore(key) {
  const saved = readItem("best-" + key);
  return saved === null ? "Not attempted" : saved + " / 10";
}

function showMenu() {
  box.innerHTML = '<div class="grid">' + Object.keys(QUIZZES).map((key) => `
    <article class="card">
      <h2>${QUIZZES[key].name}</h2>
      <p class="muted">10 questions · instant score</p>
      <p>Best score: <strong>${bestScore(key)}</strong></p>
      <button class="btn" data-quiz="${key}">Start quiz</button>
    </article>`).join("") + "</div>";

  box.querySelectorAll("[data-quiz]").forEach((button) => {
    button.addEventListener("click", () => startQuiz(button.dataset.quiz));
  });
}

function startQuiz(key) {
  quizKey = key;
  current = 0;
  answers = [];
  showQuestion();
}

function showQuestion() {
  const quiz = QUIZZES[quizKey];
  const item = quiz.questions[current];
  const total = quiz.questions.length;
  const isLast = current === total - 1;

  box.innerHTML = `<div class="card quiz-box">
    <p class="muted">${quiz.name} · Question ${current + 1} of ${total}</p>
    <div class="progress"><div style="width:${((current + 1) / total) * 100}%"></div></div>
    <h2>${item.q}</h2>
    ${item.o.map((text, i) => `<button class="option ${answers[current] === i ? "selected" : ""}" aria-pressed="${answers[current] === i}" data-i="${i}">${text}</button>`).join("")}
    <div class="row">
      <button class="btn outline" id="back">${current === 0 ? "All quizzes" : "Previous"}</button>
      <button class="btn" id="next" ${answers[current] === undefined ? "disabled" : ""}>${isLast ? "Finish" : "Next"}</button>
    </div>
  </div>`;

  box.querySelectorAll(".option").forEach((option) => {
    option.addEventListener("click", () => {
      answers[current] = Number(option.dataset.i);
      showQuestion();
      box.querySelector("#next").focus();
    });
  });
  box.querySelector("#back").addEventListener("click", () => {
    if (current === 0) return showMenu();
    current--;
    showQuestion();
  });
  box.querySelector("#next").addEventListener("click", () => {
    if (isLast) return showResult();
    current++;
    showQuestion();
  });
}

function showResult() {
  const quiz = QUIZZES[quizKey];
  const score = quiz.questions.filter((item, i) => answers[i] === item.a).length;

  // Save only if this beats the old best score
  const oldBest = Number(readItem("best-" + quizKey) || 0);
  saveItem("best-" + quizKey, Math.max(score, oldBest));

  const review = quiz.questions.map((item, i) => `
    <div class="card review ${answers[i] === item.a ? "right" : "wrong"}">
      <h3>${i + 1}. ${item.q}</h3>
      <p>Your answer: ${item.o[answers[i]]} ${answers[i] === item.a ? "(correct)" : "(wrong)"}</p>
      <p>Correct answer: <strong>${item.o[item.a]}</strong></p>
      <p class="muted">${item.e}</p>
    </div>`).join("");

  box.innerHTML = `<div class="quiz-box">
    <div class="card">
      <h2>${quiz.name}: you scored ${score} / ${quiz.questions.length}</h2>
      <p>Best score: ${bestScore(quizKey)}</p>
      <div class="row">
        <button class="btn" id="retry">Try again</button>
        <button class="btn outline" id="menu">All quizzes</button>
      </div>
    </div>
    <h2 style="margin-top:2rem">Answer review</h2>${review}
  </div>`;

  box.querySelector("#retry").addEventListener("click", () => startQuiz(quizKey));
  box.querySelector("#menu").addEventListener("click", showMenu);
  window.scrollTo(0, 0);
}

showMenu();
