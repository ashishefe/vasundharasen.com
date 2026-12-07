(function () {
  const G = window.NW;
  if (!G) return;
  const { data, D, qs, qsa, esc, formatDate, sourceLink, classKind, sourceLinks, stageOrder, rungOrder, renderMasthead } = G;
  renderMasthead();
  qs("#disclaimer").textContent = data.site?.disclaimer || "Public-source records and clearly labelled analysis only.";
  qs("#reading-bar-list").innerHTML = (data.site?.readingBar || []).map((line) => `<li>${esc(line)}</li>`).join("");
  qs("#stage-terms").innerHTML = stageOrder.map((stage) => `<div><dt>${esc(stage)}</dt><dd>${esc(G.glossaryDefinition(stage))}</dd></div>`).join("") + '<div><dt>Slippage</dt><dd>Calendar months between the expected dates in the earliest and latest as-of revisions for each future stage. Dates retain their day, month or year precision, including financial-year dates; slips use approximate years or a minimum in months if either forecast gives only a year or financial year. A single forecast is labelled “one recorded forecast”. Every dated revision remains in the unit record.</dd></div><div><dt>Net capacity</dt><dd>Unknown net MWe appears as —. Net totals exclude units whose net figure is unknown; gross capacity remains separate.</dd></div><div><dt>Plant load factor</dt><dd>PLF compares generation with output at the stated reference capacity. Each row shows the stated basis, such as CEA or DAE/NPCIL; a missing basis remains unknown. PLF can exceed 100% when a unit generates above that reference. The ledger accepts 0–110%.</dd></div>';
  qs("#rung-terms").innerHTML = rungOrder.map((rung) => `<li><time>${esc(rung)}</time><div><strong>${esc(rung)}</strong><p>${esc(G.rungDefinition(rung))}</p></div></li>`).join("");
  const score = D.brierScore; const count = D.brierCount;
  qs("#score-method").textContent = score === undefined || score === null ? "No resolved right or wrong calls are in this edition." : `This edition's score is ${Number(score).toFixed(3)} across ${count || 0} scored calls.`;
  const glossary = data.site?.glossary || [];
  qs("#glossary-terms").innerHTML = glossary.length ? glossary.map((g) => `<div><dt>${esc(g.term || "Term")}</dt><dd>${esc(g.definition || "")}${Array.isArray(g.sourceIds) && g.sourceIds.length ? `<span class="bar-sub glossary-sources">Sources: ${sourceLinks(g.sourceIds)}</span>` : ""}</dd></div>`).join("") : '<div><dt>Glossary</dt><dd>No terms in this edition.</dd></div>';

  // Build a small, searchable citation index from all public records.
  const uses = new Map((data.sources || []).map((s) => [s.id, []]));
  const cite = (ids, label, href) => (ids || []).forEach((id) => { if (uses.has(id)) uses.get(id).push({ label, href }); });
  (data.site?.glossary || []).forEach((g) => cite(g.sourceIds, `Glossary: ${g.term || "Term"}`, "method.html#glossary"));
  const trackHref = (t) => ({ "Law & Regulation": `rules.html#${t.id}`, "Fuel & Supply Chain": "entrants.html#fuel", International: "entrants.html#international", Fleet: "reactors.html#fleet", "Fleet & Construction": "reactors.html#fleet", "New Entrants & SMRs": "entrants.html#entrants" }[t?.pillar] || "index.html");
  (data.tracks || []).forEach((t) => { const href = trackHref(t); cite(t.sourceIds, t.title, href); (t.parameters || []).forEach((p) => cite(p.sourceIds, `${t.title}: ${p.label}`, href)); });
  (data.events || []).forEach((e) => { const href = trackHref((data.tracks || []).find((t) => t.id === e.trackId)); cite(e.sourceIds, e.title, href); });
  (data.watch || []).forEach((w) => { const track = (data.tracks || []).find((t) => t.id === w.trackId); cite(w.sourceIds, `Watch: ${w.condition}`, track?.pillar === "Law & Regulation" ? "rules.html#watching" : "entrants.html#fuel"); });
  (data.reactors || []).forEach((r) => { cite(r.sourceIds, r.name || r.id, `reactors.html#${r.id}`); Object.entries(r.milestones || {}).forEach(([stage, value]) => (Array.isArray(value) ? value : [value]).forEach((m) => cite(m?.sourceIds, `${r.name || r.id}: ${stage}`, `reactors.html#${r.id}`))); Object.entries(r.expected || {}).forEach(([stage, value]) => (Array.isArray(value) ? value : [value]).forEach((m) => cite(m?.sourceIds, `${r.name || r.id}: expected ${stage}`, `reactors.html#${r.id}`))); (r.loadFactor || []).forEach((lf) => cite(lf.sourceIds, `${r.name || r.id}: load factor`, `reactors.html#${r.id}`)); });
  (data.entrants || []).forEach((e) => { cite(e.sourceIds, e.name || e.id, `entrants.html#${e.id}`); (e.evidence || []).forEach((x) => cite(x.sourceIds, `${e.name || e.id}: ${x.rung}`, `entrants.html#${e.id}`)); });
  (data.calls || []).forEach((c) => cite(c.sourceIds, `Call: ${c.statement}`, `outlook.html#${c.id}`));
  const counts = { all: (data.sources || []).length }; (data.sources || []).forEach((s) => { counts[s.class] = (counts[s.class] || 0) + 1; });
  qs("#sources-note").textContent = `${counts.all} source${counts.all === 1 ? "" : "s"} in the ledger. Each row lists where this edition cites it.`;
  const kinds = [["all", "All"], ["primary-official", "Official or company"], ["secondary-press", "Press"], ["analysis", "Analysis"]];
  qs("#kind-switch").innerHTML = kinds.map(([key, label], i) => `<button type="button" data-kind="${key}" aria-pressed="${i === 0}">${label} <span class="count">${counts[key] || 0}</span></button>`).join("");
  let kind = "all";
  function renderSources() {
    const query = qs("#source-search").value.trim().toLowerCase();
    const list = (data.sources || []).filter((s) => (kind === "all" || s.class === kind) && (!query || `${s.title} ${s.publisher} ${s.date}`.toLowerCase().includes(query)));
    qs("#source-count").textContent = `${list.length} of ${(data.sources || []).length} sources`;
    qs("#source-body").innerHTML = list.map((s) => { const entries = uses.get(s.id) || []; const seen = new Set(); const shown = entries.filter((x) => !seen.has(x.label) && seen.add(x.label)); return `<tr id="source-${esc(s.id)}"><td class="list-name">${sourceLink(s, s.title)}</td><td>${esc(s.publisher || "")}</td><td class="nowrap">${formatDate(s.date)}</td><td>${esc(classKind[s.class] || s.class || "")}</td><td class="uses">${shown.length ? shown.slice(0, 6).map((x) => `<a href="${esc(x.href)}">${esc(x.label)}</a>`).join("; ") + (shown.length > 6 ? `; and ${shown.length - 6} more` : "") : "Kept in the ledger; no current record cites it"}</td></tr>`; }).join("");
  }
  qs("#source-search").addEventListener("input", renderSources);
  qsa("#kind-switch button").forEach((button) => button.addEventListener("click", () => { kind = button.dataset.kind; qsa("#kind-switch button").forEach((b) => b.setAttribute("aria-pressed", String(b === button))); renderSources(); }));
  renderSources();
})();
