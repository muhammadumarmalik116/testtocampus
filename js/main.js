// Runs on every page: dark mode and the mobile menu.

// localStorage can be blocked (private windows), so we wrap it safely.
function saveItem(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}
function readItem(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

// 1. Dark mode
const themeButton = document.querySelector("#theme-btn");

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  // The button only shows an icon (CSS picks sun or moon from data-theme),
  // so we update its label for screen readers: it says what a click will do.
  themeButton.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
// The <head> script already chose the theme; here we only set the button label.
setTheme(document.documentElement.getAttribute("data-theme"));

themeButton.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  // "theme-fade" turns on a short colour transition, so the switch glides instead of blinking
  document.documentElement.classList.add("theme-fade");
  setTheme(next);
  setTimeout(() => document.documentElement.classList.remove("theme-fade"), 500);
  saveItem("theme", next);
});

// 2. Hamburger menu
const menuButton = document.querySelector("#menu-btn");
const navLinks = document.querySelector("#nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", isOpen);   // CSS swaps the ☰ icon for an X
  menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});

// Escape closes the mobile menu
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navLinks.classList.contains("open")) {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", false);
    menuButton.setAttribute("aria-label", "Open menu");
    menuButton.focus();
  }
});

// 3. Accordion (used on Prep Material and About)
document.querySelectorAll(".acc-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const isOpen = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", !isOpen);
    button.nextElementSibling.hidden = isOpen;
  });
});
