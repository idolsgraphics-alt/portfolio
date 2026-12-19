document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const loginError = document.getElementById("loginError");
  const loginSubmitBtn = document.getElementById("loginSubmitBtn");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("passwordInput");
  const passwordToggle = document.getElementById("passwordToggle");

  const adminPanel = document.getElementById("adminPanel");
  const logoutButton = document.getElementById("logoutButton");
  const panelError = document.getElementById("panelError");
  const panelMessage = document.getElementById("panelMessage");
  const uploadForm = document.getElementById("uploadForm");
  const uploadSubmitBtn = document.getElementById("uploadSubmitBtn");
  const targetSelect = document.getElementById("target");
  const altInput = document.getElementById("alt");
  const imageInput = document.getElementById("image");
  const uploadsContainer = document.getElementById("uploads");

  const API_BASE = (window.PORTFOLIO_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");
  const FETCH_CREDENTIALS = API_BASE ? "include" : "same-origin";

  function resolveApiUrl(path) {
    return API_BASE ? `${API_BASE}${path}` : path;
  }

  function resolveUploadSrc(filePath) {
    const clean = filePath.replace(/^\/+/, "");
    return API_BASE ? `${API_BASE}/${clean}` : `/${clean}`;
  }

  let csrfToken = "";
  let targetLabels = {
    "sec-04": "04 - Design Showcase I",
    "sec-05": "05 - Design Showcase II",
    "sec-06": "06 - Design Showcase III",
    "sec-07": "07 - Design Showcase IV",
    "sec-08": "08 - Logo Showcase",
  };

  function showAlert(el, text) {
    if (!text) {
      el.textContent = "";
      el.classList.add("d-none");
      return;
    }
    el.textContent = text;
    el.classList.remove("d-none");
  }

  function showLoginView() {
    adminPanel.classList.add("d-none");
    loginForm.classList.remove("d-none");
    showAlert(panelError, "");
    showAlert(panelMessage, "");
  }

  function showPanelView(uploads) {
    loginForm.classList.add("d-none");
    adminPanel.classList.remove("d-none");
    showAlert(loginError, "");
    renderUploads(uploads);
  }

  function renderUploads(uploads) {
    uploadsContainer.replaceChildren();

    if (!Array.isArray(uploads) || uploads.length === 0) {
      const emptyCol = document.createElement("div");
      emptyCol.className = "col-12";
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "admin-subtitle mb-0";
      emptyMsg.textContent = "No uploaded images yet. Add one above to display it in a showcase section.";
      emptyCol.appendChild(emptyMsg);
      uploadsContainer.appendChild(emptyCol);
      return;
    }

    uploads.forEach((upload) => {
      const col = document.createElement("div");
      col.className = "col";

      const article = document.createElement("article");
      article.className = "admin-card upload-item";

      const img = document.createElement("img");
      img.src = resolveUploadSrc(upload.file);
      img.alt = "";
      img.loading = "lazy";

      const body = document.createElement("div");
      body.className = "upload-body";

      const title = document.createElement("strong");
      title.textContent = upload.alt || "Portfolio image";

      const sectionLabel = document.createElement("small");
      sectionLabel.textContent = targetLabels[upload.target] || upload.target || "Unknown section";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn admin-btn-secondary btn-sm";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", async () => {
        if (!window.confirm("Remove this image from the portfolio?")) return;
        await handleDelete(upload.fileName, removeBtn);
      });

      body.appendChild(title);
      body.appendChild(sectionLabel);
      body.appendChild(removeBtn);

      article.appendChild(img);
      article.appendChild(body);
      col.appendChild(article);
      uploadsContainer.appendChild(col);
    });
  }

  async function refreshSession() {
    try {
      const response = await fetch(resolveApiUrl("/api/admin/session"), {
        credentials: FETCH_CREDENTIALS,
        headers: { Accept: "application/json" },
      });
      const data = await response.json();
      csrfToken = data.csrfToken || "";
      if (data.targets && typeof data.targets === "object") {
        targetLabels = data.targets;
      }

      if (data.authenticated) {
        showPanelView(data.uploads || []);
      } else {
        showLoginView();
      }
    } catch {
      showLoginView();
      showAlert(loginError, "Could not connect to the backend server.");
    }
  }

  async function handleDelete(fileName, buttonEl) {
    showAlert(panelError, "");
    showAlert(panelMessage, "");
    buttonEl.disabled = true;

    try {
      const response = await fetch(resolveApiUrl(`/api/admin/uploads/${encodeURIComponent(fileName)}`), {
        method: "DELETE",
        credentials: FETCH_CREDENTIALS,
        headers: {
          "x-csrf-token": csrfToken,
          Accept: "application/json",
        },
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        await refreshSession();
        return;
      }

      if (!response.ok) {
        showAlert(panelError, data.error || "Could not remove the image.");
        return;
      }

      showAlert(panelMessage, data.message || "Image removed.");
      await refreshSession();
    } catch {
      showAlert(panelError, "Network error while removing image.");
    } finally {
      buttonEl.disabled = false;
    }
  }

  if (passwordInput && passwordToggle) {
    passwordToggle.addEventListener("click", () => {
      const showPassword = passwordInput.type === "password";
      passwordInput.type = showPassword ? "text" : "password";
      passwordToggle.textContent = showPassword ? "Hide" : "Show";
      passwordToggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
      passwordToggle.setAttribute("aria-pressed", String(showPassword));
    });
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAlert(loginError, "");
    loginSubmitBtn.disabled = true;

    try {
      const response = await fetch(resolveApiUrl("/api/admin/login"), {
        method: "POST",
        credentials: FETCH_CREDENTIALS,
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken,
          Accept: "application/json",
        },
        body: JSON.stringify({
          username: usernameInput.value,
          password: passwordInput.value,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showAlert(loginError, data.error || "Incorrect username or password.");
        return;
      }

      csrfToken = data.csrfToken || csrfToken;
      passwordInput.value = "";
      showPanelView(data.uploads || []);
    } catch {
      showAlert(loginError, "Network error while signing in.");
    } finally {
      loginSubmitBtn.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      await fetch(resolveApiUrl("/api/admin/logout"), {
        method: "POST",
        credentials: FETCH_CREDENTIALS,
        headers: {
          "x-csrf-token": csrfToken,
          Accept: "application/json",
        },
      });
    } finally {
      await refreshSession();
    }
  });

  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAlert(panelError, "");
    showAlert(panelMessage, "");

    const file = imageInput.files?.[0];
    const target = targetSelect.value;

    if (!target) {
      showAlert(panelError, "Choose a valid portfolio section.");
      return;
    }
    if (!file) {
      showAlert(panelError, "Choose an image to upload.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showAlert(panelError, "Images must be smaller than 10 MB.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      showAlert(panelError, "Only JPG, PNG, WEBP, and GIF images are supported.");
      return;
    }

    const formData = new FormData();
    formData.append("target", target);
    formData.append("alt", altInput.value.trim());
    formData.append("image", file);

    uploadSubmitBtn.disabled = true;

    try {
      const response = await fetch(resolveApiUrl("/api/admin/uploads"), {
        method: "POST",
        credentials: FETCH_CREDENTIALS,
        headers: {
          "x-csrf-token": csrfToken,
          Accept: "application/json",
        },
        body: formData,
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        await refreshSession();
        return;
      }

      if (!response.ok) {
        showAlert(panelError, data.error || "Could not upload image.");
        return;
      }

      uploadForm.reset();
      showAlert(panelMessage, data.message || "Image added.");
      await refreshSession();
    } catch {
      showAlert(panelError, "Network error while uploading image.");
    } finally {
      uploadSubmitBtn.disabled = false;
    }
  });

  refreshSession();
});
