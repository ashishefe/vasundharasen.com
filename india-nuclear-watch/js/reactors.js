(function () {
  const G = window.NW;
  if (!G) return;
  const { data, D, qs, esc, num, formatDate, sourceLinks, stageOrder, renderMasthead, recordSources, downloadCsv, sourceText } = G;
  renderMasthead();
  const reactors = data.reactors || [];
  const stage = (r) => r.currentStage || "—";
  const nextStage = (r) => r.nextStage || "—";
  const statusLabel = { operating: "Operating", "long-outage": "Long outage", refurbishment: "In refurbishment", excluded: "Excluded from totals" };
  const status = (r) => r.operatingStatus || "operating";
  function latestLoad(r) {
    return (r.loadFactor || []).filter((x) => x && x.value !== undefined).sort((a, b) => String(a.end || a.date || a.start || "").localeCompare(String(b.end || b.date || b.start || ""))).at(-1);
  }
  function milestoneTrail(r) {
    const milestones = Object.entries(r.milestones || {}).flatMap(([name, value]) => (Array.isArray(value) ? value : [value]).filter((m) => m && m.date).map((m) => [name, m])).sort((a, b) => a[1].date.localeCompare(b[1].date));
    const expected = Object.entries(r.expected || {}).flatMap(([name, value]) => (Array.isArray(value) ? value : [value]).filter((m) => m && m.date && m.asOf <= D.asOf).map((m) => ({ name, ...m }))).sort((a, b) => a.asOf.localeCompare(b.asOf));
    if (!milestones.length && !expected.length) return "";
    return `<details class="nw-milestones"><summary>Milestones and expected-date revisions</summary><ol class="timeline">${milestones.map(([name, m]) => { const detail = [m.wording, m.note, m.basis].filter(Boolean).join(" · ") || "Milestone"; return `<li><time>${formatDate(m.date, m.precision)}</time><div><strong>${esc(name)}</strong><p>${esc(detail)} ${sourceLinks(m.sourceIds)}</p></div></li>`; }).join("")}${expected.map((m) => { const detail = [m.wording, m.note].filter(Boolean).join(" · "); return `<li><time>${formatDate(m.date, m.precision)}</time><div><strong>Expected ${esc(m.name)}</strong><p>As of ${formatDate(m.asOf)}.${detail ? ` ${esc(detail)}` : ""} ${sourceLinks(m.sourceIds)}</p></div></li>`; }).join("")}</ol></details>`;
  }
  function expectedDates(r) {
    const rows = r.futureExpected || [];
    return rows.length ? rows.map((x) => {
      const history = x.expectedHistory || [];
      const original = history[0] || {};
      const current = history.at(-1) || {};
      const originalWording = x.originalExpectedWording || original.wording || "";
      const currentWording = x.currentExpectedWording || current.wording || "";
      const currentNote = x.currentExpectedNote || current.note || "";
      const note = currentNote && currentNote !== currentWording ? ` — ${esc(currentNote)}` : "";
      return `<div class="nw-expected-stage"><strong>${esc(x.stage)}</strong><span>Original: ${formatDate(x.originalExpectedDate, x.originalExpectedPrecision)}${originalWording ? ` — ${esc(originalWording)}` : ""}</span><span>Current: ${formatDate(x.currentExpectedDate, x.currentExpectedPrecision)}${currentWording ? ` — ${esc(currentWording)}` : ""}${note}</span><span class="nw-slip">Slip: ${esc(G.slipText(x))}</span><span class="bar-sub">${esc(x.slippageNote || "")}</span>${sourceLinks(history.flatMap((m) => m.sourceIds || []))}</div>`;
    }).join("") : "—";
  }
  const tableRows = reactors.map((r) => {
    const lf = latestLoad(r);
    const excluded = status(r) === "excluded";
    const statusNote = status(r) !== "operating" ? `<span class="nw-status ${excluded ? "is-excluded" : ""}">${esc(statusLabel[status(r)] || status(r))}</span>${r.statusNote ? `<span class="bar-sub nw-status-note">${esc(r.statusNote)}</span>` : ""}` : "";
    const unitNote = r.note ? `<span class="bar-sub nw-unit-note">${esc(r.note)}</span>` : "";
    const netSource = r.mweNet != null && r.mweNetSource ? ` (${esc(r.mweNetSource)})` : "";
    const loadBasis = lf ? `<span class="bar-sub">Basis: ${esc(lf.basis || "unknown")}</span>` : "";
    return `<tr id="${esc(r.id)}" class="${excluded ? "is-excluded" : ""}"><td class="list-name"><strong>${esc(r.name || r.id)}</strong><span>${esc(r.site || "")}${r.state ? `, ${esc(r.state)}` : ""}</span>${statusNote}${unitNote}${sourceLinks(recordSources(r))}</td><td>${esc(r.type || "—")}<span class="bar-sub">${esc(r.operator || "—")}</span></td><td class="num" data-label="Capacity">${num(r.mweGross)} / ${num(r.mweNet)}${netSource} MWe<br><span class="bar-sub">gross / net${r.mweNet == null ? "; net figure not sourced" : ""}</span></td><td data-label="Latest stage"><strong>${esc(stage(r))}</strong>${r.stageDate ? `<span class="bar-sub">${formatDate(r.stageDate, r.stagePrecision)}</span>` : ""}<span class="bar-sub">Next: ${esc(nextStage(r))}</span>${milestoneTrail(r)}</td><td data-label="Expected dates and slippage">${expectedDates(r)}</td><td data-label="Load factor">${lf ? `${num(lf.value)}%<span class="bar-sub">${lf.period ? esc(lf.period) : lf.date ? formatDate(lf.date) : `${formatDate(lf.start)}–${formatDate(lf.end)}`}</span>${loadBasis}${sourceLinks(lf.sourceIds)}` : "—"}</td></tr>`;
  });
  qs("#reactor-table tbody").innerHTML = tableRows.length ? tableRows.join("") : '<tr><td colspan="6">No public reactor rows in this edition.</td></tr>';
  const countedReactors = reactors.filter((r) => status(r) !== "excluded");
  const excludedCount = reactors.length - countedReactors.length;
  const unknownNet = countedReactors.filter((r) => r.mweNet == null);
  qs("#fleet-note").textContent = `${countedReactors.length} counted unit${countedReactors.length === 1 ? "" : "s"}${excludedCount ? `; ${excludedCount} excluded row${excludedCount === 1 ? "" : "s"} shown separately` : ""}. Gross and net MWe are shown separately. Each future stage with a dated forecast shows its original and current expected date. Slip is the calendar-month difference between the earliest and latest as-of revision.${unknownNet.length ? " Net figures are unknown for some counted units; the names are listed in the capacity footnote; net totals exclude these units." : ""}`;
  const footnote = qs("#fleet-capacity-footnote");
  if (footnote) footnote.textContent = unknownNet.length ? `Net figures are unknown for ${unknownNet.map((r) => r.name || r.id).join(", ")}. Net totals exclude these units.` : "";
  qs("#stage-list").innerHTML = stageOrder.map((s) => `<li><time>${esc(s)}</time><div><strong>${esc(s)}</strong><p>${esc(G.glossaryDefinition(s))}</p></div></li>`).join("");
  qs("#download-csv").addEventListener("click", () => {
    const rows = reactors.flatMap((r) => {
      const lf = latestLoad(r);
      return ((r.futureExpected || []).length ? r.futureExpected : [{}]).map((x) => [r.name || r.id, r.site || "", r.state || "", r.type || "", r.operator || "", r.mweGross ?? "", r.mweNet ?? "", r.mweNet == null ? "Net figure not sourced; excluded from net totals" : "", stage(r), r.stageDate ? formatDate(r.stageDate, r.stagePrecision) : "", nextStage(r), x.stage || "", x.originalExpectedDate ? formatDate(x.originalExpectedDate, x.originalExpectedPrecision) : "", x.currentExpectedDate ? formatDate(x.currentExpectedDate, x.currentExpectedPrecision) : "", x.slippageMonths ?? "", lf?.value ?? "", lf ? (lf.period || lf.date || `${lf.start || ""} to ${lf.end || ""}`) : "", sourceText(recordSources(r)), G.slipText(x), statusLabel[status(r)] || status(r), r.statusNote || "", r.mweNetSource || "", lf?.basis || "unknown"]);
    });
    downloadCsv(`india-nuclear-watch-reactors-${D.asOf || "undated"}.csv`, ["Unit", "Site", "State", "Type", "Operator", "MWe gross", "MWe net", "Net capacity note", "Latest stage", "Latest stage date", "Next stage", "Expected stage", "Original expected", "Current expected", "Slippage months", "Latest load factor", "Load factor period", "Sources", "Slippage description", "Operating status", "Status note", "Net MWe source", "Load-factor basis"], rows);
  });
})();
