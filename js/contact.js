// Feedback form validation. There is no server, so nothing is actually sent.
const form = document.querySelector("#feedback");

function check(id, isValid, message) {
  document.querySelector("#" + id + "-error").textContent = isValid ? "" : message;
  document.querySelector("#" + id).setAttribute("aria-invalid", !isValid);
  return isValid;
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading

  const name = document.querySelector("#name").value.trim();
  const email = document.querySelector("#email").value.trim();
  const message = document.querySelector("#message").value.trim();

  const nameOk = check("name", name.length >= 3, "Enter at least 3 characters.");
  const emailOk = check("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email address.");
  const messageOk = check("message", message.length >= 10, "Write at least 10 characters.");

  const status = document.querySelector("#status");
  if (nameOk && emailOk && messageOk) {
    status.textContent = "Your form is valid. This student project has no server, so the message was not sent.";
    form.reset();
  } else {
    status.textContent = "";
  }
});
