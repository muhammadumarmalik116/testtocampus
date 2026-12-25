"use client";

// The last safety net, for when even the menu and footer could not be shown.
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>Test to Campus did not load</h1>
        <p>Your saved answers and progress are safe.</p>
        {/* A full reload, because the app itself is what failed */}
        <button type="button" onClick={() => window.location.reload()} style={{ font: "inherit", padding: ".7rem 1.4rem" }}>Try again</button>
      </body>
    </html>
  );
}
