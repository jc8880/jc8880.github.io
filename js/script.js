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

// ---------- Hide nav on scroll ----------
// Scrolling down moves the nav up by the same amount the page moves,
// until it's out of view; scrolling back up slides it straight back in.
//
// Home page: the nav instead behaves like the hero. It stays put and the
// sections below slide up over it (it sits beneath them, class
// "nav-under"). Scrolling up slides it back in on top, and once you're
// back at the very top it goes beneath the sections again.
const siteNav = document.querySelector(".site-nav");

if (siteNav) {
  const revealAfter = 6; // px of upward scroll before it comes back (ignores jitter)
  const coverSection = document.querySelector(".hero ~ section"); // home page only
  let lastY = Math.max(0, window.scrollY);
  let offset = 0; // how far the nav is pushed up, in px
  let upDistance = 0;

  // Far enough to clear the nav, its background bar and the gap above it
  const hideDistance = () => siteNav.offsetHeight + 30;
  const isUnder = () => siteNav.classList.contains("nav-under");
  const setUnder = (under) => siteNav.classList.toggle("nav-under", under);

  function setOffset(value, animate) {
    offset = value;
    siteNav.classList.toggle("nav-reveal", animate); // slide only when coming back
    siteNav.style.setProperty("--nav-offset", `${value}px`);
  }

  // Bring the nav back on top. If the section below is already covering
  // it, slide it down from above the screen; otherwise it's in view, so
  // it just stays where it is.
  function reveal() {
    if (isUnder()) {
      const covered =
        coverSection.getBoundingClientRect().top < siteNav.getBoundingClientRect().bottom;
      if (covered) {
        setOffset(hideDistance(), false); // jump out of view...
        void siteNav.offsetHeight; // ...apply that position...
      }
      setUnder(false);
    }
    setOffset(0, true); // ...then slide down into place
  }

  if (coverSection && lastY === 0) setUnder(true);

  window.addEventListener(
    "scroll",
    () => {
      const y = Math.max(0, window.scrollY); // ignore overscroll bounce
      const delta = y - lastY;
      lastY = y;

      if (coverSection && y === 0) {
        // Home page, back at the top: beneath the sections again
        setUnder(true);
        if (offset) setOffset(0, false); // (leaves a slide-in that's still running alone)
      } else if (delta > 0) {
        upDistance = 0;
        // Beneath the sections it just stays put; otherwise it moves up 1:1
        if (!isUnder()) setOffset(Math.min(offset + delta, hideDistance()), false);
      } else if (delta < 0 && (upDistance -= delta) >= revealAfter) {
        if (isUnder() || offset > 0) reveal();
      }
    },
    { passive: true }
  );

  siteNav.addEventListener("focusin", reveal);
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
