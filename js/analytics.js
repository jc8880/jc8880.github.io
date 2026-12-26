// Cloudflare Web Analytics, loaded on every page.
// Results: https://dash.cloudflare.com > Web Analytics
//
// HOW TO STOP COUNTING MY OWN VISITS
//   1. Open this link in the browser you want to skip:
//        https://jc8880.github.io/?analytics=off
//   2. A popup confirms it. That browser is now skipped on every page.
//
//   Do this again when:
//     - I clear my site data or cookies
//     - I use a new browser, phone or computer
//     - I use a private window (it will always forget the setting)
//     - I use Safari and haven't visited in about a week
//
//   To count this browser again: https://jc8880.github.io/?analytics=on
//
// HOW TO CHECK IT
//   Open the live site, press F12, go to the Network tab and refresh.
//     - beacon.min.js is listed: this browser is being counted
//     - beacon.min.js is missing or blocked: this browser is not being counted
//
// IF I CHANGE THINGS LATER
//   - New page: add this line just before </body>:
//       <script src="js/analytics.js"></script>
//   - New domain: update LIVE_HOST below, or tracking stops. Also update the
//     site in Cloudflare, and TOKEN if it gives me a new one.
(function () {
  const TOKEN = "35bc90fde61e4f9797d0323a510b1edd";
  const LIVE_HOST = "jc8880.github.io";
  const KEY = "analytics-off";

  const setting = new URLSearchParams(location.search).get("analytics");
  let optedOut = setting === "off";

  // localStorage can throw if the browser blocks site storage
  try {
    const wasOff = localStorage.getItem(KEY) === "true";

    // The popups only show when the setting actually changes
    if (setting === "off" && !wasOff) {
      localStorage.setItem(KEY, "true");
      alert("Analytics is now off in this browser.");
    } else if (setting === "on" && wasOff) {
      localStorage.removeItem(KEY);
      alert("Analytics is now on in this browser.");
    }
    optedOut = localStorage.getItem(KEY) === "true";
  } catch (e) {
    if (setting) alert("Could not save the analytics setting in this browser.");
  }

  // Skip local previews and opted-out browsers
  if (location.hostname !== LIVE_HOST || optedOut) return;

  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.setAttribute("data-cf-beacon", JSON.stringify({ token: TOKEN }));
  document.head.appendChild(script);
})();
