/* Build-out page: "What is being built, and when will it really come online?"
   Each chart answers one sub-question. Headlines are computed from the data so they stay true
   each month; judgement lines live in data/pages.json behind the curator's approval.
   Grammar: solid green = done (a checkable event), hollow amber = said (a promise or expected date).
   Neutral grey marks are neither: capacity under way, waiting time, and the tracker's own what-ifs. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, esc, num, formatDate, sourceLinks, uniq, sourceMap } = G;
  const { cut, yearOf, say, Say, mark } = S;

  const reactors = (data.reactors || []).filter((r) => (r.operatingStatus || "operating") !== "excluded");
  const BUILD_STAGES = ["First pour", "Fuel loading", "First criticality", "Grid synchronisation"];
  const COL = { "First pour": "First concrete", "Fuel loading": "Fuel in", "First criticality": "Critical", "Grid synchronisation": "On grid", "Commercial operation": "Commercial" };
  const LADDER = ["First pour", "Fuel loading", "First criticality", "Grid synchronisation", "Commercial operation"];
  const running = reactors.filter((r) => r.currentStage === "Commercial operation");
  const building = reactors.filter((r) => BUILD_STAGES.includes(r.currentStage));
  const queued = reactors.filter((r) => r.currentStage === "Sanctioned");
  const sum = (list) => list.reduce((a, r) => a + (Number(r.mweGross) || 0), 0);
  const shortName = (r) => /\(([^)]+)\)/.exec(r.name || "")?.[1] || r.name || r.id;
  const first = (v) => (Array.isArray(v) ? v[0] : v) || null;
  const done = (r, stage) => first((r.milestones || {})[stage]);
  const imputed = (m) => /^(Imputed|Shared pour)/i.test(m?.basis || "");
  const src = (ids) => ({ html: sourceLinks(ids || []) });
  const tip = (text) => `data-tip="${esc(text)}"`;
  const allIds = (list) => uniq(list.flatMap((r) => G.recordSources(r)));
  const calls = new Map((data.calls || []).map((c) => [c.id, c]));
  const prob = (id) => calls.get(id)?.history?.at(-1)?.probability;
  // Until the curator approves a call, its probability is a draft and must say so.
  const callSays = (c, what) => (c.curatorApproved === true ? `Dr. Sen gives <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> to ${what}.` : `The tracker puts <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> on ${what}.`);
  const twoYearsBack = `${Number(cut.slice(0, 4)) - 2}${cut.slice(4)}`;
  const median = (xs) => { const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : null; };
  const half = (x) => { const r = S.roundHalf(x); return Number.isInteger(r) ? String(r) : `${Math.floor(r)}½`; };
  const yrs = (x) => `${half(x)} year${S.roundHalf(x) === 1 ? "" : "s"}`;
  const waitRange = (xs) => (half(Math.min(...xs)) === half(Math.max(...xs)) ? half(xs[0]) : `${half(Math.min(...xs))}–${half(Math.max(...xs))}`);
  const span = (a, b) => (a === b ? String(a) : `${a}–${b}`);
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

  // An expected date is "official" when its latest record cites an official document, "reported" when
  // only the press carries it. Dates the tracker worked out itself are never drawn as "said".
  const latestRec = (f) => (f.expectedHistory || []).at(-1) || {};
  const isInference = (f) => /tracker's (inference|calculation)/i.test(`${latestRec(f).note || f.currentExpectedNote || ""} ${latestRec(f).wording || ""}`);
  const isOfficial = (f) => (latestRec(f).sourceIds || []).some((id) => sourceMap.get(id)?.class === "primary-official");
  const expected = (r, stage) => (r.futureExpected || []).find((f) => f.stage === stage && !isInference(f)) || null;
  const cod = (r) => expected(r, "Commercial operation");
  const endYear = (d, p) => yearOf(S.endOf(d, p));
  const slipYears = (c) => endYear(c.currentExpectedDate, c.currentExpectedPrecision) - endYear(c.originalExpectedDate, c.originalExpectedPrecision);
  const datedTo = (h) => (/retrospectiv|dated (here|to)|asOf is/i.test(h.note || "") ? "dated to" : "stated");
  const yrLabel = (f) => (f.currentExpectedPrecision === "fy" ? `FY${f.currentExpectedDate.slice(2, 4)}` : f.currentExpectedDate.slice(0, 4));

  function bySite(units) {
    const m = new Map();
    units.forEach((r) => { const k = r.site || "Other"; if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
    return [...m.entries()].map(([site, u]) => ({ site, units: u, mw: sum(u) }));
  }

  /* 1 How much ----------------------------------------------------------------------------- */
  const offline = running.filter((r) => ["long-outage", "refurbishment"].includes(r.operatingStatus));
  const offlineSince = (r) => /\b(?:since|on) (?:\d+ \w+ )?(\d{4})/.exec(r.statusNote || "")?.[1];
  S.register({
    id: "bo-how-much", page: "buildout", n: 1,
    question: "How much is being built?",
    headline() {
      const ratio = sum(building) / sum(running);
      const verb = ratio >= 1 ? "more than double" : ratio >= 0.85 ? "almost double" : `add ${Math.round(ratio * 100)}% to`;
      return `${Say(building.length)} units under construction would ${verb} India's nuclear capacity`;
    },
    dek() { return `${num(sum(building))} MWe being built, on top of ${num(sum(running))} MWe in the official count.`; },
    body() {
      const off = offline.map((r) => `${esc(shortName(r))} (${num(r.mweGross)} MWe, ${r.operatingStatus === "refurbishment" ? "shut for refurbishment" : "offline"}${offlineSince(r) ? ` since ${offlineSince(r)}` : ""})`);
      return `<p>Behind them, ${say(queued.length)} more units (${num(sum(queued))} MWe) are approved with no concrete poured.${off.length ? ` The official count still includes ${list(off)}.` : ""}</p>`;
    },
    render(el) {
      const rows = [
        { label: "in the official count", note: `${running.length} units`, units: running, cls: "bo-done" },
        { label: "under construction", note: `${building.length} units`, units: building, cls: "bo-build" },
        { label: "approved, no concrete yet", note: `${queued.length} units`, units: queued, cls: "bo-queued" },
      ];
      const max = Math.max(...rows.map((r) => sum(r.units)));
      el.innerHTML = `<div class="bo-cap">${rows.map((row) => `<div class="bo-cap-row"><p class="bo-cap-label"><b>${num(sum(row.units))} MWe</b> ${esc(row.label)} <span>${esc(row.note)}</span></p>
          <div class="bo-cap-bar ${row.cls}" style="width:${(sum(row.units) / max) * 100}%">${bySite(row.units).map((g) => `<span class="bo-seg" style="flex:${g.mw}" ${tip(`${g.site}: ${g.units.map(shortName).join(", ")} · ${num(g.mw)} MWe`)}><i>${esc(g.site)}</i></span>`).join("")}</div></div>`).join("")}
        <p class="bo-cap-key"><span class="bo-k bo-k-done"></span>in commercial operation <span class="bo-k bo-k-build"></span>concrete poured, not yet in commercial operation <span class="bo-k bo-k-queued"></span>approved only</p></div>`;
    },
    howCounted: "<p>The official count is the units DAE lists as in commercial operation. It leaves out RAPS-1, shut since 2004, and so does the tracker; it keeps units that are offline, which are named under the chart. Under construction means a first pour of concrete is on record and the unit is not yet in commercial operation. Approved means a government sanction with no first pour on record. Each unit is counted at its gross rating (MWe before the plant's own use).</p>",
    evidence() {
      const units = [...running, ...building, ...queued];
      return { columns: ["Unit", "Site", "Type", "MWe gross", "Stage", "Stage date", "Sources"], rows: units.map((r) => [r.name, r.site, r.type, num(r.mweGross), r.currentStage, formatDate(r.stageDate, r.stagePrecision), src(G.recordSources(r))]), sourceIds: allIds(units) };
    },
  });

  /* 2 How far ------------------------------------------------------------------------------ */
  const orderedBuilding = [...building].sort((a, b) => (b.currentStageIndex || 0) - (a.currentStageIndex || 0) || String(done(a, "First pour")?.date).localeCompare(String(done(b, "First pour")?.date)));
  const anyImputed = building.filter((r) => imputed(done(r, "First pour")));
  S.register({
    id: "bo-how-far", page: "buildout", n: 2,
    question: "How far along is each unit?",
    headline() {
      const crit = building.filter((r) => done(r, "First criticality"));
      return crit.length ? `Only ${say(crit.length)} of the ${say(building.length)} ha${crit.length === 1 ? "s" : "ve"} gone critical` : `None of the ${say(building.length)} has gone critical yet`;
    },
    dek() {
      const grid = building.filter((r) => done(r, "Grid synchronisation"));
      const recent = building.filter((r) => (done(r, "First pour")?.date || "") > twoYearsBack);
      return `${grid.length ? `${Say(grid.length)} ha${grid.length === 1 ? "s" : "ve"} reached the grid` : "None has reached the grid"}${recent.length ? `; ${say(recent.length)} poured first concrete in the last two years` : ""}.`;
    },
    body() {
      const crit = orderedBuilding.filter((r) => done(r, "First criticality"));
      return `<p>${crit.length ? `${list(crit.map((r) => `${esc(shortName(r))} went critical on ${formatDate(done(r, "First criticality").date)}`))}.` : "None has gone critical yet."}${anyImputed.length ? ` ${list(anyImputed.map((r) => esc(shortName(r))))} ha${anyImputed.length === 1 ? "s" : "ve"} no unit-level first pour on record; ${anyImputed.length === 1 ? "it is" : "they are"} counted from a pour shared with another unit, marked ‡.` : ""}</p>`;
    },
    render(el) {
      el.innerHTML = `<table class="bo-matrix"><caption class="visually-hidden">Stage reached by each unit under construction</caption>
        <thead><tr><th scope="col">Unit</th>${LADDER.map((s) => `<th scope="col" title="${esc(s)}"${s === "Fuel loading" ? ' class="c-fuel"' : ""}>${esc(COL[s])}</th>`).join("")}</tr></thead>
        <tbody>${orderedBuilding.map((r) => `<tr><th scope="row" title="${esc(`${r.name}, ${num(r.mweGross)} MWe`)}">${esc(shortName(r))}</th>${LADDER.map((stage) => cell(r, stage).replace("<td", stage === "Fuel loading" ? '<td data-c="fuel"' : "<td")).join("")}</tr>`).join("")}</tbody></table>
        <p class="bo-note">Solid: done, with its year. Hollow: expected; a dotted ring and <i>italic</i> year mean only the press has reported it. A dash means no public date.</p>`;
      function cell(r, stage) {
          const d = done(r, stage);
          if (d) return `<td class="is-done">${mark("done", "Done")}<span ${tip(`${shortName(r)} · ${stage}: ${formatDate(d.date, d.precision)}${d.basis ? ` — ${d.basis}` : ""}`)}>${esc(d.date.slice(0, 4))}${imputed(d) ? "‡" : ""}</span></td>`;
          const e = expected(r, stage);
          if (e) { const off = isOfficial(e); return `<td class="is-said${off ? "" : " is-reported"}">${mark("said", off ? "Official expected date" : "Reported expected date")}<span ${tip(`${shortName(r)} · ${stage} expected ${formatDate(e.currentExpectedDate, e.currentExpectedPrecision)} (${off ? "official document" : "press report"})`)}>${esc(yrLabel(e))}</span></td>`; }
          return '<td class="is-empty"><span class="bo-gap" aria-label="No public date"></span></td>';
      }
    },
    howCounted: "<p>A stage counts as done only on a dated official or press record of the event itself. An expected date is the latest public date for that stage; where only the press reports it, the year is in italics. Dates the tracker has worked out itself are not shown. Many units have no public date for intermediate stages, so those cells show a dash. ‡ marks a unit with no first pour of its own on record, counted from a pour shared with its twin, as the government and IAEA PRIS count it. On phones the fuel-loading column is hidden; the chart page shows it.</p>",
    evidence() {
      return { columns: ["Unit", ...LADDER], rows: orderedBuilding.map((r) => [shortName(r), ...LADDER.map((s) => { const d = done(r, s); if (d) return `Done ${formatDate(d.date, d.precision)}${imputed(d) ? " (project pour)" : ""}`; const e = expected(r, s); return e ? `Expected ${formatDate(e.currentExpectedDate, e.currentExpectedPrecision)}${isOfficial(e) ? "" : " (press)"}` : ""; })]), sourceIds: allIds(orderedBuilding) };
    },
  });

  /* 3 How late ----------------------------------------------------------------------------- */
  const promiseUnits = building.filter((r) => (cod(r)?.expectedHistory || []).length >= 2)
    .sort((a, b) => String(cod(a).originalExpectedDate).localeCompare(String(cod(b).originalExpectedDate)));
  const slips = promiseUnits.map((r) => ({ r, y: slipYears(cod(r)) }));
  const slipped = slips.filter((s) => s.y > 0.01);
  const worst = [...slips].sort((a, b) => b.y - a.y)[0];
  S.register({
    id: "bo-how-late", page: "buildout", n: 3,
    question: "How late is each unit against its first promise?",
    headline() {
      const all = slipped.length === promiseUnits.length;
      return `${all ? `All ${say(promiseUnits.length)}` : `${Say(slipped.length)} of ${say(promiseUnits.length)}`} are now due later than first promised`;
    },
    dek() { return `Typically by about ${yrs(median(slips.map((s) => s.y)))}${worst ? `; ${esc(shortName(worst.r))}${worst.r.id === "pfbr" ? ", a prototype," : ""} by ${yrs(worst.y)}` : ""}.`; },
    body() {
      return "<p>Each line runs from the first completion date on record to today's expected date; marks between are revisions. Finished units, early and late, are compared on the next chart.</p>";
    },
    render(el) {
      const ys = promiseUnits.flatMap((r) => cod(r).expectedHistory.map((h) => yearOf(h.date)));
      const t0 = Math.floor(Math.min(...ys)) - 1, t1 = Math.ceil(Math.max(...ys)) + 1;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const step = t1 - t0 > 16 ? 5 : 4;
      const ticks = []; for (let y = Math.ceil(t0 / step) * step; y <= t1; y += step) if (Math.abs(y - yearOf(cut)) > 1.2) ticks.push(y);
      el.innerHTML = `<div class="bo-pl" style="--today:${pos(cut)}">
        <div class="bo-pl-axis" aria-hidden="true"><span></span><div>${ticks.map((y) => `<i style="left:${pos(`${y}-01-01`)}">${y}</i>`).join("")}<b style="left:${pos(cut)}">today</b></div><span></span></div>
        ${promiseUnits.map((r) => {
          const c = cod(r), hist = c.expectedHistory, a = hist[0];
          const marks = hist.map((h, i) => `<span class="bo-pm ${i === 0 ? "is-first" : "is-rev"}" style="left:${pos(h.date)}" ${tip(`${shortName(r)} · ${i === 0 ? "first promise" : "revised"}: ${formatDate(h.date, h.precision)}${h.asOf ? `, ${datedTo(h)} ${formatDate(h.asOf, "month")}` : ""}${h.wording ? ` — ${h.wording}` : ""}`)}>${mark("said", i === 0 ? "First promise" : "Revised promise")}</span>`).join("");
          const y = slipYears(c);
          return `<div class="bo-pl-row"><p class="bo-pl-name">${esc(shortName(r))}</p>
            <div class="bo-pl-track"><span class="bo-pl-line" style="left:${pos(a.date)};width:calc(${pos(c.currentExpectedDate)} - ${pos(a.date)})"></span>${marks}</div>
            <p class="bo-pl-slip">${y > 0.01 ? `${yrs(y)} later` : "on its first promise"}</p></div>`;
        }).join("")}
      </div>`;
    },
    howCounted: "<p>The first promise is the earliest public date we hold for commercial operation (or for completion, treated as commercial operation). For most units it is the “original commissioning date” in DAE's answer to Rajya Sabha question 2884 (13 Aug 2026); for RAPP-8 it is the project report of December 2008, quoted by the CAG. Where a promise was published later than the plan it describes, the record is dated to the plan and the tooltip says “dated to”. A slip runs from the end of the promised period (a “2031” promise is kept until 31 December 2031) to the end of today's expected period, rounded to the half-year. Only units with at least two dates on record are shown.</p>",
    evidence() {
      const rows = [];
      promiseUnits.forEach((r) => cod(r).expectedHistory.forEach((h, i) => rows.push([shortName(r), i === 0 ? "First promise" : "Revision", formatDate(h.date, h.precision), h.asOf ? `${datedTo(h)} ${formatDate(h.asOf)}` : "", h.wording || h.note || "", src(h.sourceIds)])));
      return { columns: ["Unit", "Record", "Completion date", "When", "Basis", "Source"], rows, sourceIds: uniq(promiseUnits.flatMap((r) => cod(r).expectedHistory.flatMap((h) => h.sourceIds || []))) };
    },
  });

  /* 4 How long ----------------------------------------------------------------------------- */
  const PLAN_700 = { months: 66, sourceIds: ["src-cag-21-2015"] };
  const family = (r) => (/VVER/.test(r.type) ? "VVER-1000" : /700/.test(r.type) ? "700 MWe PHWR" : /540/.test(r.type) ? "540 MWe PHWR" : /BWR/.test(r.type) ? "BWR" : /fast|FBR/i.test(r.type) ? "FBR" : "220 MWe PHWR");
  const group = (r, pour) => (family(r) === "220 MWe PHWR" ? (pour.date < "1990-01-01" ? "220 MWe PHWR, begun before 1990" : "220 MWe PHWR, begun 1990 or later") : family(r) === "VVER-1000" ? "1,000 MWe VVER" : family(r) === "BWR" ? "160 MWe BWR" : family(r));
  const GROUPS = ["700 MWe PHWR", "1,000 MWe VVER", "540 MWe PHWR", "220 MWe PHWR, begun 1990 or later", "220 MWe PHWR, begun before 1990", "160 MWe BWR"];
  const built = running.map((r) => { const p = done(r, "First pour"), c = done(r, "Commercial operation"); return p && c ? { r, fam: family(r), grp: group(r, p), years: yearOf(c.date) - yearOf(p.date), pour: p, cod: c } : null; }).filter(Boolean);
  const grpStats = GROUPS.map((g) => { const u = built.filter((b) => b.grp === g); return { g, u, med: median(u.map((b) => b.years)) }; }).filter((x) => x.u.length);
  const famMed = (f) => median(built.filter((b) => b.fam === f).map((b) => b.years));
  const allMed = median(built.map((b) => b.years));
  const newest700 = built.filter((b) => b.fam === "700 MWe PHWR");
  S.register({
    id: "bo-how-long", page: "buildout", n: 4, wide: true,
    question: "How long do Indian reactors take to build?",
    headline() {
      const ys = newest700.map((b) => b.years);
      return `The ${say(newest700.length)} finished 700 MWe units took ${half(Math.min(...ys))} to ${half(Math.max(...ys))} years to build, against ${half(PLAN_700.months / 12)} planned`;
    },
    dek() { return `Across all ${built.length} finished units, the middle build time is ${yrs(allMed)}.`; },
    body() {
      const fast = built.filter((b) => b.years <= 6.5).map((b) => shortName(b.r)).sort();
      return `<p>Only ${list(fast.map(esc))} took six and a half years or less. The 700 MWe and VVER units, India's newest designs, were among the slowest; the 540 MWe pair, also new to India in their day, were among the fastest.</p>`;
    },
    render(el) {
      const max = 16, pos = (y) => `${(y / max) * 100}%`;
      el.innerHTML = `<div class="bo-bt">
        <div class="bo-bt-axis" aria-hidden="true"><span></span><div>${[0, 2, 4, 6, 8, 10, 12, 14, 16].map((t) => `<i style="left:${pos(t)}">${t}</i>`).join("")}<b>years from first concrete to commercial operation</b></div><span>Middle</span></div>
        ${grpStats.map(({ g, u, med }) => `<div class="bo-bt-row"><p class="bo-pl-name">${esc(g)}<span>${u.length} unit${u.length === 1 ? "" : "s"}</span></p>
          <div class="bo-bt-track">${g === "700 MWe PHWR" ? `<span class="bo-bt-plan" style="left:${pos(PLAN_700.months / 12)}" ${tip(`Planned: ${PLAN_700.months} months from first concrete to commercial operation, in the project reports for KAPP-3&4 and RAPP-7&8 (CAG Report 21 of 2015)`)}>${mark("said", "Planned")}<em>planned</em></span>` : ""}${u.map((b) => `<span class="bo-bt-dot" style="left:${pos(b.years)}" ${tip(`${shortName(b.r)}: ${formatDate(b.pour.date, b.pour.precision || "day")} to ${formatDate(b.cod.date)}, ${b.years.toFixed(1)} years`)}>${mark("done", shortName(b.r))}</span>`).join("")}</div>
          <p class="bo-pl-slip"><b>${half(med)}</b> years</p></div>`).join("")}
      </div>`;
    },
    howCounted: "<p>Build time runs from the first pour of concrete for the reactor building (IAEA PRIS's construction start) to the start of commercial operation, for every unit in the official count. Some older start dates are known only to the month. The 220 MWe units are split at 1990 because the early builds and the later ones belong to different eras of the programme. The planned mark is the 66 months in the project reports for Kakrapar 3 and 4 and Rajasthan 7 and 8, as quoted by the CAG. For Kakrapar 4, PRIS gives the same start date as unit 3; the CAG gives March 2011.</p>",
    evidence() {
      return { columns: ["Unit", "Group", "First concrete", "Commercial operation", "Years", "Sources"], rows: [...built].sort((a, b) => GROUPS.indexOf(a.grp) - GROUPS.indexOf(b.grp) || a.years - b.years).map((b) => [shortName(b.r), b.grp, formatDate(b.pour.date, b.pour.precision || "day"), formatDate(b.cod.date), b.years.toFixed(1), src([...(b.pour.sourceIds || []), ...(b.cod.sourceIds || [])])]), sourceIds: uniq([...PLAN_700.sourceIds, ...built.flatMap((b) => [...(b.pour.sourceIds || []), ...(b.cod.sourceIds || [])])]) };
    },
  });

  /* 5 When really: three paths ------------------------------------------------------------- */
  // Official dates; India's typical pace (middle build time of all finished units); and the pace of the
  // newest big units (middle build time of finished units of the same design). Units already critical get
  // the middle criticality-to-commercial gap of finished units of their design instead. A path may put a
  // unit earlier or later than its official date, never before today.
  const gapFor = (f) => median(built.filter((b) => b.fam === f).map((b) => { const c = done(b.r, "First criticality"); return c ? yearOf(b.cod.date) - yearOf(c.date) : null; }).filter((x) => x != null));
  const tNow = yearOf(cut);
  const scenario = building.map((r) => {
    const c = cod(r); if (!c) return null;
    const official = endYear(c.currentExpectedDate, c.currentExpectedPrecision);
    const crit = done(r, "First criticality"), pour = done(r, "First pour"), f = family(r);
    const hasFamily = built.some((b) => b.fam === f);
    let typical, recent, basis;
    if (crit && hasFamily) { const g = gapFor(f); typical = recent = yearOf(crit.date) + g; basis = `Already critical: first criticality plus ${Math.round(g * 12)} months, the middle gap for finished ${f} units`; }
    else if (crit) { typical = recent = official; basis = "Already critical, and no finished unit shares its design: official date kept on every path"; }
    else { const fm = hasFamily ? famMed(f) : allMed; typical = yearOf(pour.date) + allMed; recent = yearOf(pour.date) + fm; basis = `First concrete ${formatDate(pour.date, pour.precision === "year" ? "year" : "month")}, plus ${yrs(allMed)} (all finished units) or ${yrs(fm)} (finished ${hasFamily ? f : "Indian"} units)`; }
    const floor = tNow + 0.1;
    return { r, mwe: Number(r.mweGross) || 0, official, typical: Math.max(typical, floor), recent: Math.max(recent, floor), basis, c };
  }).filter(Boolean).sort((a, b) => a.official - b.official);
  const PATHS = [
    { key: "official", label: "Official dates", short: "Official", cls: "cap-future" },
    { key: "typical", label: `India's typical pace (${half(allMed)} years)`, short: "Typical pace", cls: "cap-typ" },
    { key: "recent", label: "Pace of the newest big units", short: "Newest units' pace", cls: "cap-hist" },
  ];
  const yearText = (k, t) => (k === "official" ? String(Math.floor(t)) : `about ${Math.floor(t)}`);
  const finishBy = (k) => Math.max(...scenario.map((x) => x[k]));
  const reach = (k, target) => { let run = sum(running); for (const x of [...scenario].sort((a, b) => a[k] - b[k])) { run += x.mwe; if (run >= target) return x[k]; } return null; };
  const totalNew = scenario.reduce((a, x) => a + x.mwe, 0);
  S.register({
    id: "bo-when-really", page: "buildout", n: 6, wide: true,
    question: "So when will the new capacity really arrive?",
    headline() {
      return `At India's past build times, the new capacity arrives around ${span(Math.floor(finishBy("typical")), Math.floor(finishBy("recent")))}`;
    },
    dek() { return `Official dates finish all ${num(totalNew)} MWe by ${Math.floor(finishBy("official"))}.`; },
    body() {
      const k5 = scenario.find((x) => x.r.id === "kaiga-5");
      const call = calls.get("capacity-10gw");
      let run = sum(running); const before = []; let crosser = null;
      if (run < 10000) for (const x of scenario) { if (run + x.mwe >= 10000) { crosser = x; break; } run += x.mwe; before.push(x); }
      const pathWords = { official: "on official dates", typical: "at the typical pace", recent: "at the newest units' pace" };
      const tenGw = sum(running) >= 10000 ? "The official count is already above 10,000 MWe." : `${before.length ? `${esc(list(before.map((x) => shortName(x.r))))} would take the official count to ${num(run)} MWe, ${num(10000 - run)} short of 10,000. ` : ""}${crosser ? `On official dates the fleet passes 10,000 MWe when ${esc(shortName(crosser.r))} enters commercial operation, in ${Math.floor(crosser.official)}; ${PATHS.slice(1).map((p) => `${yearText(p.key, reach(p.key, 10000))} ${pathWords[p.key]}`).join(", ")}.` : ""}`;
      return `<p><b>The tracker's what-ifs, not forecasts.</b> They rest on India's own record, and the samples are small: the newest big units are two VVERs and three 700 MWe units, the first India built of either design. ${k5 && S.endOf(k5.c.currentExpectedDate, k5.c.currentExpectedPrecision) >= cut ? `Kaiga 5, the first of the ten units ordered together in 2017, is officially due ${formatDate(k5.c.currentExpectedDate, k5.c.currentExpectedPrecision)}; it will be the first test of whether units ordered as a fleet build faster.` : ""}</p>
        <p>${tenGw}${call ? ` ${callSays(call, `10,000 MWe by the end of ${call.resolveBy.slice(0, 4)}`)}` : ""}</p>`;
    },
    render(el) {
      const W = Math.max(320, Math.min(900, Math.round(el.clientWidth || 760))), narrow = W < 560, H = narrow ? 230 : 280;
      const L = 46, R = narrow ? 62 : 120, T = 16, B = 24;
      const t0 = 1995, t1 = Math.ceil(finishBy("recent")) + 1;
      const pts = built.map((b) => ({ t: yearOf(b.cod.date), mwe: Number(b.r.mweGross) || 0 })).sort((a, b) => a.t - b.t);
      let run = 0; const past = pts.map((p) => ({ ...p, total: (run += p.mwe) }));
      const today = sum(running), end = today + totalNew;
      const startLevel = past.filter((p) => p.t <= t0).at(-1)?.total || 0;
      const pastIn = past.filter((p) => p.t > t0);
      const yMax = Math.ceil(end / 4000) * 4000;
      const sx = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R), sy = (v) => T + (1 - v / yMax) * (H - T - B);
      const steps = (p, start, ts, te) => { let d = `M${sx(ts)},${sy(start)}`; p.forEach((q) => { d += `H${sx(q.t)}V${sy(q.total)}`; }); return d + `H${sx(te)}`; };
      const path = (k) => { let v = today; return [...scenario].sort((a, b) => a[k] - b[k]).map((x) => ({ t: x[k], total: (v += x.mwe) })); };
      const grid = []; for (let v = 0; v <= yMax; v += 4000) grid.push(`<line class="cap-grid" x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}"/><text class="cap-axis" x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${num(v)}</text>`);
      const ticks = []; for (let y = 2000; y <= t1; y += narrow ? 10 : 5) ticks.push(`<text class="cap-axis" x="${sx(y)}" y="${H - 6}" text-anchor="middle">${y}</text>`);
      const draw = (mode) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Capacity in commercial operation, ${num(today)} MWe today. ${PATHS.map((p) => `${p.label}: ${num(end)} MWe by ${yearText(p.key, finishBy(p.key))}`).join("; ")}.">
          ${grid.join("")}${ticks.join("")}
          <line class="cap-grid cap-10gw" x1="${L}" x2="${W - R}" y1="${sy(10000)}" y2="${sy(10000)}"/><text class="cap-axis" x="${L + 4}" y="${sy(10000) - 4}">10,000 MWe</text>
          <line class="cap-today" x1="${sx(tNow)}" x2="${sx(tNow)}" y1="${T}" y2="${H - B}"/>
          <path class="cap-past" d="${steps(pastIn, startLevel, t0, tNow)}"/>
          ${PATHS.filter((p) => p.key !== mode).map((p) => `<path class="${p.cls} is-faint" d="${steps(path(p.key), today, tNow, t1)}"/>`).join("")}
          ${PATHS.filter((p) => p.key === mode).map((p) => `<path class="${p.cls}" d="${steps(path(p.key), today, tNow, t1)}"/>`).join("")}
          <circle class="cap-now" cx="${sx(tNow)}" cy="${sy(today)}" r="4"/>
          <text class="cap-label" x="${sx(tNow) - 6}" y="${sy(today) - 8}" text-anchor="end">${num(today)} today</text>
          <text class="cap-label" x="${W - R + 6}" y="${sy(end) + 4}">${num(end)}</text>
          <text class="cap-label cap-label-soft" x="${W - R + 6}" y="${sy(end) + 18}">by ${mode === "official" ? "" : "~"}${Math.floor(finishBy(mode))}</text>
          <text class="cap-axis" x="${L}" y="${T - 4}">MWe gross</text>
        </svg>`;
      el.innerHTML = `<div class="bo-switch" role="radiogroup" aria-label="Which dates to draw">${PATHS.map((p, i) => `<button type="button" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-mode="${p.key}"><span class="bo-swatch ${p.cls}" aria-hidden="true"></span>${esc(p.label)}</button>`).join("")}</div>
        <div class="bo-cap-chart">${draw("official")}</div>
        <table class="bo-scen"><caption class="visually-hidden">Year each unit enters commercial operation on each path</caption><thead><tr><th scope="col">Unit</th>${PATHS.map((p) => `<th scope="col"><span class="bo-swatch ${p.cls}" aria-hidden="true"></span>${esc(p.short)}</th>`).join("")}</tr></thead>
        <tbody>${scenario.map((x) => `<tr><th scope="row"><button type="button" class="bo-tipbtn" ${tip(x.basis)}>${esc(shortName(x.r))}</button></th><td>${Math.floor(x.official)}</td><td>${Math.floor(x.typical)}</td><td>${Math.floor(x.recent)}</td></tr>`).join("")}</tbody></table>
        <p class="bo-note">Tap or tab to a unit's name to see how its years are worked out. Years are the calendar year the unit would start commercial operation.</p>`;
      const box = el.querySelector(".bo-cap-chart"), btns = [...el.querySelectorAll(".bo-switch button")];
      const pick = (b, focus) => { btns.forEach((o) => { const on = o === b; o.setAttribute("aria-checked", String(on)); o.tabIndex = on ? 0 : -1; }); box.innerHTML = draw(b.dataset.mode); if (focus) b.focus(); };
      btns.forEach((b, i) => {
        b.addEventListener("click", () => pick(b));
        b.addEventListener("keydown", (e) => { const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); pick(btns[(i + n + btns.length) % btns.length], true); });
      });
    },
    howCounted: "<p>Official dates are each unit's latest public date for commercial operation, read to the end of the stated period. The two other paths use only India's own record. <b>Typical pace:</b> a unit not yet critical gets its first-concrete date plus the middle build time of all finished Indian units. <b>Newest units' pace:</b> the same, using the middle build time of finished units of its own design (700 MWe PHWR or VVER-1000; three and two units, the first India built of either design). A unit already critical gets, on both paths, the middle gap from first criticality to commercial operation of finished units of its design; PFBR has none, so it keeps its official date. A path may put a unit earlier or later than its official date, but never before today. Capacities are gross MWe. These are the tracker's what-ifs, not forecasts; the forecasts are the calls on the Outlook page.</p>",
    evidence() {
      return { columns: ["Unit", "MWe gross", "Official date", "Typical pace", "Newest units' pace", "How it is worked out"], rows: scenario.map((x) => [shortName(x.r), num(x.mwe), formatDate(x.c.currentExpectedDate, x.c.currentExpectedPrecision), String(Math.floor(x.typical)), String(Math.floor(x.recent)), x.basis]), sourceIds: allIds(scenario.map((x) => x.r)) };
    },
  });

  /* 6 What's next -------------------------------------------------------------------------- */
  const horizon = `${Number(cut.slice(0, 4)) + 1}-12-31`;
  // Dates whose event has not happened. A date that passed in the last year stays, marked overdue.
  const yearBack = `${Number(cut.slice(0, 4)) - 1}${cut.slice(4)}`;
  const upcoming = reactors.flatMap((r) => (r.futureExpected || []).filter((f) => !isInference(f) && !done(r, f.stage)).map((f) => ({ r, f, off: isOfficial(f), overdue: S.endOf(f.currentExpectedDate, f.currentExpectedPrecision) < cut })))
    .filter(({ f }) => S.endOf(f.currentExpectedDate, f.currentExpectedPrecision) >= yearBack && f.currentExpectedDate <= horizon)
    .sort((a, b) => a.f.currentExpectedDate.localeCompare(b.f.currentExpectedDate));
  const ROW_CALL = { pfbr: ["pfbr-grid", "on the grid"], "rapp-8": ["rapp8-cod", "in commercial operation"], "kknpp-3": ["kk3-grid", "on the grid"] };
  const stageWords = (s) => ({ "Grid synchronisation": "grid connection", "Commercial operation": "commercial operation", "First criticality": "first criticality", "First pour": "first concrete" }[s] || s.toLowerCase());
  S.register({
    id: "bo-whats-next", page: "buildout", n: 7, wide: true,
    question: "What should happen next, and when?",
    headline() {
      const ahead = upcoming.filter((u) => !u.overdue), a = ahead[0];
      return a ? `First up: ${shortName(a.r)}'s ${stageWords(a.f.stage)}, expected ${formatDate(a.f.currentExpectedDate, a.f.currentExpectedPrecision)}` : `No public dates fall due by the end of ${horizon.slice(0, 4)}`;
    },
    dek() {
      const late = upcoming.filter((u) => u.overdue), ahead = upcoming.filter((u) => !u.overdue);
      const offN = ahead.filter((u) => u.off).length;
      const offText = offN === ahead.length ? (ahead.length === 1 ? "it is in an official document" : "all are in official documents") : offN === 0 ? "none is in an official document" : `${say(offN)} ${offN === 1 ? "is" : "are"} in official documents`;
      return `${ahead.length ? `${Say(ahead.length)} expected date${ahead.length === 1 ? "" : "s"} fall${ahead.length === 1 ? "s" : ""} by the end of ${horizon.slice(0, 4)}; ${offText}.` : ""}${late.length ? ` ${Say(late.length)} ha${late.length === 1 ? "s" : "ve"} already passed without the event.` : ""}`;
    },
    body() {
      return "<p>Hollow marks are expected dates; a dotted ring means only the press has reported it, and “overdue” marks a date that passed without the event. On the right is a probability that the event happens by the deadline shown, which is often later than the expected date.</p><p class=\"bo-closer\">These dates are what would change this page's answer. Every call, its test and how it will be scored is on the <a href=\"outlook.html\">Outlook page</a>.</p>";
    },
    render(el) {
      const t0 = Math.min(yearOf(cut), ...upcoming.map(({ f }) => yearOf(f.currentExpectedDate))) - 0.04, t1 = yearOf(horizon) + 0.02;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const units = [...new Map(upcoming.map(({ r }) => [r.id, r])).values()];
      const months = []; for (let y = Number(cut.slice(0, 4)); y <= Number(horizon.slice(0, 4)); y++) for (let m = 1; m <= 12; m += 3) { const d = `${y}-${String(m).padStart(2, "0")}-01`; if (d > cut && d <= horizon) months.push(d); }
      const label = (s) => ({ "Grid synchronisation": "on the grid", "Commercial operation": "commercial", "First criticality": "critical", "First pour": "first concrete" }[s] || s.toLowerCase());
      const anyDraft = Object.values(ROW_CALL).some(([id]) => calls.has(id) && calls.get(id).curatorApproved !== true);
      el.innerHTML = `<div class="bo-next">
        <div class="bo-next-axis" aria-hidden="true"><span></span><div>${months.map((d) => `<i style="left:${pos(d)}">${d.slice(5, 7) === "01" ? d.slice(0, 4) : formatDate(d, "month").slice(0, 3)}</i>`).join("")}</div><p>${anyDraft ? "Call" : "Dr. Sen's call"}</p></div>
        ${units.map((r) => {
          const items = upcoming.filter((u) => u.r.id === r.id);
          const groups = new Map(); items.forEach((u) => { const k = u.f.currentExpectedDate; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(u); });
          let lastX = -1, up = false;
          const marks = [...groups.entries()].map(([d, g]) => { const x = parseFloat(pos(d)); up = lastX >= 0 && x - lastX < 30 ? !up : false; lastX = x; const off = g.some((u) => u.off); const late = g.some((u) => u.overdue); return `<span class="bo-nm${up ? " is-up" : ""}${off ? "" : " is-reported"}${late ? " is-overdue" : ""}" style="left:${pos(d)}" ${tip(`${shortName(r)} · ${g.map((u) => u.f.stage).join(" and ")} ${late ? "was expected" : "expected"} ${formatDate(d, g[0].f.currentExpectedPrecision)} (${off ? "official document" : "press report"})${late ? "; not yet done" : ""}`)}>${mark("said", `${off ? "Official" : "Reported"} expected date${late ? ", passed" : ""}`)}<em>${esc(g.map((u) => label(u.f.stage)).join(" + "))}${late ? " · overdue" : ""}</em></span>`; }).join("");
          const rc = ROW_CALL[r.id] && calls.get(ROW_CALL[r.id][0]);
          const her = rc ? `<a class="bo-her" href="outlook.html#${esc(rc.id)}" title="${esc(rc.statement)}"><span class="bo-prob" style="--p:${prob(rc.id)}%"><i></i><b>${prob(rc.id)}%</b></span><span>${esc(ROW_CALL[r.id][1])} by ${esc(formatDate(rc.resolveBy, "month"))}</span></a>` : "<span></span>";
          return `<div class="bo-next-row"><p class="bo-pl-name">${esc(shortName(r))}</p><div class="bo-next-track">${marks}</div>${her}</div>`;
        }).join("")}
        ${anyDraft ? "" : ""}
      </div>`;
    },
    howCounted: "<p>Every stage not yet done with a public expected date between a year before the research cut and the end of next year; dates already passed are marked overdue. A date counts as official when its latest record cites a government, NPCIL or regulator document; otherwise it is a press report, drawn with a dotted ring. Dates the tracker has worked out itself are left out. Where two stages share a date (often a financial-year target), they share one mark. Each call is settled by a named public document; the Outlook page has the tests.</p>",
    evidence() {
      return { columns: ["Unit", "Stage", "Expected", "Kind", "Source"], rows: upcoming.map(({ r, f, off, overdue }) => [shortName(r), f.stage, `${formatDate(f.currentExpectedDate, f.currentExpectedPrecision)}${overdue ? " (passed)" : ""}`, off ? "Official document" : "Press report", src(latestRec(f).sourceIds)]), sourceIds: uniq(upcoming.flatMap(({ f }) => latestRec(f).sourceIds || [])) };
    },
  });

  /* 7 The wait before concrete ------------------------------------------------------------- */
  // Years from government sanction to first pour, per project; approved units still waiting run to today.
  const withSanction = reactors.filter((r) => done(r, "Sanctioned") && (done(r, "First pour") || r.currentStage === "Sanctioned"));
  const unitNo = (r) => /(\d+)$/.exec(shortName(r))?.[1];
  const projects = [...withSanction.reduce((m, r) => { const k = `${r.site}|${done(r, "Sanctioned").date}`; if (!m.has(k)) m.set(k, []); m.get(k).push(r); return m; }, new Map()).values()]
    .map((units) => {
      const s = done(units[0], "Sanctioned"), p = units.map((r) => done(r, "First pour")).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date))[0], nos = units.map(unitNo).filter(Boolean).map(Number).sort((a, b) => a - b);
      const name = nos.length ? `${units[0].site} ${nos.length > 1 ? `${nos[0]}–${nos.at(-1)}` : nos[0]}` : shortName(units[0]);
      return { units, s, p, name, waiting: !p, years: (p ? yearOf(p.date) : yearOf(cut)) - yearOf(s.date), imputed: imputed(p) };
    })
    .sort((a, b) => a.s.date.localeCompare(b.s.date) || a.name.localeCompare(b.name));
  const waitingUnits = projects.filter((p) => p.waiting).flatMap((p) => p.units);
  S.register({
    id: "bo-queue", page: "buildout", n: 5, wide: true,
    question: "Where do the years go before construction starts?",
    headline() {
      const later = projects.filter((p) => !p.waiting && p.s.date >= "2010-01-01").map((p) => p.years);
      return later.length ? `Since 2010, approval to first concrete has taken ${waitRange(later)} years` : "Projects wait years between approval and first concrete";
    },
    dek() {
      const early = projects.filter((p) => !p.waiting && p.s.date < "2010-01-01").map((p) => p.years);
      const w = projects.filter((p) => p.waiting), yearsOf = uniq(w.map((p) => formatDate(p.s.date, "year")));
      return `${early.length ? `Earlier projects took ${waitRange(early)}. ` : ""}${w.length ? `${Say(waitingUnits.length)} units approved in ${list(yearsOf)} are still waiting, ${yearsOf.length > 1 ? "up to " : ""}${half(Math.max(...w.map((p) => p.years)))} years on.` : ""}`;
    },
    body() {
      const mahi = calls.get("mahi-epc");
      const fleet = projects.filter((p) => p.s.date === "2017-05-17"), started = fleet.filter((p) => !p.waiting);
      return `<p>${fleet.length ? `The Cabinet approved ${say(fleet.reduce((a, p) => a + p.units.length, 0))} units of one design together in May 2017, to be built as a fleet; ${started.length ? (() => { const n = started.reduce((a, p) => a + p.units.length, 0); return `so far only ${list(started.map((p) => esc(p.name.replace(/(\d+)–(\d+)$/, "$1 and $2"))))} ha${n === 1 ? "s" : "ve"} started.`; })() : "none has started."}` : ""}${mahi ? ` ${callSays(mahi, `the Mahi Banswara nuclear-island contract being awarded by ${formatDate(mahi.resolveBy, "month")}`)}` : ""}</p>`;
    },
    render(el) {
      const max = Math.ceil(Math.max(...projects.map((p) => p.years)) / 2) * 2, pos = (y) => `${(y / max) * 100}%`;
      const ticks = []; for (let t = 0; t <= max; t += 2) ticks.push(t);
      el.innerHTML = `<div class="bo-wait">
        <div class="bo-bt-axis" aria-hidden="true"><span></span><div>${ticks.map((t) => `<i style="left:${pos(t)}${t === max ? ";transform:translateX(-100%)" : ""}">${t}</i>`).join("")}<b>years from government approval to first concrete</b></div></div>
        ${projects.map((p) => `<div class="bo-bt-row${p.waiting ? " is-waiting" : ""}"><p class="bo-pl-name">${esc(p.name)}<span>${p.units.length} unit${p.units.length === 1 ? "" : "s"} · ${num(sum(p.units))} MWe · approved ${formatDate(p.s.date, "year")}</span></p>
          <div class="bo-bt-track"><span class="bo-wait-bar" style="width:${pos(p.years)}" ${tip(`${p.name}: approved ${formatDate(p.s.date, p.s.precision || "day")}${p.waiting ? `; no concrete yet, ${p.years.toFixed(1)} years on` : `; first concrete ${formatDate(p.p.date, p.p.precision || "day")}${p.imputed ? " (project pour)" : ""}, ${p.years.toFixed(1)} years later`}`)}></span>${p.waiting ? "" : `<span class="bo-bt-dot" style="left:${pos(p.years)}">${mark("done", "First concrete")}</span>`}</div></div>`).join("")}
        <p class="bo-note">Grey bar: the wait. Solid mark: first concrete poured. Bars without a mark are still waiting today.</p>
      </div>`;
    },
    howCounted: "<p>From the government's sanction (for the ten-unit fleet, the Cabinet approval of May 2017) to the first pour of concrete for the reactor building. Units sharing a site and sanction date are grouped, and the wait runs to the first pour among them. Gorakhpur 1–2's sanction month comes from WNA (February 2014); NPCIL confirms the sanction but not its date. For Kakrapar 3–4 and Rawatbhata 7–8 the clock starts at NPCIL's formal sanction of October 2009; WNA reports an earlier “approval” in April 2007, and counted from that their wait would be about 3½ to 4½ years, much like Kudankulam 3–4. The long waits since then are Gorakhpur 1–2 and the 2017 fleet. Kudankulam 5–6 are left out because no sanction date has been found.</p>",
    evidence() {
      return { columns: ["Project", "Units", "Approved", "First concrete", "Years", "Sources"], rows: projects.map((p) => [p.name, p.units.map(shortName).join(", "), formatDate(p.s.date, p.s.precision || "day"), p.waiting ? "not yet" : formatDate(p.p.date, p.p.precision || "day"), p.years.toFixed(1), src([...(p.s.sourceIds || []), ...(p.p?.sourceIds || [])])]), sourceIds: uniq(projects.flatMap((p) => [...(p.s.sourceIds || []), ...(p.p?.sourceIds || [])])) };
    },
  });

  // Figures the page answer may quote as {name}, so the curator's sentence stays true each month.
  const ahead = upcoming.filter((u) => !u.overdue);
  S.facts = Object.assign(S.facts || {}, {
    buildingCount: Say(building.length),
    buildingMwe: num(sum(building)),
    buildingN: String(building.length),
    lateFigure: slipped.length === promiseUnits.length ? `All ${promiseUnits.length}` : `${slipped.length} of ${promiseUnits.length}`,
    typicalSlip: `about ${yrs(median(slips.map((s) => s.y)))}`,
    firstTestDate: ahead[0] ? formatDate(S.endOf(ahead[0].f.currentExpectedDate, ahead[0].f.currentExpectedPrecision), "month") : "None due",
    firstTestText: !ahead.length ? `No dated tests fall due before the end of ${horizon.slice(0, 4)}.` : `First test: ${shortName(ahead[0].r)}'s ${stageWords(ahead[0].f.stage)}.${ahead[1] ? ` Then ${shortName(ahead[1].r)}'s ${stageWords(ahead[1].f.stage)}, due by ${formatDate(S.endOf(ahead[1].f.currentExpectedDate, ahead[1].f.currentExpectedPrecision), "month")}.` : ""}`,
    compared: (() => { const q = sum(building) / sum(running); return q >= 1 ? "more than" : q >= 0.85 ? "almost as much again as" : `${Math.round(q * 100)}% on top of`; })(),
    pastPaceRange: span(Math.floor(finishBy("typical")), Math.floor(finishBy("recent"))),
    officialMwe: num(sum(running)),
    lateShare: slipped.length === promiseUnits.length ? "Every one is" : `${Say(slipped.length)} of ${say(promiseUnits.length)} are`,
    officialFinish: String(Math.floor(finishBy("official"))),
    typicalFinish: String(Math.floor(finishBy("typical"))),
    recentFinish: String(Math.floor(finishBy("recent"))),
    firstTests: !ahead.length ? `No dated tests fall due before the end of ${horizon.slice(0, 4)}.` : `The first tests come within months: ${list(ahead.slice(0, 2).map((u) => `${shortName(u.r)}'s ${stageWords(u.f.stage)} (expected ${formatDate(u.f.currentExpectedDate, u.f.currentExpectedPrecision === "fy" ? "fy" : "month")})`))}.`,
  });

  // The one picture to remember: plan against what the newest units actually took. Links to section 4.
  S.heroes = Object.assign(S.heroes || {}, {
    buildout() {
      if (!newest700.length) return "";
      const ys = newest700.map((b) => b.years), plan = PLAN_700.months / 12, max = Math.ceil(Math.max(...ys) + 0.5);
      const w = (y) => `${(y / max) * 100}%`;
      const rows = [`<div class="hero-row"><p>Planned</p><div><span class="hero-bar is-said" style="width:${w(plan)}" ${tip(`Planned: ${PLAN_700.months} months from first concrete to commercial operation, in the project reports (CAG Report 21 of 2015)`)}></span><b>${half(plan)} years</b></div></div>`,
        ...[...newest700].sort((a, b) => a.pour.date.localeCompare(b.pour.date)).map((b) => `<div class="hero-row"><p>${esc(shortName(b.r))}</p><div><span class="hero-bar is-done" style="width:${w(b.years)}" ${tip(`${shortName(b.r)}: first concrete ${formatDate(b.pour.date, b.pour.precision || "day")}, commercial operation ${formatDate(b.cod.date)}`)}></span><b>${half(b.years)} years</b></div></div>`)];
      return `<figure class="nw-hero" aria-labelledby="hero-h"><h2 id="hero-h">Planned ${half(plan)} years. Took ${span(half(Math.min(...ys)), half(Math.max(...ys))).replace("–", " to ")}.</h2>
        <p class="nw-hero-sub">India's ${say(newest700.length)} finished 700 MWe reactors, years from first concrete to commercial operation. <a href="#bo-how-long">Every finished unit, in section 4</a></p>
        <div class="hero-bars">${rows.join("")}</div></figure>`;
    },
  });

  S.pageMeta = Object.assign(S.pageMeta || {}, {
    buildout: { title: "Build-out", href: "buildout.html", question: "What is being built, and when will it really come online?" },
  });
})();
