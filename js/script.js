// ==========================================================
// script.js — Site interactivity
// ==========================================================

// ---------- Mobile menu ----------
// On narrow screens the nav links collapse behind a menu button.
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.getElementById("primary-nav");

function setMenuOpen(open) {
  navLinks.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    setMenuOpen(!navLinks.classList.contains("open"));
  });

  // Close after choosing a link
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  // Close when tapping outside the menu, on the empty space around
  // the links in the full-screen menu, or pressing Escape
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".site-nav") || e.target === navLinks) setMenuOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenuOpen(false);
  });
}

// ---------- Hide nav on scroll down ----------
// The nav slides away when scrolling down and comes back when
// scrolling up. It always shows near the top of the page, while
// the mobile menu is open, and when it gets keyboard focus.
const siteNav = document.querySelector(".site-nav");

if (siteNav) {
  const topZone = 80; // px from the top where the nav always shows
  const minDelta = 6; // ignore tiny scroll jitters
  let lastY = window.scrollY;
  let ticking = false;

  function updateNav() {
    const y = window.scrollY;
    const delta = y - lastY;
    const menuOpen = document.body.classList.contains("menu-open");

    if (y <= topZone || menuOpen) {
      siteNav.classList.remove("nav-hidden");
    } else if (Math.abs(delta) >= minDelta) {
      siteNav.classList.toggle("nav-hidden", delta > 0);
    } else {
      ticking = false;
      return; // too small to count; keep lastY so small moves add up
    }
    lastY = y;
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateNav);
      }
    },
    { passive: true }
  );

  siteNav.addEventListener("focusin", () => siteNav.classList.remove("nav-hidden"));
}

// ---------- Live site embed ----------
// A button with aria-controls="<panel id>" opens/closes a hidden panel
// holding a live site. The site only starts loading the first time the
// panel is opened (its iframe uses data-src instead of src).
document.querySelectorAll(".link-button[aria-controls]").forEach((button) => {
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  if (!panel) return;
  const iframe = panel.querySelector("iframe[data-src]");

  button.addEventListener("click", () => {
    const open = panel.hidden; // currently closed, so we're opening it
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open && iframe && !iframe.src) iframe.src = iframe.dataset.src;

    // When opening, scroll down so the top of the embedded site
    // sits just below the nav
    if (open) {
      const target = panel.querySelector(".site-embed") || panel;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  });
});

// ---------- Copy email button ----------
// Copies the address in data-copy; the button text briefly
// changes to "Copied!" and then back to its original wording
document.querySelectorAll(".copy-email[data-copy]").forEach((button) => {
  const label = button.querySelector(".copy-email-label") || button;
  const original = label.textContent;
  let timer;

  button.addEventListener("click", async () => {
    // Lock the button's width so it doesn't shrink for the shorter text
    // (exact, unrounded width so the original text still fits afterwards)
    if (!button.style.width) button.style.width = `${button.getBoundingClientRect().width}px`;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      label.textContent = "Copied!";
    } catch {
      label.textContent = "Couldn't copy";
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = original;
    }, 1000); // how long "Copied!" shows, in milliseconds
  });
});

// ---------- Footer year ----------
// Keeps the copyright year current automatically
document.getElementById("year").textContent = new Date().getFullYear();
