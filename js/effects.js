// Runs on every page: animations and small helpers that make the site feel alive.
// Every effect here is optional decoration. If this file fails, the site still works.

// Some people turn animations off in their phone or computer settings.
// We check that once and skip the moving effects for them.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1. Toast: a small message that slides up from the bottom, then disappears.
// Other files call showToast("Saved!") instead of alert(), which blocks the page.
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");   // screen readers read it out
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

// 2. Count-up numbers: <span data-count="90">0</span> counts from 0 to 90.
function countUp(element) {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix || "";
  if (reduceMotion) { element.textContent = target + suffix; return; }
  const duration = 1200;                 // milliseconds
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);   // fast at first, slow at the end
    element.textContent = Math.round(target * eased) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// 3. Scroll reveal: cards fade up when they scroll into view.
// IntersectionObserver tells us when an element becomes visible, so we do not
// have to check positions on every scroll ourselves.
function startReveal() {
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      element.classList.add("show");
      if (element.dataset.count) countUp(element);
      watcher.unobserve(element);           // animate only once
      // When the fade-in has finished, remove our classes so normal hover effects work again
      setTimeout(() => {
        element.classList.remove("reveal", "show");
        element.style.transitionDelay = "";
      }, 1000);
    });
  }, { threshold: 0.15 });

  // Count-up numbers are watched even when other motion is off (they just jump to the value)
  document.querySelectorAll("[data-count]").forEach((el) => watcher.observe(el));
  if (reduceMotion) return;

  // Cards inside [data-no-reveal] have their own animation (e.g. the filtered test cards)
  const targets = document.querySelectorAll("main .card, main .date-row, main section > h2, .stat");
  targets.forEach((element) => {
    if (element.closest("[data-no-reveal]")) return;
    // Stagger: neighbours start 80 ms apart, so a row of cards ripples in
    const position = [...element.parentElement.children].indexOf(element);
    element.style.transitionDelay = (position % 4) * 80 + "ms";
    element.classList.add("reveal");
    watcher.observe(element);
  });
}

// 4. Scroll progress bar, navbar shadow and back-to-top button
const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
document.body.prepend(progressBar);

const topButton = document.createElement("button");
topButton.className = "to-top";
topButton.type = "button";
topButton.setAttribute("aria-label", "Back to top");
topButton.textContent = "↑";
document.body.appendChild(topButton);
topButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

function onScroll() {
  const scrolled = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  // scaleX goes from 0 (top of page) to 1 (bottom of page)
  progressBar.style.transform = "scaleX(" + (maxScroll > 0 ? scrolled / maxScroll : 0) + ")";
  document.querySelector(".navbar").classList.toggle("scrolled", scrolled > 10);
  topButton.classList.toggle("show", scrolled > 500);
}
window.addEventListener("scroll", onScroll, { passive: true });

// 5. Confetti: 60 small coloured pieces fall from the top. Used for high quiz scores.
function confetti() {
  if (reduceMotion) return;
  const colours = ["#0D9488", "#5EEAD4", "#BAE6FD", "#F59E0B", "#F43F5E"];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colours[i % colours.length];
    piece.style.animationDelay = Math.random() * 0.6 + "s";
    piece.style.animationDuration = 2 + Math.random() * 1.5 + "s";
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4500);   // clean up so the page stays light
  }
}

// DOMContentLoaded fires after every script on the page has run,
// so cards drawn by tests.js, dates.js and home.js already exist here.
document.addEventListener("DOMContentLoaded", () => {
  startReveal();
  onScroll();
});
