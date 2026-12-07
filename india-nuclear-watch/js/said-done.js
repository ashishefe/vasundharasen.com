/* Said versus done: the visual grammar every answer page shares.
   Done = a checkable event (solid mark). Said = a promise or expected date (hollow mark).
   Also holds the chart registry that answer pages and chart.html both read. */
(function () {
  const G = window.NW;
  if (!G) return;
  const { data, esc, formatDate } = G;
  const edition = (data.editions || []).at(-1) || {};
  const cut = edition.researchCut || new Date().toISOString().slice(0, 10);

  // Decimal year from an ISO date; precision widens to the end of the stated period.
  function yearOf(d) {
    const [y, m, dd] = String(d).split("-").map(Number);
    return y + ((m - 1) * 30.4375 + (dd - 1)) / 365.25;
  }
  // The latest day a date of a given precision could mean (a "2031" promise is kept until 31 Dec 2031).
  function endOf(date, precision) {
    const [y, m] = String(date).split("-").map(Number);
    if (precision === "year") return `${y}-12-31`;
    if (precision === "fy") return date; // stored as the FY's last day already
    if (precision === "month") { const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return `${y}-${String(m).padStart(2, "0")}-${last}`; }
    return date;
  }
  const yearsBetween = (a, b) => yearOf(b) - yearOf(a);
  const roundHalf = (x) => Math.round(x * 2 + 1e-9) / 2; // the nudge stops 4.25 rounding down through float noise
  function aboutYears(x) {
    const r = roundHalf(x);
    if (r < 1) return "under a year";
    const whole = Number.isInteger(r) ? String(r) : `${Math.floor(r)} and a half`;
    return `about ${whole} year${r === 1 ? "" : "s"}`;
  }
  const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const say = (n) => (n >= 0 && n < words.length ? words[n] : String(n));
  const Say = (n) => { const s = say(n); return s.charAt(0).toUpperCase() + s.slice(1); };

  // Marks. `done` solid, `said` hollow. Shape carries the meaning, colour repeats it.
  const mark = (kind, label) => `<span class="sd sd-${kind}" role="img" aria-label="${esc(label || (kind === "done" ? "Done" : "Said"))}"></span>`;
  const keyHtml = () => `<span class="sd-key">${mark("done", "Solid mark")}<b>Done</b> a checkable event: concrete poured, fuel loaded, a reactor critical, power on the grid</span><span class="sd-key">${mark("said", "Hollow mark")}<b>Said</b> a promise or expected date <span class="is-reported">${mark("said", "Dotted hollow mark")}</span> only the press has reported it</span><span class="sd-key">${mark("neutral", "Grey mark")}<b>Neither</b> work under way, time spent waiting, or the tracker's what-ifs</span>`;

  // A judgement headline is the curator's claim. Until she approves it, it says so.
  function draftFlag(entry) {
    return entry && entry.curatorApproved === true ? "" : "";
  }
  const pageText = (pageId, key) => ((data.pages || {})[pageId] || {})[key] || null;

  const registry = [];
  function register(def) { registry.push(def); }
  const charts = (page) => registry.filter((c) => !page || c.page === page);
  const chart = (id) => registry.find((c) => c.id === id);

  window.SD = { cut, edition, yearOf, endOf, yearsBetween, aboutYears, roundHalf, say, Say, mark, keyHtml, draftFlag, pageText, register, charts, chart, formatDate };
})();
