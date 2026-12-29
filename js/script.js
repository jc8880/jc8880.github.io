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
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setUpReveal(hero);

  // Fade the hero in (see section 9 of style.css), once the page-to-page fade
  // has finished (window.revealReady is set in the page's <head>)
  (window.revealReady || Promise.resolve()).then(() => {
    void hero.offsetHeight; // apply the hidden start first, so it animates
    hero.classList.add("is-in");
    showCardsAfterHero();
  });
}

// ---------- Home page: fade in the project cards after the hero ----------
// They start together with "View my work" (its --in-delay in style.css sets
// when), or as soon as the page is scrolled, so nobody scrolls down to an empty
// space. They all fade in together, once, as soon as any are in view.
function showCardsAfterHero() {
  const link = document.querySelector(".hero > .hero-work-link");
  const longestWait = 2.5; // seconds; safety net in case the link never animates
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
  const cell = 3; // screen px per canvas pixel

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
