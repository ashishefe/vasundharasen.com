(function () {
  const G = window.NW;
  if (!G?.reading) return;
  const { qs, esc, renderMasthead } = G;
  const { readings, months, monthLabel, byImportance, monthHref, renderList } = G.reading;
  renderMasthead();
  const month = new URLSearchParams(window.location.search).get("m");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
    qs("#reading-month-title").textContent = "Choose a reading month";
    qs("#reading-month-summary").textContent = "Choose a month from the archive to see its readings.";
    qs("#reading-month-list").innerHTML = '<p><a href="reading.html#archive">Browse the archive</a></p>';
    return;
  }
  const label = monthLabel(month);
  const rows = readings.filter((r) => r.published.slice(0, 7) === month).sort(byImportance);
  document.title = `${label} readings — India Nuclear Watch`;
  qs("#reading-month-title").textContent = label;
  qs("#reading-month-summary").textContent = `${rows.length} ${rows.length === 1 ? "piece" : "pieces"} published this month. Higher importance first, then newest first.`;
  qs("#reading-month-list").innerHTML = renderList(rows, "No readings listed for this month.");
  const previous = months.find((m) => m < month);
  const next = [...months].reverse().find((m) => m > month);
  qs("#reading-month-nav").innerHTML = [previous ? `<a rel="prev" href="${monthHref(previous)}">Previous: ${esc(monthLabel(previous))}</a>` : "", next ? `<a rel="next" href="${monthHref(next)}">Next: ${esc(monthLabel(next))}</a>` : ""].join("");
})();
