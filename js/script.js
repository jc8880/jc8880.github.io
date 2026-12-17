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

// ---------- Photo labels (About collage, Film highlights) ----------
// On touch screens (no hover), tapping a photo shows its label;
// tapping it again, or tapping another photo, hides it.
// A clip (e.g. Film highlights) plays only while its label shows: on hover
// with a mouse, or after a tap on touch screens.
const collagePhotos = document.querySelectorAll(".about-photo");
const setClipPlaying = (photo, playing) => {
  const video = photo.querySelector("video");
  if (!video) return;
  if (playing) video.play().catch(() => {});
  else video.pause();
};
collagePhotos.forEach((photo) => {
  photo.addEventListener("mouseenter", () => setClipPlaying(photo, true));
  photo.addEventListener("mouseleave", () => setClipPlaying(photo, false));
  photo.addEventListener("click", () => {
    if (window.matchMedia("(hover: hover)").matches) return; // mouse: hover handles it
    const show = !photo.classList.contains("show-label");
    collagePhotos.forEach((other) => {
      other.classList.remove("show-label");
      setClipPlaying(other, false);
    });
    photo.classList.toggle("show-label", show);
    setClipPlaying(photo, show);
  });
});

// ---------- Fade in on scroll (.reveal, any page) ----------
// Each .reveal element fades in and settles into place whenever it
// scrolls into view, and resets once it's fully off screen so the
// animation plays again on return. Elements that come into view together
// (like the top of the page on load) appear one after another, 0.12s apart.
//
// A .reveal-group (e.g. a project page's takeaway cards) plays its .reveal
// items as one sequence instead: once the group is well into view, each
// item appears data-reveal-step seconds (default 0.4) after the last,
// however they were scrolled into view.
//
// An element with data-reveal-with="some-id" appears and resets together
// with the element with that id instead of on its own. Adding
// data-reveal-with-media="(media query)" limits that to screens matching
// the query; otherwise it animates on its own like any other. (Used for
// the "What's on this page" panel: beside the title on wide screens, so it
// appears with the intro text; under the video on smaller ones.)
const revealItems = document.querySelectorAll(".reveal");
if (revealItems.length && "IntersectionObserver" in window) {
  const groups = document.querySelectorAll(".reveal-group");
  const isFollower = (el) =>
    Boolean(el.dataset.revealWith) &&
    (!el.dataset.revealWithMedia || matchMedia(el.dataset.revealWithMedia).matches);
  const singles = [...revealItems].filter(
    (el) => !el.closest(".reveal-group") && !el.dataset.revealWith
  );
  const sometimesFollowers = [...revealItems].filter((el) => el.dataset.revealWith);
  // Elements following this one right now (data-reveal-with its id)
  const followers = (el) =>
    el.id
      ? [...document.querySelectorAll(`.reveal[data-reveal-with="${el.id}"]`)].filter(isFollower)
      : [];

  // Show one element (or a whole group, one item after another)
  const show = (el, delay) => {
    if (el.classList.contains("is-visible")) return delay;
    el.classList.add("is-visible");
    if (!el.classList.contains("reveal-group")) {
      [el, ...followers(el)].forEach((item) => {
        item.style.setProperty("--reveal-delay", `${delay}s`);
        item.classList.add("is-visible");
        // Mobile browsers won't start (or will pause) an autoplay video
        // while it's invisible (opacity 0), so nudge it (or any inside it,
        // e.g. the Film highlight clips) once it's shown
        const videos =
          item.tagName === "VIDEO" ? [item] : item.querySelectorAll("video");
        videos.forEach((video) => {
          if (video.autoplay && video.paused) video.play().catch(() => {});
        });
      });
      return delay + 0.12;
    }
    const step = parseFloat(el.dataset.revealStep) || 0.4;
    el.querySelectorAll(".reveal").forEach((item, i) => {
      item.style.setProperty("--reveal-delay", `${delay + i * step}s`);
      item.classList.add("is-visible");
    });
    return delay + 0.12;
  };
  const hide = (el) => {
    el.classList.remove("is-visible");
    followers(el).forEach((item) => item.classList.remove("is-visible"));
    el.querySelectorAll(".reveal").forEach((item) => item.classList.remove("is-visible"));
  };

  const onShow = (entries) => {
    let delay = 0;
    entries.forEach((entry) => {
      if (entry.isIntersecting) delay = show(entry.target, delay);
    });
  };
  // Starts once the element is 10% into view, measured a little above
  // the bottom of the screen so it's clearly on screen when it moves
  const showObserver = new IntersectionObserver(onShow, {
    threshold: 0.1,
    rootMargin: "0px 0px -40px 0px",
  });
  // Groups wait until a good part (35%) is in view, so the later items
  // aren't still below the screen when their turn comes
  const groupObserver = new IntersectionObserver(onShow, {
    threshold: 0.35,
    rootMargin: "0px 0px -40px 0px",
  });
  const hideObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) hide(entry.target);
      });
    },
    // Only resets once the element is well clear of the screen, so it
    // never resets while still visible
    { threshold: 0, rootMargin: "80px 0px 80px 0px" }
  );
  // Wait for the page-to-page fade to finish first (window.revealReady is
  // set in the page's <head>), so the two animations don't overlap
  (window.revealReady || Promise.resolve()).then(() => {
    singles.forEach((item) => {
      showObserver.observe(item);
      hideObserver.observe(item);
    });
    groups.forEach((group) => {
      groupObserver.observe(group);
      hideObserver.observe(group);
    });
    // Elements that only follow on some screens: watch them on their own
    // whenever they aren't following (and switch when the window resizes)
    sometimesFollowers.forEach((item) => {
      const update = () => {
        if (isFollower(item)) {
          showObserver.unobserve(item);
          hideObserver.unobserve(item);
          const leader = document.getElementById(item.dataset.revealWith);
          item.classList.toggle("is-visible", Boolean(leader?.classList.contains("is-visible")));
        } else {
          showObserver.observe(item);
          hideObserver.observe(item);
        }
      };
      update();
      if (item.dataset.revealWithMedia) {
        matchMedia(item.dataset.revealWithMedia).addEventListener("change", update);
      }
    });
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// ---------- Carousel ----------
// Used by the carousel section on project pages (e.g. Pavilion's posters).
// Arrows scroll the track one image at a time; the counter and the
// arrows' disabled state follow along (also when swiping on a phone).
// Works for any number of carousels on a page.
document.querySelectorAll(".carousel").forEach((carousel) => {
  const track = carousel.querySelector(".carousel-track");
  const slides = track.querySelectorAll(".carousel-slide");
  const prev = carousel.querySelector(".carousel-arrow--prev");
  const next = carousel.querySelector(".carousel-arrow--next");
  const count = carousel.nextElementSibling?.classList.contains("carousel-count")
    ? carousel.nextElementSibling
    : null;

  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const goTo = (i) => {
    const index = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: index * track.clientWidth });
  };
  const update = () => {
    const i = current();
    prev.disabled = i <= 0;
    next.disabled = i >= slides.length - 1;
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
  };

  prev.addEventListener("click", () => goTo(current() - 1));
  next.addEventListener("click", () => goTo(current() + 1));
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current() - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current() + 1); }
  });
  track.addEventListener("scroll", update, { passive: true });
  update();
});

// ---------- Scrolling image strip ----------
// Used in project page text sections (e.g. Pavilion's sketches). The strip
// scrolls on its own (CSS animation). The arrows over it jump it forward or
// back by one image with a short glide, then it carries on. With reduced
// motion (no animation) they scroll the strip instead. Works for any
// number of strips on a page.
document.querySelectorAll(".image-strip").forEach((marquee) => {
  const controls = marquee.nextElementSibling;
  if (!controls?.classList.contains("image-strip-controls")) return;
  const rows = [...marquee.querySelectorAll(".image-strip-row")];

  // One image plus the gap after it, in pixels
  const stepPx = () =>
    rows[0].querySelector("li").offsetWidth +
    parseFloat(getComputedStyle(rows[0]).columnGap);

  let frame = 0;
  let leftover = 0; // part of a jump not finished yet (if clicked again quickly)

  const nudge = (dir) => {
    const anims = rows.flatMap((row) => row.getAnimations());
    if (!anims.length) {
      marquee.scrollBy({ left: dir * stepPx(), behavior: "smooth" });
      return;
    }
    const duration = anims[0].effect.getComputedTiming().duration;
    // Time the animation takes to move one image
    const shift = leftover + (dir * duration * stepPx()) / rows[0].offsetWidth;
    const from = anims[0].currentTime;
    const t0 = performance.now();
    const glide = 400; // ms
    leftover = shift; // nothing moved yet

    cancelAnimationFrame(frame);
    const step = (now) => {
      const p = Math.min(1, (now - t0) / glide);
      const eased = 1 - Math.pow(1 - p, 3);
      leftover = shift * (1 - eased);
      let t = (from + (now - t0) + shift * eased) % duration;
      if (t < 0) t += duration;
      anims.forEach((anim) => (anim.currentTime = t));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  controls.querySelector(".image-strip-arrow--prev").addEventListener("click", () => nudge(-1));
  controls.querySelector(".image-strip-arrow--next").addEventListener("click", () => nudge(1));
});

// ---------- On this page (project pages) ----------
// "What's on this page" list. On wide screens (see css/style.css) it sits
// at the top-left; this places it.
const pageContents = document.querySelector(".page-contents");
if (pageContents) {
  // Position: level with the top of the page title (as it sits when the
  // page is at the top), and lined up with the left edge of the page
  // content, like the "Overview" and "Takeaways" headings
  const title = document.querySelector(".project-page h1");
  const container = document.querySelector(".project-page .container");
  const place = () => {
    if (title) {
      // offsetTop ignores the title's fade-in shift, so this is where it settles
      let top = 0;
      for (let el = title; el; el = el.offsetParent) top += el.offsetTop;
      pageContents.style.top = `${top - 4}px`; // - the label's top padding
    }
    if (container) {
      const left = container.getBoundingClientRect().left + window.scrollX;
      const padding = parseFloat(getComputedStyle(container).paddingLeft);
      pageContents.style.left = `${left + padding}px`;
    }
  };
  place();
  window.addEventListener("resize", place);
  document.fonts?.ready.then(place); // text can shift once the fonts load
}

// ---------- Footer year ----------
// Keeps the copyright year current automatically
document.getElementById("year").textContent = new Date().getFullYear();
