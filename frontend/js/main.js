document.addEventListener("DOMContentLoaded", async () => {
  const siteNavCollapse = document.getElementById("siteNav");

  // Close Bootstrap mobile collapse drawer when a nav link is clicked
  if (siteNavCollapse) {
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
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", href);
    });
  });

  // Reveal sections smoothly while scrolling down
  const sections = document.querySelectorAll(".page-block");
  const navLinks = document.querySelectorAll(".site-nav a");

  if (sections.length > 0) {
    sections[0].classList.add("is-visible");
  }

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

  // Lightbox zoom with prev/next navigation
  const lightbox = document.getElementById("lightbox");
  const lbImage = document.getElementById("lbImage");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");

  let zoomables = [];
  let currentIndex = 0;

  function showIndex(idx) {
    if (zoomables.length === 0) return;
    currentIndex = (idx + zoomables.length) % zoomables.length;
    const img = zoomables[currentIndex];
    lbImage.src = img.src;
    lbImage.alt = img.alt;
    lbImage.classList.toggle("is-light-zoom", img.dataset.lightZoom === "true");
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lbImage.classList.remove("is-light-zoom");
    lbImage.src = "";
  }

  function bindZoomables() {
    zoomables = Array.from(document.querySelectorAll(".zoomable"));
    zoomables.forEach((img) => {
      if (img.dataset.zoomBound === "true") return;
      img.dataset.zoomBound = "true";
      img.addEventListener("click", () => showIndex(zoomables.indexOf(img)));
    });
  }

  function buildUploadedFigure(upload) {
    const img = document.createElement("img");
    img.src = upload.file;
    img.alt = upload.alt || "Portfolio image";
    img.className = "zoomable";
    img.loading = "lazy";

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
      const response = await fetch("/api/uploads", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;

      const payload = await response.json();
      const uploads = Array.isArray(payload?.uploads) ? payload.uploads : [];

      // Prepend newest uploads first while preserving DESC order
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
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showIndex(currentIndex - 1);
    if (e.key === "ArrowRight") showIndex(currentIndex + 1);
  });
});
