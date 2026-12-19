"use client";

// Sun / moon button. The theme is saved in localStorage and set on <html data-theme>.
export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.classList.add("theme-fade");
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch { /* saving can be blocked */ }
    setTimeout(() => root.classList.remove("theme-fade"), 450);
  }
  return (
    <button className="icon-btn theme-btn" type="button" onClick={toggle} aria-label="Switch light or dark mode" title="Switch light / dark mode">
      <svg className="icon-moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      <svg className="icon-sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 1.5v2.5M12 20v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M1.5 12H4M20 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" /></svg>
    </button>
  );
}
