const isGitHubPages = window.location.hostname.endsWith(".github.io");

window.PORTFOLIO_CONFIG = {
  // Automatically targets Render when served from GitHub Pages, and uses same-origin locally or on Render.
  apiBaseUrl: isGitHubPages ? "https://portfolio-bte6.onrender.com" : "",
};
