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
  // How far the hero scrolls before it pins (its sticky `top` in style.css)
  const heroScroll = () => Math.max(0, -parseFloat(getComputedStyle(hero).top) || 0);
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
        // Beneath the sections it moves only as far as the hero does (not at
        // all, unless the screen is too short for the hero); otherwise 1:1
        const next = isUnder() ? Math.min(y, heroScroll()) : offset + delta;
        setOffset(Math.min(next, hideDistance()), false);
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
// scrolled past its height (and the space below it) it's fully covered, so hide it. Otherwise a
// phone's overscroll bounce at the bottom of the page can briefly show it.
const hero = document.querySelector(".hero");

if (hero) {
  const updateHero = () => {
    const space = parseFloat(getComputedStyle(hero).marginBottom) || 0;
    hero.classList.toggle("hero-covered", window.scrollY >= hero.offsetHeight + space);
  };
  updateHero();
  window.addEventListener("scroll", updateHero, { passive: true });
  window.addEventListener("resize", updateHero);

  // Its real height, so style.css can let short screens scroll to its bottom
  new ResizeObserver(() => {
    hero.style.setProperty("--hero-full", `${hero.offsetHeight}px`);
  }).observe(hero, { box: "border-box" });

  // The map effects are at the end of this file
  cutOutHeading(hero);
  addVehicles(hero);
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setUpReveal(hero);

  // Fade the hero in (see section 9 of style.css), once the page-to-page fade
  // has finished (window.revealReady is set in the page's <head>)
  const startTyping = prepareTyping(hero.querySelector(".container > .project-title"));
  (window.revealReady || Promise.resolve()).then(() => {
    void hero.offsetHeight; // apply the hidden start first, so it animates
    hero.classList.add("is-in");
    startTyping();
    showCardsAfterHero();
  });
}

// ---------- Home page: type out "On screen, on set, on page" ----------
// Hides the text, and returns a function that types it out one letter at a time
// after its --in-delay (in style.css). Letters still to come are there but
// see-through, so nothing shifts and screen readers get the whole text.
function prepareTyping(text) {
  const letterMs = 35; // time per letter; higher is slower
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!text || reduceMotion) return () => {};

  // Split each piece of text (one per phrase) into a typed and an untyped part
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
  let total = 0;
  const pieces = nodes.map((node) => {
    const rest = document.createElement("span");
    rest.className = "hero-untyped";
    rest.textContent = node.data;
    const piece = { typed: document.createTextNode(""), rest, full: node.data, from: total };
    node.replaceWith(piece.typed, rest);
    total += node.data.length;
    return piece;
  });
  text.classList.add("is-typing");

  return () => {
    const delayMs = parseFloat(getComputedStyle(text).getPropertyValue("--in-delay")) * 1000 || 0;
    const start = performance.now() + delayMs;
    const type = (now) => {
      const count = Math.max(0, Math.floor((now - start) / letterMs));
      for (const { typed, rest, full, from } of pieces) {
        const length = Math.min(full.length, Math.max(0, count - from));
        if (length === typed.length) continue;
        typed.data = full.slice(0, length);
        rest.textContent = full.slice(length);
      }
      if (count < total) return requestAnimationFrame(type);
      pieces.forEach(({ rest }) => rest.remove());
      text.classList.remove("is-typing");
    };
    requestAnimationFrame(type);
  };
}

// ---------- Home page: fade in the project cards after the hero ----------
// They start together with "View my work" (its --in-delay in style.css sets
// when), or as soon as the page is scrolled, so nobody scrolls down to an empty
// space. They all fade in together, once, as soon as any are in view.
function showCardsAfterHero() {
  const link = document.querySelector(".hero > .hero-work-link");
  const longestWait = 4; // seconds; safety net in case the link never animates
  const scrolledPast = 40; // px; less than this doesn't count as scrolling
  const grid = document.querySelector(".project-grid");
  if (!grid) return;
  const show = () => grid.classList.add("is-in");
  if (!("IntersectionObserver" in window)) return show();

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    show();
    observer.disconnect();
  });
  const start = () => {
    clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    observer.observe(grid);
  };
  const onScroll = () => {
    if (window.scrollY > scrolledPast) start();
  };
  const timer = setTimeout(start, longestWait * 1000);
  link?.addEventListener("transitionstart", start, { once: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll(); // in case it opened partway down the page
  // Back button to a page left mid-wait: don't make them wait again
  window.addEventListener("pageshow", (event) => event.persisted && start());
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
  // Mouse only: phones also send these on a tap, which can use up the first tap
  photo.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") setClipPlaying(photo, true);
  });
  photo.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") setClipPlaying(photo, false);
  });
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
  // The slide an arrow is still gliding to, so a quick second tap moves on from
  // there instead of being lost. Forgotten on arrival, or if the visitor swipes.
  let target = null;
  const forget = () => (target = null);
  const goBy = (step) => goTo((target ?? current()) + step);
  const goTo = (i) => {
    const index = Math.max(0, Math.min(slides.length - 1, i));
    target = index;
    track.scrollTo({ left: index * track.clientWidth });
  };
  const update = () => {
    const i = current();
    if (target !== null && Math.abs(track.scrollLeft - target * track.clientWidth) < 2) forget();
    prev.disabled = i <= 0;
    next.disabled = i >= slides.length - 1;
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
  };

  prev.addEventListener("click", () => goBy(-1));
  next.addEventListener("click", () => goBy(1));
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goBy(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); goBy(1); }
  });
  track.addEventListener("scroll", update, { passive: true });
  ["pointerdown", "wheel"].forEach((type) => track.addEventListener(type, forget, { passive: true }));
  window.addEventListener("resize", forget);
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

// ---------- Home page: show the map through the heading's letters ----------
// "My name is Josh" is cut out of the charcoal panel using two blended copies of
// it (see "Panel" under Hero in style.css). The copies are only for show, so
// screen readers and the keyboard skip them.
function cutOutHeading(hero) {
  if (!window.CSS?.supports("color", "color-mix(in srgb, #000 50%, #fff)")) return;
  const text = hero.querySelector(".container");
  const link = hero.querySelector(".hero-work-link");
  for (const name of ["darken", "tint"]) {
    const panel = document.createElement("div");
    panel.className = `hero-panel hero-panel--${name}`;
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;

    const copy = document.createElement("div");
    copy.className = "hero-panel-text";
    // The h1 becomes a p, so the page still has only one main heading
    copy.innerHTML = text.innerHTML.replace(/<(\/?)h1/g, "<$1p");
    panel.append(copy, link.cloneNode(true));
    hero.append(panel);
  }
  hero.classList.add("has-cutout");
}

// ---------- Home page: vehicles on the map's tracks ----------
// Small squares that drive along the white track lines drawn on the hero's map.
// They're under the white cover, so with a mouse they show where the map has
// been uncovered. Each path was traced from hero-maprecolour.webp, in its pixels
// (2600 x 2009), so retrace them if the artwork changes.
//   color   the squares' colour
//   cars    how many squares follow each other
//   long    its length along the track, and
//   wide    its width across it, to make a rectangle instead of a square
//   gap     distance between them, center to center
//   speed   map pixels per second (there are about 2 per screen pixel)
//   round   true: circles instead of squares
//   loop    true: drives one way, then starts over; otherwise back and forth
//   circuit true: the track is a closed loop, with the cars spread evenly around it
//   under   (circuits) where the track passes under itself: the line of the part on
//           top, its width, and the stretch that goes under, as shares of a lap
//   tunnel  hides the squares where the track goes through a tube or building, or under a bridge.
//           Tunnels that cross each other go in separate items of a list
function addVehicles(hero) {
  const size = 13; // of each square, in map pixels (unless it has its own size)
  const rest = 0.06; // share of each trip spent stopped at the end
  const tracks = [
    // Tram on the main street (the site's red); goes under the bridge
    { color: "#c8433a", cars: 1, long: 19, wide: 8, speed: 38,
      tunnel: "M969,1655 969,1679", path:
      "M290,1300 329,1300 340,1302 352,1308 376,1326 382,1332 386,1338 387,1344 387,1403 " +
      "388,1424 391,1431 396,1437 403,1441 410,1443 475,1443 503,1440 618,1440 645,1443 " +
      "967,1443 977,1441 987,1435 996,1426 1013,1404 1022,1398 1031,1393 1044,1390 " +
      "1056,1390 1069,1393 1079,1398 1086,1404 1093,1412 1098,1421 1101,1430 1103,1439 " +
      "1102,1452 1099,1461 1095,1470 1086,1480 1074,1488 1066,1491 1031,1498 1017,1504 " +
      "1002,1513 990,1523 981,1535 974,1551 970,1566 968,1695 970,1718 974,1729 981,1740 " +
      "1027,1797" },
    // Railway across the park (the site's light grey)
    { color: "#e4e6e9", cars: 2, long: 26, wide: 10, gap: 29, speed: 75, path:
      "M1096,1344 1230,1043 1246,1012 1262,991 1277,980 1301,967 1333,955 1355,950 " +
      "1380,950 1394,951 1436,960 1475,963 1494,962 1643,962 1655,959 1669,952 1682,943 " +
      "1708,921 1731,907 1743,902 1760,897 1775,896 1786,896 1799,899 1833,909 2201,1028 " +
      "2216,1031 2232,1031 2255,1029" },
    // Roller coaster over the lake (the site's purple)
    { color: "#5756a4", cars: 6, long: 10, wide: 10, gap: 13, speed: 215, loop: true,
      tunnel: "M1988,424 2130,428 2192,437 M2178,392 1893,238", path:
      "M1614,412 2125,428 2185,435 2194,438 2201,441 2216,451 2223,459 2227,470 2231,492 " +
      "2231,504 2230,518 2226,534 2214,569 2210,596 2206,606 2181,637 2168,650 2140,674 " +
      "2130,686 2125,697 2122,707 2120,718 2121,729 2123,740 2127,749 2132,758 2139,767 " +
      "2152,778 2161,783 2172,787 2181,788 2195,788 2212,784 2228,775 2236,768 2242,760 " +
      "2247,753 2251,743 2254,727 2255,545 2251,509 2254,474 2253,460 2248,446 2242,435 " +
      "2232,424 2222,417 2202,405 1896,239 1881,231 1870,228 1849,224 1825,223 1810,225 " +
      "1793,230 1775,237 1754,248 1701,288" },
    // Small ride in the gardens: separate round cars going around a circuit, through
    // the green building at one end and under the red hut
    { color: "#e4e6e9", cars: 3, round: true, speed: 28, circuit: true,
      tunnel: "M904,1163 890,1176 860,1150 860,1112 871,1104 M899,976 917,963", path:
      "M965,988 919,1008 911,1014 906,1023 905,1034 907,1039 910,1045 918,1052 934,1061 " +
      "939,1068 941,1075 939,1088 939,1094 942,1101 951,1114 953,1121 951,1131 944,1140 " +
      "936,1144 920,1150 912,1154 904,1163 890,1176 860,1150 860,1112 871,1104 879,1098 " +
      "884,1092 888,1083 891,1073 891,1067 889,1052 880,1029 877,1018 877,1007 882,993 " +
      "887,986 894,980 922,959 930,954 936,952 943,952 964,956 971,959 976,965 978,972 " +
      "976,979 971,985 Z" },
    // Rafts on the river: up the ramp, down through the mountain, around the loop
    // below it, then back through the mountain (crossing under the first pass) and on
    { color: "#5756a4", cars: 3, round: true, long: 11, wide: 11, speed: 35, circuit: true,
      under: { path: "M1415,1436 1419,1455 1419,1466 1414,1478 1406,1486", width: 18, from: 0.748, to: 0.806 },
      tunnel: [
        "M1550,1265 1568,1275 M1630,1174 1573,1169 M1289,1220 1293,1234 1292,1252 " +
        "1284,1284 1273,1310 1270,1327 M1222,1321 1222,1304 1230,1287 " +
        "M1504,1453 1509,1433 M1524,1385 1528,1365",
        "M1250,1192 1262,1200 1265,1212 1270,1226 1282,1240 1304,1248 1324,1250 1346,1246 1351,1254",
      ],
      path:
        "M1504,1252 1518,1253 1532,1256 1560,1270 1576,1276 1599,1284 1613,1287 1620,1288 " +
        "1634,1287 1642,1285 1654,1280 1664,1273 1672,1262 1677,1248 1678,1232 1676,1215 " +
        "1671,1201 1663,1190 1652,1181 1646,1178 1632,1174 1613,1171 1480,1164 1364,1155 " +
        "1319,1154 1300,1155 1290,1158 1282,1163 1277,1171 1275,1176 1275,1188 1278,1200 " +
        "1289,1220 1293,1234 1292,1252 1284,1284 1273,1310 1270,1319 1270,1332 1284,1366 " +
        "1286,1372 1288,1383 1286,1394 1284,1399 1276,1410 1272,1414 1262,1420 1256,1422 " +
        "1250,1422 1244,1422 1233,1417 1228,1414 1224,1410 1218,1399 1215,1385 1215,1360 " +
        "1221,1328 1222,1304 1230,1280 1235,1222 1238,1208 1243,1197 1246,1193 1250,1192 " +
        "1262,1200 1265,1212 1270,1226 1282,1240 1304,1248 1324,1250 1345,1250 1349,1252 " +
        "1351,1257 1352,1264 1353,1280 1352,1296 1349,1334 1350,1345 1352,1350 1358,1358 " +
        "1363,1361 1380,1370 1394,1379 1398,1382 1404,1390 1408,1400 1411,1424 1419,1448 " +
        "1421,1463 1419,1473 1415,1482 1412,1486 1408,1489 1399,1492 1389,1492 1383,1490 " +
        "1372,1486 1361,1479 1352,1470 1350,1466 1348,1458 1349,1451 1351,1447 1356,1442 " +
        "1362,1439 1370,1439 1374,1440 1381,1445 1397,1457 1432,1487 1489,1539 1496,1543 " +
        "1508,1549 1520,1551 1526,1550 1537,1546 1542,1542 1549,1532 1553,1520 1552,1509 " +
        "1547,1498 1538,1489 1514,1470 1507,1462 1504,1453 1504,1448 1506,1438 1520,1404 " +
        "1527,1384 1528,1372 1527,1361 1522,1348 1516,1340 1494,1325 1478,1316 1474,1312 " +
        "1469,1300 1466,1288 1466,1283 1468,1272 1473,1264 1476,1261 1484,1255 1488,1254 " +
        "1498,1252 Z" },
    // Monorail (the site's charcoal); goes through both wings of the white building
    { color: "#2b2f36", cars: 3, long: 38, wide: 8, gap: 41, speed: 120, loop: true,
      tunnel: "M1715,1667 1804,1667 M2116,1667 2201,1667",
      path: "M200,1746 Q320,1668 440,1667 L2426,1668" },
  ];

  const make = (tag, attributes, parent) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const name in attributes) el.setAttribute(name, attributes[name]);
    parent?.append(el);
    return el;
  };
  // The outline of a thick line through the points "x,y x,y ...": along one side,
  // then back along the other
  const outline = (line, half) => {
    const points = line.trim().split(" ").map((point) => point.split(",").map(Number));
    const normals = points.slice(1).map(([x, y], i) => {
      const [dx, dy] = [x - points[i][0], y - points[i][1]];
      const length = Math.hypot(dx, dy);
      return [-dy / length, dx / length];
    });
    const side = (sign) =>
      points.map(([x, y], i) => {
        const a = normals[Math.max(0, i - 1)];
        const b = normals[Math.min(i, normals.length - 1)];
        const reach = (sign * half) / (1 + a[0] * b[0] + a[1] * b[1]);
        return `${x + (a[0] + b[0]) * reach},${y + (a[1] + b[1]) * reach}`;
      });
    return `M${[...side(1), ...side(-1).reverse()].join(" ")}Z`;
  };
  const svg = make("svg", { class: "hero-vehicles", viewBox: "0 0 2600 2009" });

  tracks.forEach((track, t) => {
    const { color, cars, long = size, wide = size, gap = 0, speed, path } = track;
    const { round, loop, circuit, tunnel, under } = track;
    // A group of cars that disappears along a line (d) of the given width. Cuts
    // the line's shape out with a clip path: a mask looks the same but is much
    // slower, as it's redrawn at full size every frame. A list of lines nests one
    // group per item, as shapes that overlap in one clip path cancel each other out.
    const makeGroup = (id, d, width, parent = svg) => {
      if (Array.isArray(d)) {
        return d.reduce((outer, line, n) => makeGroup(`${id}-${n}`, line, width, outer), parent);
      }
      const group = make("g", { fill: color }, parent);
      if (!d) return group;
      const clip = make("clipPath", { id }, svg);
      const holes = d.split("M").filter(Boolean).map((line) => outline(line, width / 2));
      make("path", { d: `M0,0H2600V2009H0Z${holes.join("")}`, "clip-rule": "evenodd" }, clip);
      group.setAttribute("clip-path", `url(#${id})`);
      return group;
    };
    const group = makeGroup(`tunnel-${t}`, tunnel, 24);
    const underGroup = under && makeGroup(`under-${t}`, under.path, under.width);
    const length = make("path", { d: path }).getTotalLength();
    const train = (cars - 1) * gap;
    const seconds = (length - train) / speed; // one trip
    for (let i = 0; i < cars; i++) {
      // Where this car is, as a share of the track, at each end of the trip
      const from = (train - i * gap) / length;
      const to = (length - i * gap) / length;
      const car = make("rect", { x: -long / 2, y: -wide / 2, width: long, height: wide }, group);
      if (round) car.setAttribute("rx", wide / 2);
      const motion = { path, rotate: "auto", repeatCount: "indefinite" };
      if (circuit) {
        const lap = length / speed;
        const timing = { dur: `${lap}s`, begin: `${(-lap * i) / cars}s` };
        make("animateMotion", { ...motion, ...timing }, car);
        if (under) {
          // Swap to a copy that goes under the crossing, just for that stretch
          const swap = (el, values) =>
            make("animate", {
              attributeName: "visibility",
              calcMode: "discrete",
              repeatCount: "indefinite",
              values,
              keyTimes: `0;${under.from};${under.to}`,
              ...timing,
            }, el);
          const copy = car.cloneNode(true);
          underGroup.append(copy);
          swap(car, "visible;hidden;visible");
          swap(copy, "hidden;visible;hidden");
        }
        continue;
      }
      make("animateMotion", {
        ...motion,
        calcMode: "linear",
        dur: `${loop ? seconds * 1.3 : seconds * 2}s`,
        begin: `${-seconds * 0.4}s`, // already on the way when the page opens
        keyPoints: loop ? `${from};${to};${to}` : `${from};${from};${to};${to};${from}`,
        keyTimes: loop ? "0;0.77;1" : `0;${rest};0.5;${0.5 + rest};1`,
      }, car);
    }
  });
  hero.querySelector(".hero-art").append(svg);

  // Parked for visitors who prefer reduced motion, while the hero is covered, and
  // (with a mouse) until the cursor first uncovers some of the map
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const update = () => {
    const has = (name) => hero.classList.contains(name);
    const unseen = has("hero-covered") || (has("cover-ready") && !has("map-uncovered"));
    if (still.matches || unseen) svg.pauseAnimations();
    else svg.unpauseAnimations();
  };
  update();
  still.addEventListener("change", update);
  new MutationObserver(update).observe(hero, { attributeFilter: ["class"] });
}

// ---------- Home page: the cursor uncovers the map's colour ----------
// A white cover sits over the colour map, under its outline (see "Map" under
// Hero in style.css). The cursor clears an oval in it, and cleared spots stay
// clear until the page is reloaded. The cover is a tiny canvas stretched over
// the map: each of its pixels remembers how clear it is now and should become.
function setUpReveal(hero) {
  const lengthRem = 4.83; // oval size along its long side, center to tip
  const widthRem = 3.05; // ...and along its thin side, center to edge
  const tiltDegrees = 15; // lean from upright; positive leans the top right
  const solidPart = 0.88; // how much of the oval is fully clear (1 = hard edge)
  const fadeMs = 90; // roughly how quickly a spot clears
  const cell = 4; // screen px per canvas pixel (higher is less work, but a softer edge)

  const art = hero.querySelector(".hero-art"); // the framed map area
  const canvas = document.createElement("canvas");
  canvas.className = "hero-cover";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let cols, rows, image;
  let target, shown; // how clear each pixel should become, and is now (0 to 1)
  let cursor = null; // where the cursor is, measured from the map area's corner, or null
  let previous = null; // where it was last frame, so fast moves leave no gaps
  let running = false;
  let lastTime = 0;

  function resize() {
    const old = shown && { cols, rows, shown };
    cols = canvas.width = Math.max(1, Math.ceil(art.offsetWidth / cell));
    rows = canvas.height = Math.max(1, Math.ceil(art.offsetHeight / cell));
    image = ctx.createImageData(cols, rows);
    image.data.fill(255); // solid white
    target = new Float32Array(cols * rows);
    shown = new Float32Array(cols * rows);
    if (old) {
      // Keep what's already uncovered, scaled to the new size
      for (let i = 0; i < shown.length; i++) {
        const col = Math.floor(((i % cols) * old.cols) / cols);
        const row = Math.floor((Math.floor(i / cols) * old.rows) / rows);
        shown[i] = target[i] = old.shown[row * old.cols + col];
        image.data[i * 4 + 3] = 255 * (1 - shown[i]);
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function draw(now) {
    const elapsed = Math.min(now - lastTime, 50);
    lastTime = now;
    const step = 1 - Math.exp(-elapsed / fadeMs);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    // Measure in oval units: turned to line up with the oval, then divided by
    // its size, so its edge is always at distance 1
    const sin = Math.sin((tiltDegrees * Math.PI) / 180);
    const cos = Math.cos((tiltDegrees * Math.PI) / 180);
    const across = (x, y) => (x * cos + y * sin) / (widthRem * rem);
    const lengthwise = (x, y) => (x * sin - y * cos) / (lengthRem * rem);
    const scaleX = art.offsetWidth / cols;
    const scaleY = art.offsetHeight / rows;
    const from = previous || cursor;
    const dx = cursor ? across(cursor.x - from.x, cursor.y - from.y) : 0;
    const dy = cursor ? lengthwise(cursor.x - from.x, cursor.y - from.y) : 0;
    const lengthSquared = dx * dx + dy * dy;
    let busy = Boolean(cursor); // keep going while the cursor is over the map...

    for (let i = 0; i < target.length; i++) {
      if (cursor) {
        // Distance to the path the cursor took since the last frame
        const x = ((i % cols) + 0.5) * scaleX - from.x;
        const y = (Math.floor(i / cols) + 0.5) * scaleY - from.y;
        const px = across(x, y);
        const py = lengthwise(x, y);
        const along = lengthSquared
          ? Math.min(1, Math.max(0, (px * dx + py * dy) / lengthSquared))
          : 0;
        const distance = Math.hypot(px - along * dx, py - along * dy);
        const edge = Math.min(1, Math.max(0, (1 - distance) / (1 - solidPart)));
        target[i] = Math.max(target[i], edge * edge * (3 - 2 * edge));
      }
      if (shown[i] === target[i]) continue;
      const gap = target[i] - shown[i];
      shown[i] = gap < 0.004 ? target[i] : shown[i] + gap * step;
      image.data[i * 4 + 3] = 255 * (1 - shown[i]);
      busy = true; // ...or a spot is still clearing
    }

    ctx.putImageData(image, 0, 0);
    previous = cursor;
    running = busy;
    if (busy) requestAnimationFrame(draw);
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      // The nav floats over the hero, so hovering it counts too, but only
      // while the hero isn't scrolled out of sight behind the sections
      const over =
        hero.contains(event.target) ||
        (window.scrollY === 0 && Boolean(event.target.closest?.(".site-nav")));
      if (!over) {
        cursor = null;
        return;
      }
      hero.classList.add("map-uncovered"); // starts the vehicles (addVehicles)
      const box = art.getBoundingClientRect();
      cursor = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (!running) {
        running = true;
        lastTime = performance.now();
        requestAnimationFrame(draw);
      }
    },
    { passive: true }
  );
  document.documentElement.addEventListener("pointerleave", () => (cursor = null));

  resize();
  art.append(canvas);
  hero.classList.add("cover-ready");

  const observer = new ResizeObserver(() => {
    if (
      cols !== Math.ceil(art.offsetWidth / cell) ||
      rows !== Math.ceil(art.offsetHeight / cell)
    )
      resize();
  });
  observer.observe(art);
}
