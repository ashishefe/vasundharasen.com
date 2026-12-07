(function () {
  const G = window.NW;
  if (!G) return;
  const { data, D, qs, esc, formatDate, renderMasthead } = G;
  const readings = data.readings || [];
  const months = [...new Set(readings.map((r) => r.published.slice(0, 7)))].sort().reverse();
  const monthLabel = (month) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) return "Reading archive";
    const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${names[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
  };
  const byImportance = (a, b) => b.importance - a.importance || b.published.localeCompare(a.published) || a.id.localeCompare(b.id);
  const monthHref = (month) => `reading-month.html?m=${encodeURIComponent(month)}`;
  function item(row) {
    const authors = (row.authors || []).join(", ");
    const credits = [authors, row.outlet || "Outlet not listed"].filter(Boolean).join(" · ");
    const date = row.datePrecision === "month" ? monthLabel(row.published.slice(0, 7)) : formatDate(row.published);
    const datetime = row.datePrecision === "month" ? row.published.slice(0, 7) : row.published;
    return `<article class="nw-reading-item" data-reading-id="${esc(row.id)}"><h3><a href="${esc(row.url)}" target="_blank" rel="noreferrer">${esc(row.title)}</a></h3><p class="nw-reading-credits">${esc(credits)}</p><p class="nw-reading-meta"><time datetime="${esc(datetime)}">${esc(date)}</time> · ${esc(row.kind)} · <a href="method.html#reading-bar" aria-label="${esc(row.tier)} selection tier">${esc(row.tier)}</a> · Importance ${esc(row.importance)}/5${row.viewpoint ? ` · Viewpoint: ${esc(row.viewpoint)}` : ""} · ${row.paywalled ? "Paywalled" : "Free to read"}</p><p class="nw-reading-why">${esc(row.why)}</p></article>`;
  }
  const renderList = (rows, empty = "No readings listed yet.") => rows.length ? rows.map(item).join("") : `<p class="section-note">${esc(empty)}</p>`;
  // The archive page shares the item/date helpers without initialising the main page.
  G.reading = { readings, months, monthLabel, byImportance, monthHref, renderList };
  if (!qs("#read-now-list")) return;
  renderMasthead();
  const ranked = readings.filter((r) => Number.isInteger(r.readNow) && r.readNow > 0).sort((a, b) => a.readNow - b.readNow);
  qs("#read-now-list").innerHTML = renderList(ranked.slice(0, 6), "No Read now selections in this edition.");
  const expand = qs("#reading-expand");
  expand.hidden = readings.length === 0;
  let expanded = false;
  expand.addEventListener("click", () => {
    expanded = !expanded;
    qs("#read-now-list").innerHTML = renderList(expanded ? [...readings].sort(byImportance) : ranked.slice(0, 6));
    qs("#read-now-note").textContent = expanded ? "All readings, by importance, then newest first." : "Selected pieces, in reading order, whatever their date.";
    expand.setAttribute("aria-expanded", String(expanded));
    expand.textContent = expanded ? "Show Read now selections" : "See all, by importance";
  });
  const editionMonth = (D.latestEditionId || data.editions?.[0]?.id || "").slice(0, 7);
  const currentMonth = months.includes(editionMonth) ? editionMonth : months[0];
  const currentItems = readings.filter((r) => r.published.slice(0, 7) === currentMonth).sort(byImportance);
  qs("#reading-month-note").textContent = !currentMonth ? "No readings listed yet." : currentMonth === editionMonth ? `${monthLabel(currentMonth)} · Published in this edition’s month.` : `No readings for ${monthLabel(editionMonth)}. Showing ${monthLabel(currentMonth)}, the latest month with readings.`;
  qs("#this-month-list").innerHTML = renderList(currentItems.slice(0, 6));
  const trackers = data.trackers || [];
  qs("#reading-trackers").innerHTML = trackers.length ? trackers.map((t) => `<article class="nw-reading-tracker"><h3><a href="${esc(t.url)}" target="_blank" rel="noreferrer">${esc(t.name)}</a></h3><p class="nw-reading-meta">${esc(t.publisher)}${t.updates ? ` · ${esc(t.updates)}` : ""}${typeof t.coversIndia === "boolean" ? ` · ${t.coversIndia ? "Includes India" : "International coverage"}` : ""} · Checked <time datetime="${esc(t.checkedOn)}">${esc(formatDate(t.checkedOn))}</time></p><p>${esc(t.goodFor)}</p>${t.caveat ? `<p class="section-note">${esc(t.caveat)}</p>` : ""}</article>`).join("") : '<p class="section-note">No trackers listed yet.</p>';
  const years = [...new Set(months.map((m) => m.slice(0, 4)))];
  qs("#reading-archive").innerHTML = years.length ? years.map((year) => `<div class="nw-reading-year"><h3>${esc(year)}</h3><ul>${months.filter((m) => m.startsWith(year + "-")).map((m) => { const count = readings.filter((r) => r.published.startsWith(m + "-")).length; return `<li><a href="${monthHref(m)}">${esc(monthLabel(m))}</a> <span class="nw-reading-meta">(${count} ${count === 1 ? "item" : "items"})</span></li>`; }).join("")}</ul></div>`).join("") : '<p class="section-note">The archive will appear when readings are added.</p>';
})();
