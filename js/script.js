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

// ---------- Arriving at a linked section ----------
// True when the page was opened at a section, e.g. about.html#contact.
// Until the visitor scrolls, taps, clicks or presses a key, any scrolling
// is the browser jumping to that section, not the visitor.
const arrivedAtSection = location.hash.length > 1;
let visitorActed = false;

["pointerdown", "wheel", "touchstart", "keydown"].forEach((type) =>
  window.addEventListener(type, () => (visitorActed = true), { once: true, passive: true })
);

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

      if (arrivedAtSection && !visitorActed) {
        // Jumping to a linked section on arrival: keep the nav in view
        setUnder(Boolean(coverSection) && y === 0);
        if (offset) setOffset(0, false);
      } else if (coverSection && y === 0) {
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

// ---------- Home page: hide the hero once it's covered ----------
// The hero stays pinned while the sections slide up over it. Once you've
// scrolled past its height it's fully covered, so hide it. Otherwise a
// phone's overscroll bounce at the bottom of the page can briefly show it.
const hero = document.querySelector(".hero");

if (hero) {
  const updateHero = () => {
    hero.classList.toggle("hero-covered", window.scrollY >= hero.offsetHeight);
  };
  updateHero();
  window.addEventListener("scroll", updateHero, { passive: true });
  window.addEventListener("resize", updateHero);
}

// ---------- Interests: scroll wave ----------
// As you scroll past the grid of squares on the About page, each square
// in turn (top-left to bottom-right) grows and shows its interest, then
// shrinks back as the next one grows. Lets phone visitors see every
// interest without hovering, and shows everyone what the squares do.
// Skipped for visitors who prefer reduced motion (hover/tap still work).
const interests = document.querySelector(".interests");

if (interests && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const tiles = [...interests.querySelectorAll(".interest")];

  function waveInterests() {
    const vh = window.innerHeight;
    const rect = interests.getBoundingClientRect();
    // 0 when the grid's top is 80% of the way down the screen,
    // 1 when its bottom is 20% of the way down (widen for a slower wave)
    const start = vh * 0.8;
    const end = vh * 0.2 - rect.height;
    const progress = Math.min(Math.max((start - rect.top) / (start - end), 0), 1);

    // Which square is "on": runs from just before the first to just after
    // the last, so none are expanded before or after the wave
    const position = progress * (tiles.length + 1) - 1;

    tiles.forEach((tile, i) => {
      // 1 for the current square, fading to 0 one square either side
      const amount = Math.max(1 - Math.abs(position - i), 0);
      tile.style.setProperty("--expand", amount.toFixed(3));
      tile.style.zIndex = amount > 0 ? 1 : ""; // expanded square sits on top
    });
  }

  waveInterests();
  window.addEventListener("scroll", waveInterests, { passive: true });
  window.addEventListener("resize", waveInterests);
}

// ---------- Interests: open squares ----------
// Tapping or clicking a square opens it, and it stays open while others
// are opened too; tapping it again closes it. Enter or Space does the
// same for keyboard users.
if (interests) {
  interests.querySelectorAll(".interest").forEach((tile) => {
    const toggle = () => tile.classList.toggle("is-open");
    tile.addEventListener("click", toggle);
    tile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); // Space would otherwise scroll the page
        toggle();
      }
    });
  });
}

// ---------- Links to a section lower down ----------
// Arriving from a link like about.html#contact, the browser jumps to the
// section straight away, but photos above it may still be loading, and
// as they appear they push the section further down. Once everything
// has loaded, jump to it again (unless the visitor has started scrolling).
//
// The contact section (#contact) is instead centred on the screen, both
// when arriving from another page (e.g. the home page's "Want to connect
// with me?") and when clicking a link to it on the same page ("Let's
// connect!"). Its CSS scroll-margin-top gets the first jump roughly
// centred; this then lines it up exactly.
const linkedSection = arrivedAtSection && document.getElementById(location.hash.slice(1));

function scrollToCentre(el, behavior) {
  const rect = el.getBoundingClientRect();
  const top = window.scrollY + rect.top - (window.innerHeight - rect.height) / 2;
  window.scrollTo({ top: Math.max(0, top), behavior });
}

if (linkedSection) {
  window.addEventListener("load", () => {
    if (visitorActed) return;
    if (linkedSection.id === "contact") scrollToCentre(linkedSection, "instant");
    else linkedSection.scrollIntoView({ behavior: "instant" });
  });
}

const contactSection = document.getElementById("contact");

if (contactSection) {
  document.querySelectorAll('a[href="#contact"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollToCentre(contactSection, reduceMotion ? "auto" : "smooth");
      history.replaceState(null, "", "#contact"); // keep the address bar the same as before
    });
  });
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

// ---------- About collage labels ----------
// On touch screens (no hover), tapping a photo shows its label;
// tapping it again, or tapping another photo, hides it
const collagePhotos = document.querySelectorAll(".about-photo");
collagePhotos.forEach((photo) => {
  photo.addEventListener("click", () => {
    if (window.matchMedia("(hover: hover)").matches) return; // mouse: hover handles it
    const show = !photo.classList.contains("show-label");
    collagePhotos.forEach((other) => other.classList.remove("show-label"));
    photo.classList.toggle("show-label", show);
  });
});

// ---------- About sections fade in on scroll ----------
// Each .reveal element fades in and settles into place whenever it
// scrolls into view, and resets once it's fully off screen so the
// animation plays again on return. Elements that come into view together
// (like the top of the page on load) appear one after another, 0.12s apart.
const revealItems = document.querySelectorAll(".reveal");
if (revealItems.length && "IntersectionObserver" in window) {
  const showObserver = new IntersectionObserver(
    (entries) => {
      let order = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (entry.target.classList.contains("is-visible")) return;
        entry.target.style.setProperty("--reveal-delay", `${order++ * 0.12}s`);
        entry.target.classList.add("is-visible");
      });
    },
    // Starts once the element is 10% into view, measured a little above
    // the bottom of the screen so it's clearly on screen when it moves
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );
  const hideObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) entry.target.classList.remove("is-visible");
      });
    },
    // Only resets once the element is well clear of the screen, so it
    // never resets while still visible
    { threshold: 0, rootMargin: "80px 0px 80px 0px" }
  );
  // Wait for the page-to-page fade to finish first (window.revealReady is
  // set in about.html's <head>), so the two animations don't overlap
  (window.revealReady || Promise.resolve()).then(() =>
    revealItems.forEach((item) => {
      showObserver.observe(item);
      hideObserver.observe(item);
    })
  );
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// ---------- Footer year ----------
// Keeps the copyright year current automatically
document.getElementById("year").textContent = new Date().getFullYear();
