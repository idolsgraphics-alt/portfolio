document.addEventListener("DOMContentLoaded", () => {
  // Mobile menu toggle
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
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

  // Highlight active section (01 -> 08) in header nav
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

  let zoomables = Array.from(document.querySelectorAll(".zoomable"));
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

  fetch("images/uploads.json")
    .then((response) => {
      if (!response.ok) return [];
      return response.json();
    })
    .then((items) => {
      if (!Array.isArray(items)) return;

      items.slice().reverse().forEach((item) => {
        const section = document.getElementById(item.target);
        if (!section) return;

        const grid = section.querySelector(
          item.target === "sec-08" ? ".logo-grid" : ".artwork-grid"
        );
        if (!grid) return;

        if (item.target === "sec-08") {
          const figure = document.createElement("figure");
          figure.className = "logo-card glow-hover";
          figure.innerHTML = `
            <div class="logo-stage">
              <img src="${item.file}" alt="${item.alt || "Uploaded logo"}" class="zoomable" data-light-zoom="true" loading="lazy" />
            </div>
          `;
          grid.prepend(figure);
        } else {
          const figure = document.createElement("figure");
          figure.className = "artwork-frame glow-hover";
          figure.innerHTML = `
            <img src="${item.file}" alt="${item.alt || "Uploaded artwork"}" class="zoomable" loading="lazy" />
          `;
          grid.prepend(figure);
        }
      });

      bindZoomables();
    })
    .catch(() => {
      // No uploaded items are shown if the manifest is unavailable.
    });

  if ("indexedDB" in window) {
    const databaseRequest = indexedDB.open("portfolioManager", 1);

    databaseRequest.onupgradeneeded = () => {
      databaseRequest.result.createObjectStore("uploads", {
        keyPath: "id",
        autoIncrement: true
      });
    };

    databaseRequest.onsuccess = () => {
      const transaction = databaseRequest.result.transaction("uploads", "readonly");
      const request = transaction.objectStore("uploads").getAll();

      request.onsuccess = () => {
        const localItems = request.result.sort((a, b) => b.createdAt - a.createdAt);

        localItems.slice().reverse().forEach((item) => {
          const section = document.getElementById(item.target);
          if (!section) return;

          const grid = section.querySelector(
            item.target === "sec-08" ? ".logo-grid" : ".artwork-grid"
          );
          if (!grid) return;

          if (item.target === "sec-08") {
            const figure = document.createElement("figure");
            figure.className = "logo-card glow-hover";
            const stage = document.createElement("div");
            stage.className = "logo-stage";
            const image = document.createElement("img");
            image.src = item.data;
            image.alt = item.alt || "Uploaded logo";
            image.className = "zoomable";
            image.dataset.lightZoom = "true";
            image.loading = "lazy";
            stage.appendChild(image);
            figure.appendChild(stage);
            grid.prepend(figure);
          } else {
            const figure = document.createElement("figure");
            figure.className = "artwork-frame glow-hover";
            const image = document.createElement("img");
            image.src = item.data;
            image.alt = item.alt || "Uploaded artwork";
            image.className = "zoomable";
            image.loading = "lazy";
            figure.appendChild(image);
            grid.prepend(figure);
          }

          bindZoomables();
        });
      };
    };
  }
});
