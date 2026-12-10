const messageBox = document.getElementById("message");

function showMessage(message, isError = true) {
  if (!messageBox) return;
  messageBox.textContent = message;
  messageBox.style.color = isError ? "#ff9b9b" : "#66e2b4";
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed. Please try again.");
  return data;
}

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = loginForm.querySelector("button");
    button.disabled = true;
    showMessage("");
    try {
      const payload = Object.fromEntries(new FormData(loginForm));
      await request("/api/login", { method: "POST", body: JSON.stringify(payload) });
      window.location.assign("/dashboard.html");
    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
}

const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = registerForm.querySelector("button");
    button.disabled = true;
    showMessage("");
    try {
      const payload = Object.fromEntries(new FormData(registerForm));
      await request("/api/register", { method: "POST", body: JSON.stringify(payload) });
      window.location.assign("/dashboard.html");
    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
}

const nameTarget = document.getElementById("user-name");
if (nameTarget) {
  request("/api/me")
    .then(data => { nameTarget.textContent = data.user.name; })
    .catch(() => window.location.replace("/"));
}

const logoutButton = document.getElementById("logout-button");
if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
      await request("/api/logout", { method: "POST", body: "{}" });
      window.location.replace("/");
    } catch (error) {
      showMessage(error.message);
      logoutButton.disabled = false;
    }
  });
}
