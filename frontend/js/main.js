document.addEventListener("DOMContentLoaded", async () => {
  const siteNavCollapse = document.getElementById("siteNav");
  const navToggle = document.getElementById("navToggle");

  if (siteNavCollapse && navToggle) {
    siteNavCollapse.addEventListener("shown.bs.collapse", () => {
      navToggle.setAttribute("aria-expanded", "true");
    });
    siteNavCollapse.addEventListener("hidden.bs.collapse", () => {
      navToggle.setAttribute("aria-expanded", "false");
    });

    siteNavCollapse.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.bootstrap?.Collapse) {
          const instance = window.bootstrap.Collapse.getInstance(siteNavCollapse);
          if (instance) instance.hide();
        }
      });
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      const target = href ? document.querySelector(href) : null;
      if (!target) return;

      event.preventDefault();
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
      history.replaceState(null, "", href);
    });
  });

  // Reveal sections smoothly while scrolling down
  const sections = document.querySelectorAll(".page-block");
  const navLinks = document.querySelectorAll(".site-nav a");

  if (sections.length > 0) {
    sections[0].classList.add("is-visible");
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    sections.forEach((sec) => sec.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.06 }
    );

    sections.forEach((sec) => revealObserver.observe(sec));
  }

  // Highlight active section (01 -> 09) in header nav
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );

  sections.forEach((sec) => navObserver.observe(sec));

  // Accessible Lightbox with Focus Management & Focus Trap
  const lightbox = document.getElementById("lightbox");
  const lbImage = document.getElementById("lbImage");
  const lbCaption = document.getElementById("lbCaption");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");
  const focusableInLightbox = [lbClose, lbPrev, lbNext];

  let zoomables = [];
  let currentIndex = 0;
  let lastFocusedElement = null;

  function showIndex(idx, { moveFocus = false } = {}) {
    if (zoomables.length === 0) return;
    if (!lightbox.classList.contains("open")) {
      lastFocusedElement = document.activeElement;
    }

    currentIndex = (idx + zoomables.length) % zoomables.length;
    const img = zoomables[currentIndex];
    lbImage.src = img.src;
    lbImage.alt = img.alt;
    if (lbCaption) {
      lbCaption.textContent = `${img.alt || "Artwork"} (${currentIndex + 1} of ${zoomables.length})`;
    }
    lbImage.classList.toggle("is-light-zoom", img.dataset.lightZoom === "true");
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");

    if (moveFocus) {
      lbClose.focus();
    }
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lbImage.classList.remove("is-light-zoom");
    lbImage.src = "";
    if (lbCaption) {
      lbCaption.textContent = "";
    }
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  function bindZoomables() {
    zoomables = Array.from(document.querySelectorAll(".zoomable"));
    zoomables.forEach((img) => {
      if (img.dataset.zoomBound === "true") return;
      img.dataset.zoomBound = "true";
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", img.alt ? `Zoom image: ${img.alt}` : "Zoom image");

      img.addEventListener("click", () => {
        showIndex(zoomables.indexOf(img), { moveFocus: true });
      });

      img.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          showIndex(zoomables.indexOf(img), { moveFocus: true });
        }
      });
    });
  }

  const API_BASE = (window.PORTFOLIO_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");

  function resolveApiUrl(path) {
    return API_BASE ? `${API_BASE}${path}` : path;
  }

  function resolveUploadSrc(filePath) {
    return API_BASE ? `${API_BASE}/${filePath.replace(/^\/+/, "")}` : filePath;
  }

  function buildUploadedFigure(upload) {
    const img = document.createElement("img");
    img.src = resolveUploadSrc(upload.file);
    img.alt = upload.alt || "Portfolio image";
    img.className = "zoomable";
    img.decoding = "async";

    if (upload.target === "sec-08") {
      img.dataset.lightZoom = "true";
      const figure = document.createElement("figure");
      figure.className = "logo-card glow-hover";

      const stage = document.createElement("div");
      stage.className = "logo-stage";
      stage.appendChild(img);
      figure.appendChild(stage);
      return figure;
    }

    const figure = document.createElement("figure");
    figure.className = "artwork-frame glow-hover";
    figure.appendChild(img);
    return figure;
  }

  async function loadDynamicUploads() {
    try {
      const response = await fetch(resolveApiUrl("/api/uploads"), {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;

      const payload = await response.json();
      const uploads = Array.isArray(payload?.uploads) ? payload.uploads : [];

      for (let i = uploads.length - 1; i >= 0; i -= 1) {
        const upload = uploads[i];
        if (!upload || typeof upload.target !== "string" || typeof upload.file !== "string") {
          continue;
        }
        const grid = document.querySelector(`[data-upload-grid="${CSS.escape(upload.target)}"]`);
        if (!grid) continue;

        grid.prepend(buildUploadedFigure(upload));
      }
    } catch {
      // Static portfolio items remain visible even if /api/uploads is unavailable
    }
  }

  await loadDynamicUploads();
  bindZoomables();

  lbPrev.addEventListener("click", () => showIndex(currentIndex - 1));
  lbNext.addEventListener("click", () => showIndex(currentIndex + 1));
  lbClose.addEventListener("click", closeLightbox);

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showIndex(currentIndex - 1);
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      showIndex(currentIndex + 1);
      return;
    }
    if (e.key === "Tab") {
      const currentIdx = focusableInLightbox.indexOf(document.activeElement);
      const nextIdx = e.shiftKey
        ? (currentIdx <= 0 ? focusableInLightbox.length - 1 : currentIdx - 1)
        : (currentIdx === -1 || currentIdx >= focusableInLightbox.length - 1 ? 0 : currentIdx + 1);
      e.preventDefault();
      focusableInLightbox[nextIdx].focus();
    }
  });
});
