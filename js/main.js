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
  themeButton.textContent = theme === "dark" ? "Light" : "Dark";
  saveItem("theme", theme);
}
setTheme(readItem("theme") || "light");

themeButton.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  setTheme(current === "dark" ? "light" : "dark");
});

// 2. Hamburger menu
const menuButton = document.querySelector("#menu-btn");
const navLinks = document.querySelector("#nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", isOpen);
});

// 3. Accordion (used on Prep Material and About)
document.querySelectorAll(".acc-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const isOpen = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", !isOpen);
    button.nextElementSibling.hidden = isOpen;
  });
});
