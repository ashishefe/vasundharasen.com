/* Fleet page: "How much nuclear power does India actually get, and is that improving?"
   Capacity on paper (MWe in the official count) against power delivered (load factor, units shut,
   ageing units). Headlines are computed from the data; judgement lives in the page answer behind
   the curator's approval. Grammar as on Build-out: solid green = done (a measured or checkable
   event), hollow amber = said (a promise or expected date), grey = neither. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, esc, num, formatDate, sourceLinks, uniq, sourceMap } = G;
  const { cut, yearOf, say, Say, mark } = S;

  const all = data.reactors || [];
  const reactors = all.filter((r) => (r.operatingStatus || "operating") !== "excluded");
  const leftOut = all.filter((r) => r.operatingStatus === "excluded");
  const fleet = reactors.filter((r) => r.currentStage === "Commercial operation");
  const isOff = (r) => ["long-outage", "refurbishment"].includes(r.operatingStatus);
  const offline = fleet.filter(isOff);
  const inService = fleet.filter((r) => !isOff(r));
  const sum = (list) => list.reduce((a, r) => a + (Number(r.mweGross) || 0), 0);
  const shortName = (r) => /\(([^)]+)\)/.exec(r.name || "")?.[1] || r.name || r.id;
  const first = (v) => (Array.isArray(v) ? v[0] : v) || null;
  const done = (r, stage) => first((r.milestones || {})[stage]);
  const src = (ids) => ({ html: sourceLinks(ids || []) });
  const tip = (text) => `data-tip="${esc(text)}"`;
  // A keyboard-reachable label that shows the same tooltip (as on Build-out's scenario table).
  const tipBtn = (label, text) => `<button type="button" class="bo-tipbtn" ${tip(text)}>${esc(label)}</button>`;
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const half = (x) => { const r = S.roundHalf(x); return Number.isInteger(r) ? String(r) : `${Math.floor(r)}½`; };
  const yrs = (x) => `${half(x)} year${S.roundHalf(x) === 1 ? "" : "s"}`;
  const pct = (v) => `${Math.round(v)}%`;
  const median = (xs) => { const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : null; };
  const calls = new Map((data.calls || []).map((c) => [c.id, c]));
  const prob = (id) => calls.get(id)?.history?.at(-1)?.probability;
  const callSays = (c, what) => (c.curatorApproved === true ? `Dr. Sen gives <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> to ${what}.` : `The tracker puts <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> on ${what}.`);
  const fleetMwe = sum(fleet);
  const horizon = `${Number(cut.slice(0, 4)) + 1}-12-31`;

  // Fleet-level figures from data/fleet.json, each with its source.
  const F = data.fleet || {};
  const CEA = F.loadFactors || [];
  const cea = Object.fromEntries(CEA.map((x) => [x.key, x]));
  const NPCIL_UTIL = Object.assign({ sourceIds: [] }, ...(F.npcilUtilisation || []).map((x) => ({ [x.key]: x.value, sourceIds: x.sourceIds })));
  // Hours in a financial-year period, from its label ("FY 2025-26" runs 1 Apr 2025 to 31 Mar 2026).
  const hoursIn = (x) => { const y = /^FY (\d{4})/.exec(x.label || "")?.[1]; return y ? Math.round((Date.UTC(+y + 1, 3, 1) - Date.UTC(+y, 3, 1)) / 3.6e6) : null; };
  const baseNote = (x) => (x.measure || "").split("Base: ")[1] || (x.base ? `${num(x.base)} MW` : "");
  // Average output: generation over hours where CEA gives generation; otherwise load factor × a stated base.
  const avgMw = (x) => {
    const h = hoursIn(x);
    if (x.gwh && h) return Math.round((x.gwh * 1000) / h / 10) * 10;
    return x.base ? Math.round(((x.value / 100) * x.base) / 10) * 10 : null;
  };
  const avgHow = (x) => (x.gwh && hoursIn(x) ? `${num(x.gwh, 2)} GWh generated ÷ ${num(hoursIn(x))} hours` : `CEA load factor ${x.value}% × ${num(x.base)} MW`);
  const upDown = (a, b) => (b > a ? "up from" : b < a ? "down from" : "the same as");

  // Outages and unit status, one wording used in every section.
  const OUTAGES = (F.outages || []).map((o) => ({ ...o, from: o.shutDate, fromSrc: o.shutSourceIds || [], r: all.find((r) => r.id === o.id) })).filter((o) => o.r);
  const outageOf = (r) => OUTAGES.find((o) => o.id === r.id);
  const criticalAgain = (r) => isOff(r) && (/criticality again/i.test(r.statusNote || "") || outageOf(r)?.back?.partial);
  const statusText = (r) => {
    if (!isOff(r)) return r.operatingStatus === "excluded" ? "left out of the count" : "in service";
    if (criticalAgain(r)) return "reported critical again; grid return not confirmed";
    const o = outageOf(r);
    return o ? `in refurbishment since ${formatDate(o.from, "month")}` : "in refurbishment";
  };

  // New units: under construction, and either critical already or due in commercial operation by the horizon.
  const BUILD = ["First pour", "Fuel loading", "First criticality", "Grid synchronisation"];
  const latestRec = (f) => (f.expectedHistory || []).at(-1) || {};
  const isInference = (f) => /tracker's (inference|calculation)/i.test(`${latestRec(f).note || f.currentExpectedNote || ""} ${latestRec(f).wording || ""}`);
  const codOf = (r) => (r.futureExpected || []).find((f) => f.stage === "Commercial operation" && !isInference(f));
  const newUnits = reactors.filter((r) => BUILD.includes(r.currentStage)).map((r) => ({ r, f: codOf(r), crit: done(r, "First criticality") }))
    .filter((x) => x.crit || (x.f && x.f.currentExpectedDate <= horizon))
    .sort((a, b) => String(a.f?.currentExpectedDate || "9999").localeCompare(String(b.f?.currentExpectedDate || "9999")));

  /* 1 What is in the count, and what is running ------------------------------------------- */
  const bySite = (units) => { const m = new Map(); units.forEach((r) => { const k = r.site || "Other"; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); return [...m.entries()].map(([site, u]) => ({ site, units: u, mw: sum(u) })); };
  S.register({
    id: "fl-in-count", page: "fleet", n: 1,
    question: "How much capacity is in the official count, and how much of it is running?",
    headline() {
      if (!offline.length) return `All ${fleet.length} reactors in the official count are in service`;
      return `${Say(offline.length)} of the ${fleet.length} reactors in the official count, ${num(sum(offline))} MWe, ${offline.length === 1 ? "is" : "are"} shut for repair`;
    },
    dek() { return offline.length ? `The other ${inService.length}, ${num(sum(inService))} MWe, are in service. The official count is ${num(fleetMwe)} MWe.` : `The official count is ${num(fleetMwe)} MWe.`; },
    body() {
      const off = offline.map((r) => `${esc(shortName(r))} (${num(r.mweGross)} MWe) ${criticalAgain(r) ? "is reported critical again, but its return to the grid is not confirmed" : `has been ${statusText(r)}`}`);
      const crit = newUnits.filter((x) => x.crit), due = newUnits.filter((x) => !x.crit);
      const first = offline.length ? `<p>As of ${formatDate(cut)}, ${list(off)}. ${offline.length === 1 ? "It stays" : `${offline.length === 2 ? "Both" : "All"} stay`} in the official count while shut.</p>` : "";
      const left = leftOut.length ? `${list(leftOut.map((r) => `${esc(shortName(r))} (${num(r.mweGross)} MWe)`))}${leftOut.length === 1 && /since (\d{4})/.test(leftOut[0].statusNote || "") ? `, shut since ${/since (\d{4})/.exec(leftOut[0].statusNote)[1]},` : ""} ${leftOut.length === 1 ? "is" : "are"} left out of the count. ` : "";
      const news = crit.length || due.length ? `${crit.length ? `${list(crit.map((x) => esc(shortName(x.r))))} ha${crit.length === 1 ? "s" : "ve"} gone critical` : ""}${crit.length && due.length ? ", and " : ""}${due.length ? `${list(due.map((x) => esc(shortName(x.r))))} ${due.length === 1 ? "is" : "are"} due in commercial operation by the end of ${horizon.slice(0, 4)}` : ""}. New units join the count only when they enter commercial operation; their progress is on the <a href="buildout.html">Build-out page</a>.` : "";
      return `${first}${left || news ? `<p>${left}${news}</p>` : ""}`;
    },
    render(el) {
      const segs = [...bySite(inService).map((g) => ({ ...g, cls: "", name: g.site })), ...offline.map((r) => ({ site: r.site, units: [r], mw: sum([r]), cls: " is-off", name: shortName(r) }))];
      el.innerHTML = `<div class="bo-cap"><div class="bo-cap-row"><p class="bo-cap-label"><b>${num(fleetMwe)} MWe</b> in the official count <span>${fleet.length} units</span></p>
          <div class="bo-cap-bar bo-done fl-count">${segs.map((g) => `<span class="bo-seg${g.cls}" style="flex:${g.mw}" ${tip(`${g.cls ? `${g.name}, ${statusText(g.units[0])}` : g.site}: ${g.units.map((r) => shortName(r)).join(", ")} · ${num(g.mw)} MWe`)}><i>${esc(g.name)}</i></span>`).join("")}</div>
          <p class="fl-count-split"><span><b>${num(sum(inService))} MWe</b> in service, ${inService.length} units</span>${offline.length ? `<span><b>${num(sum(offline))} MWe</b> shut: ${esc(list(offline.map(shortName)))}</span>` : ""}</p></div>
        <p class="bo-cap-key"><span class="bo-k bo-k-done"></span>in service${offline.length ? ' <span class="bo-k fl-k-off"></span>shut for repair, still in the count' : ""}</p></div>`;
    },
    howCounted: "<p>The official count is the reactors DAE lists as in commercial operation: 24 units and 8,780 MWe in its answers to Parliament and in NPCIL's statement of 31 Aug 2026. It leaves out RAPS-1, in “extended shutdown” since 2004. A unit counts as shut when the latest public record says it is in refurbishment and no confirmed return to the grid is on record; refuelling and maintenance stops are not counted here. A unit that has gone critical again but whose grid return rests on trade outlets only still counts as shut. Capacity is gross MWe, before the plant's own use.</p>",
    evidence() {
      const units = [...inService, ...offline, ...leftOut];
      return { columns: ["Unit", "Site", "Type", "MWe gross", "Status", "Note", "Sources"], rows: units.map((r) => [r.name, r.site, r.type, num(r.mweGross), statusText(r), r.statusNote || "", src(G.recordSources(r))]), sourceIds: uniq([...units.flatMap((r) => G.recordSources(r)), "src-ls-sq251-2025", "src-npcil-agm-2026"]) };
    },
  });

  /* 2 How hard does the fleet run ---------------------------------------------------------- */
  S.register({
    id: "fl-how-hard", page: "fleet", n: 2,
    question: "How hard does the fleet run, and is that improving?",
    headline() { return `From April to October 2026 the fleet ran at ${pct(cea.ytd26.value)} of its capacity`; },
    dek() { const u = upDown(cea.ytd25.value, cea.ytd26.value); return `${u.charAt(0).toUpperCase()}${u.slice(1)} ${pct(cea.ytd25.value)} in the same months of 2025; the whole of FY 2025-26 ran at ${pct(cea.fy26.value)}.`; },
    body() {
      const drop = ((cea.fy25.gwh - cea.fy26.gwh) / cea.fy25.gwh) * 100;
      return `<p>These are the Central Electricity Authority's load factors: output as a share of what the capacity in the count could produce running flat out, shut units included. In FY 2025-26 output fell ${num(drop, 1)}% and the load factor fell from ${pct(cea.fy25.value)} to ${pct(cea.fy26.value)}. It fell further than output because the base grew: RAPP-7 joined the count on 15 Apr 2025 and reached its full 700 MW only on 10 Feb 2026.</p>
        <p>NPCIL publishes a different measure, “capacity utilisation”, which appears to leave out units under repair: ${NPCIL_UTIL.fy26}% in FY 2025-26, against ${NPCIL_UTIL.fy25}%. The two should not be compared with each other.</p>`;
    },
    render(el) {
      const groups = uniq(CEA.map((x) => x.group));
      el.innerHTML = `<div class="fl-plf">
        <div class="fl-plf-axis" aria-hidden="true"><span></span><div>${[0, 25, 50, 75, 100].map((t) => `<i style="left:${t}%">${t}%</i>`).join("")}</div></div>
        ${groups.map((g) => `<p class="fl-plf-group">${esc(g)}</p>${CEA.filter((x) => x.group === g).map((x) => `<div class="fl-plf-row"><p class="bo-pl-name">${esc(x.label)}</p>
          <div class="fl-plf-track"><span class="fl-bar is-done" style="width:${x.value}%" ${tip(`${x.label}: CEA load factor ${x.value}%${x.gwh ? `; ${num(x.gwh, 0)} GWh generated` : ""}. Base: ${baseNote(x)}`)}></span></div>
          <p class="fl-plf-val"><b>${num(x.value, 1)}%</b></p></div>`).join("")}`).join("")}
        <p class="bo-note">Full years are compared with full years, and April–October with the same months a year earlier.</p>
      </div>`;
    },
    howCounted: "<p>CEA's plant load factor for the nuclear fleet: electricity generated, divided by what the capacity in the count would generate running at full rating for every hour of the period. CEA weights each unit's capacity by the days it was in the count, and a unit shut for repair still counts against the fleet. So the base for FY 2025-26 is about 8,753 MW, not 8,780: RAPP-7's 700 MW counts from its commercial operation on 15 Apr 2025. The FY 2024-25 base is 8,080 MW. Both bases are the tracker's calculation from CEA's generation and load factor. April–October figures come from CEA's October 2026 report and cover seven months only; they are compared only with the same months a year earlier. NPCIL's “commercial capacity utilisation” is a different measure, quoted in the text only.</p>",
    evidence() {
      const rows = CEA.map((x) => [x.label, "CEA plant load factor", `${num(x.value, 2)}%`, baseNote(x) || "not stated", x.gwh ? `${num(x.gwh, 2)} GWh` : "", src(x.sourceIds)]);
      rows.push(["FY 2024-25", "NPCIL commercial capacity utilisation", `${NPCIL_UTIL.fy25}%`, "not stated", "", src(NPCIL_UTIL.sourceIds)], ["FY 2025-26", "NPCIL commercial capacity utilisation", `${NPCIL_UTIL.fy26}%`, "not stated", "", src(NPCIL_UTIL.sourceIds)]);
      return { columns: ["Period", "Measure", "Value", "Capacity base", "Generation", "Source"], rows, sourceIds: uniq([...CEA.flatMap((x) => x.sourceIds), ...NPCIL_UTIL.sourceIds, "src-wnn-rapp7-full-power"]) };
    },
  });

  /* 3 Which units pull the average down ---------------------------------------------------- */
  const lfEnd = (fleet.flatMap((r) => (r.loadFactor || []).map((x) => x.end)).sort().at(-1)) || null;
  const fyLabel = lfEnd ? formatDate(lfEnd, "fy") : "the latest year";
  const lfOf = (r) => (r.loadFactor || []).find((x) => x.end === lfEnd && Number.isFinite(Number(x.value)));
  const withLf = fleet.filter(lfOf).sort((a, b) => lfOf(b).value - lfOf(a).value);
  const noLf = fleet.filter((r) => !lfOf(r));
  const WHY = Object.fromEntries((F.lowReasons || []).map((w) => [w.id, w]));
  // Shut all year: a refurbishment outage on record that began before the year and ended after it (or not yet).
  const fyStart = lfEnd ? `${Number(lfEnd.slice(0, 4)) - 1}-04-01` : null;
  const shutAllYear = (r) => { const o = outageOf(r); return !!(o && fyStart && o.from <= fyStart && (!o.back || o.back.date >= lfEnd)); };
  const shutYear = noLf.filter(shutAllYear), noFigOther = noLf.filter((r) => !shutAllYear(r));
  const hi = withLf.filter((r) => lfOf(r).value >= 90), lo = withLf.filter((r) => lfOf(r).value < 50);
  const n = (k, word) => `${say(k)} ${word}${k === 1 ? "" : "s"}`;
  const unitTip = (r) => { const x = lfOf(r), w = WHY[r.id]; return x ? `${shortName(r)}, ${num(r.mweGross)} MWe · ${x.measure || fyLabel}: ${num(x.value, 2)}%${w ? `. ${w.text.charAt(0).toUpperCase()}${w.text.slice(1)}` : ""}` : `${shortName(r)}, ${num(r.mweGross)} MWe: no load factor for ${fyLabel}. ${w?.text || "No reason stated."}`; };
  S.register({
    id: "fl-by-unit", page: "fleet", n: 3, wide: true,
    question: "Which units pull the average down, and why?",
    headline() {
      return lo.length ? `In ${fyLabel}, ${n(lo.length, "unit")} ran at less than half ${lo.length === 1 ? "its" : "their"} rating` : `In ${fyLabel}, no unit with a figure ran at less than half its rating`;
    },
    dek() {
      return `${Say(hi.length)} ran at 90% or more, and the middle unit at ${pct(median(withLf.map((r) => lfOf(r).value)))}${shutYear.length ? `; ${say(shutYear.length)} ${shutYear.length === 1 ? "was" : "were"} shut for refurbishment all year` : ""}.`;
    },
    body() {
      const reasons = lo.filter((r) => WHY[r.id]?.short).map((r) => `${esc(shortName(r))} ${WHY[r.id].short}`);
      const over = withLf.filter((r) => lfOf(r).value > 100);
      return `<p>${reasons.length ? `Of the low units, ${list(reasons)}. ` : ""}We hold unit figures for ${fyLabel} only, from DAE's answer to Lok Sabha question 1735; the same answer gives four earlier years, not yet entered here.${over.length ? ` ${list(over.map((r) => esc(shortName(r))))} show${over.length === 1 ? "s" : ""} more than 100%, because the figure is measured against the unit's rating and ${over.length === 1 ? "it" : "they"} produced more than the rating implies.` : ""}</p>
        <p>These are unit load factors from DAE and NPCIL. They are not the CEA fleet figure in section 2, which also counts the shut units, so the two cannot be averaged into each other.</p>`;
    },
    render(el) {
      const max = Math.max(110, ...withLf.map((r) => lfOf(r).value));
      const pos = (v) => `${(v / max) * 100}%`;
      el.innerHTML = `<div class="fl-units" style="--hundred:${pos(100)}">
        <div class="fl-units-axis" aria-hidden="true"><span></span><div>${[0, 50, 100].map((t) => `<i style="left:${pos(t)}">${t}%</i>`).join("")}</div><span></span></div>
        <div class="fl-units-cols">${withLf.map((r) => { const x = lfOf(r), w = WHY[r.id]; return `<div class="fl-unit-row${x.value < 50 ? " is-low" : ""}"><p class="bo-pl-name">${tipBtn(shortName(r), unitTip(r))}<span>${num(r.mweGross)} MWe</span></p>
          <div class="fl-units-track"><span class="fl-bar is-done" style="width:${pos(Math.max(0, x.value))}" ${tip(unitTip(r))}></span></div>
          <p class="fl-plf-val"><b>${num(x.value, 0)}%</b>${w ? `<span>${esc(w.tag)}</span>` : ""}</p></div>`; }).join("")}
        ${noLf.map((r) => `<div class="fl-unit-row is-none"><p class="bo-pl-name">${tipBtn(shortName(r), unitTip(r))}<span>${num(r.mweGross)} MWe</span></p>
          <div class="fl-units-track"><span class="fl-none" ${tip(unitTip(r))}>no figure</span></div>
          <p class="fl-plf-val"><span>${esc(WHY[r.id]?.tag || "no figure published")}</span></p></div>`).join("")}</div>
        <p class="bo-note">Bars: each unit's load factor for ${esc(fyLabel)}. The line marks 100% of rating. Grey rows: units with no figure${shutYear.length && !noFigOther.length ? ", shut all year" : ""}. Tap or tab to a unit's name for its details.</p>
      </div>`;
    },
    howCounted: "<p>Each unit's plant load factor for the financial year, as printed in the annexure to DAE's answer to Lok Sabha unstarred question 1735 (29 Jul 2026): output divided by what the unit would produce at its rating all year. A unit with no figure was in “project mode” (refurbishment) for the year. The reasons shown come from NPCIL's statement of 31 Aug 2026, which names the long refuelling or maintenance stops, and from dated records of each unit's return; a unit with no reason shown had none stated. Unit load factors and CEA's fleet load factor use different bases and are not mixed.</p>",
    evidence() {
      const rows = [...withLf.map((r) => [shortName(r), num(r.mweGross), `${num(lfOf(r).value, 2)}%`, WHY[r.id]?.text || "", src(uniq([...(lfOf(r).sourceIds || []), ...(WHY[r.id]?.sourceIds || [])]))]),
        ...noLf.map((r) => [shortName(r), num(r.mweGross), "no figure", WHY[r.id]?.text || "", src(WHY[r.id]?.sourceIds || [])])];
      return { columns: ["Unit", "MWe gross", `Load factor, ${fyLabel}`, "Reason given", "Sources"], rows, sourceIds: uniq([...withLf.flatMap((r) => lfOf(r).sourceIds || []), ...Object.values(WHY).flatMap((w) => w.sourceIds || [])]) };
    },
  });

  /* 4 Refurbishment outages ----------------------------------------------------------------- */
  const outYears = (o) => yearOf(o.back?.date || cut) - yearOf(o.from);
  const stillOut = OUTAGES.filter((o) => !o.back && isOff(o.r)).sort((a, b) => a.from.localeCompare(b.from));
  const longest = stillOut[0];
  const outTip = (o) => `${shortName(o.r)}, ${num(o.r.mweGross)} MWe: shut ${formatDate(o.from)} for ${o.why}${o.back ? `; ${o.back.what} ${formatDate(o.back.date)}` : "; no restart date published"}${criticalAgain(o.r) ? "; grid return not confirmed" : ""}`;
  S.register({
    id: "fl-outages", page: "fleet", n: 4, wide: true,
    question: "Why are some units out for years?",
    headline() {
      if (!longest) return "No unit in the official count is in a long refurbishment";
      return `${shortName(longest.r)} has been in refurbishment for about ${yrs(yearOf(cut) - yearOf(longest.from))} and still counts in the ${num(fleetMwe)} MWe`;
    },
    dek() {
      const back = OUTAGES.filter((o) => o.back && !o.back.partial), part = OUTAGES.filter((o) => o.back?.partial);
      const parts = [];
      if (back.length) parts.push(`${list(back.map((o) => esc(shortName(o.r))))} took about ${list(uniq(back.map((o) => half(outYears(o)))))} years to return to the grid`);
      if (part.length) parts.push(`${list(part.map((o) => `${esc(shortName(o.r))} was reported critical again after ${yrs(outYears(o))}${criticalAgain(o.r) ? "; grid return not confirmed" : ""}`))}`);
      return parts.length ? `${parts.join("; ")}.` : "";
    },
    body() {
      return `<p>In December 2025 DAE told Parliament that four units, 760 MW, were in “project mode”, its term for long refurbishment. The official count keeps a unit while it is shut, so for years the count has included capacity that produced nothing.${longest ? ` No restart date has been published for ${esc(shortName(longest.r))}.` : ""}</p>`;
    },
    render(el) {
      if (!OUTAGES.length) { el.innerHTML = '<p class="bo-note">No refurbishment outages on record.</p>'; return; }
      const t0 = Math.floor(yearOf(OUTAGES.map((o) => o.from).sort()[0])) - 0.3, t1 = Math.ceil(yearOf(cut)) + 0.2;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const ticks = []; for (let y = Math.ceil(t0); y <= t1; y += 2) if (Math.abs(y - yearOf(cut)) > 1.2) ticks.push(y);
      el.innerHTML = `<div class="bo-pl fl-out-chart" style="--today:${pos(cut)}">
        <div class="bo-pl-axis" aria-hidden="true"><span></span><div>${ticks.map((y) => `<i style="left:${pos(`${y}-01-01`)}">${y}</i>`).join("")}<b style="left:${pos(cut)}">today</b></div><span></span></div>
        ${OUTAGES.map((o) => {
          const end = o.back ? o.back.date : cut;
          const slip = !o.back ? `${yrs(outYears(o))} and counting` : o.back.partial ? `reported critical again after ${yrs(outYears(o))}${criticalAgain(o.r) ? "; grid return not confirmed" : ""}` : `back on the grid after ${yrs(outYears(o))}`;
          return `<div class="bo-pl-row"><p class="bo-pl-name">${tipBtn(shortName(o.r), outTip(o))}<span>${num(o.r.mweGross)} MWe</span></p>
            <div class="bo-pl-track"><span class="fl-out-bar${o.back ? "" : " is-open"}" style="left:${pos(o.from)};width:calc(${pos(end)} - ${pos(o.from)})" ${tip(outTip(o))}></span>${o.back ? `<span class="bo-pm is-first" style="left:${pos(o.back.date)}">${mark("done", o.back.what)}</span>` : ""}</div>
            <p class="bo-pl-slip">${esc(slip)}</p></div>`;
        }).join("")}
        <p class="bo-note">Grey bar: time shut. Solid mark: the unit critical again or back on the grid. A bar running into today has no return on record. Tap or tab to a unit's name for its dates.</p>
      </div>`;
    },
    howCounted: "<p>Units in the official count shut for refurbishment since 2018. The shut date for MAPS-1 is AERB's (“shut down since January 30, 2018”); for TAPS-1 and TAPS-2 it is the date IAEA PRIS records for suspended operation; for Kaiga-1 it is NPCIL's, via World Nuclear News. A return counts at the first dated record of the unit back on the grid. For Kaiga-1 only criticality is confirmed; a grid connection on 29 Nov 2026 is reported by trade outlets only and is held back. Years are rounded to the half-year. Refuelling and maintenance stops are left out.</p>",
    evidence() {
      return { columns: ["Unit", "MWe gross", "Shut", "Why", "Return", "Years", "Sources"], rows: OUTAGES.map((o) => [shortName(o.r), num(o.r.mweGross), formatDate(o.from), o.why, o.back ? `${o.back.what} ${formatDate(o.back.date)}${criticalAgain(o.r) ? "; grid return not confirmed" : ""}` : "none on record", outYears(o).toFixed(1), src([...o.fromSrc, ...(o.back?.sourceIds || [])])]), sourceIds: uniq([...OUTAGES.flatMap((o) => [...o.fromSrc, ...(o.back?.sourceIds || [])]), "src-ls-sq251-2025"]) };
    },
  });

  /* 5 How old ------------------------------------------------------------------------------- */
  const cod = (r) => done(r, "Commercial operation");
  const dated = fleet.filter(cod).sort((a, b) => cod(a).date.localeCompare(cod(b).date));
  const midYear = dated.length ? Number(cod(dated[Math.ceil(dated.length / 2) - 1]).date.slice(0, 4)) : null;
  const old = dated.filter((r) => Number(cod(r).date.slice(0, 4)) <= midYear);
  const oldShare = Math.round((sum(old) / fleetMwe) * 100);
  const LICENCES = F.licences || [];
  const yearAhead = `${Number(cut.slice(0, 4)) + 1}${cut.slice(4)}`;
  const dueSoon = LICENCES.filter((l) => l.date >= cut.slice(0, 7) && l.date <= yearAhead).sort((a, b) => a.date.localeCompare(b.date));
  const famOf = (r) => (/BWR/.test(r.type) ? "160 MWe BWR" : /VVER/.test(r.type) ? "1,000 MWe VVER" : /700/.test(r.type) ? "700 MWe PHWR" : /540/.test(r.type) ? "540 MWe PHWR" : "200–220 MWe PHWR");
  const FAMS = ["160 MWe BWR", "200–220 MWe PHWR", "540 MWe PHWR", "1,000 MWe VVER", "700 MWe PHWR"];
  S.register({
    id: "fl-age", page: "fleet", n: 5, wide: true,
    question: "How old is the fleet?",
    headline() { return `Reactors that entered service in ${midYear} or earlier hold only ${oldShare}% of the capacity`; },
    dek() { return `They are ${say(old.length)} of the ${fleet.length} units, all of 160 to 220 MWe.`; },
    body() {
      const nUnits = dueSoon.reduce((a, l) => a + l.units.length, 0);
      const lic = dueSoon.length ? `AERB operating licences for ${say(nUnits)} reactors run out in the next 12 months: ${list(dueSoon.map((l) => `${esc(l.label)} in ${formatDate(l.date, "month")}`))}. When a licence runs out, AERB decides whether to renew it; we found no announced closure for these units.` : "No operating licence in our records runs out in the next 12 months.";
      return `<p>Most of the capacity sits in the 540 MWe, 700 MWe and 1,000 MWe units that entered service from 2005 on. Tarapur 1 and 2, in service since 1969, are among the oldest working reactors in the world; AERB's licence list runs to March 2031 for them.</p>
        <p>${lic} We have not found a published schedule of the next refurbishments.</p>`;
    },
    render(el) {
      const y0 = 1965, y1 = Math.ceil(yearOf(cut)) + 1, pos = (y) => `${((y - y0) / (y1 - y0)) * 100}%`;
      const ticks = []; for (let y = 1970; y <= y1; y += 10) ticks.push(y);
      const lic = (r) => LICENCES.find((l) => l.units.includes(r.id));
      el.innerHTML = `<div class="bo-bt fl-age">
        <div class="bo-bt-axis" aria-hidden="true"><span></span><div>${ticks.map((t) => `<i${(t - 1970) % 20 ? ' class="is-minor"' : ""} style="left:${pos(t)}">${t}</i>`).join("")}<b>year each reactor entered commercial operation</b></div><span>MWe</span></div>
        ${FAMS.map((f) => { const u = dated.filter((r) => famOf(r) === f); return u.length ? `<div class="bo-bt-row"><p class="bo-pl-name">${esc(f)}<span>${u.length} unit${u.length === 1 ? "" : "s"}</span></p>
          <div class="bo-bt-track"><span class="fl-age-line" style="left:${pos(midYear + 1)}"></span>${u.map((r) => `<span class="bo-bt-dot fl-age-dot${isOff(r) ? " is-off" : ""}" style="left:${pos(yearOf(cod(r).date))}" ${tip(`${shortName(r)}: commercial operation ${formatDate(cod(r).date)}, ${num(r.mweGross)} MWe${isOff(r) ? `; now ${statusText(r)}` : ""}${lic(r) ? `; AERB licence valid to ${formatDate(lic(r).date, "month")}` : ""}`)}>${mark(isOff(r) ? "neutral" : "done", shortName(r))}</span>`).join("")}</div>
          <p class="bo-pl-slip"><b>${num(sum(u))}</b></p></div>` : ""; }).join("")}
        <p class="bo-note">Each mark is a reactor at the year it entered commercial operation; grey marks are units shut today. The ${old.length} reactors left of the thin line entered service in ${midYear} or earlier; the ${dated.length - old.length} to its right, later. The evidence table on the chart page lists every unit.</p>
      </div>`;
    },
    howCounted: `<p>Age runs from the start of commercial operation, from NPCIL's unit list. The split year is the year the middle unit of the ${fleet.length} entered service; units from that year count as old. The capacity share is the gross MWe of those units over the ${num(fleetMwe)} MWe count. Licence dates are the validity AERB lists for each station's operating licence (list dated 30 Sep 2026), read to the end of the month; only those within 12 months of the research cut are named. A refurbished unit keeps its first commercial-operation date.</p>`,
    evidence() {
      const lic = (r) => LICENCES.find((l) => l.units.includes(r.id));
      return { columns: ["Unit", "Design", "MWe gross", "Commercial operation", "Years in service", "AERB licence valid to", "Sources"], rows: dated.map((r) => [shortName(r), famOf(r), num(r.mweGross), formatDate(cod(r).date), (yearOf(cut) - yearOf(cod(r).date)).toFixed(1), lic(r) ? formatDate(lic(r).date, "month") : "", src(uniq([...(cod(r).sourceIds || []), ...(lic(r)?.sourceIds || [])]))]), sourceIds: uniq([...dated.flatMap((r) => cod(r).sourceIds || []), ...LICENCES.flatMap((l) => l.sourceIds), "src-wnn-taps-grid"]) };
    },
  });

  /* 6 What to watch ------------------------------------------------------------------------- */
  const sourceIsOfficial = (ids) => (ids || []).some((id) => sourceMap.get(id)?.class === "primary-official");
  const plfCall = calls.get("plf-fy27");
  const WATCH = [
    ...LICENCES.map((l) => ({ row: l.label, date: l.date, precision: "month", kind: "neutral", label: "licence runs out", text: `${l.label}'s operating licence runs out`, sourceIds: l.sourceIds })),
    ...(plfCall ? [{ row: "Fleet load factor", date: "2027-03-31", precision: "month", kind: "neutral", label: "FY 2026-27 ends", text: "FY 2026-27 ends; CEA's March 2027 report gives the full-year load factor", sourceIds: plfCall.sourceIds, call: plfCall }] : []),
    ...newUnits.filter((x) => x.f).map(({ r, f }) => { const ids = latestRec(f).sourceIds || []; return { row: `${shortName(r)} joins the count`, date: f.currentExpectedDate, precision: f.currentExpectedPrecision, kind: "said", official: sourceIsOfficial(ids), label: "expected", text: `${shortName(r)} expected in commercial operation, adding ${num(r.mweGross)} MWe to the count`, sourceIds: ids, build: true }; }),
  ].filter((w) => w.date <= horizon).sort((a, b) => a.date.localeCompare(b.date));
  const ahead = WATCH.filter((w) => S.endOf(w.date, w.precision === "fy" ? "fy" : "month") >= cut);
  const awaiting = offline.filter(criticalAgain);
  S.register({
    id: "fl-watch", page: "fleet", n: 6, wide: true,
    question: "What should we watch next?",
    headline() {
      const a = ahead[0];
      return a ? `First up: ${a.text} in ${formatDate(a.date, a.precision === "fy" ? "fy" : "month")}` : `No dated tests for the fleet fall before the end of ${horizon.slice(0, 4)}`;
    },
    dek() { return plfCall ? callSays(plfCall, "the fleet's CEA load factor reaching 80% or more for FY 2026-27") : ""; },
    body() {
      return `<p>Grey marks are fixed dates: licence validity and the end of the financial year. Hollow marks are expected dates for new units; a dotted ring means only the press has reported it. A new unit joins the count, and CEA's base, when it enters commercial operation, so a unit counted before it reaches full power pulls the fleet figure down, as RAPP-7 did in FY 2025-26.</p>
        <p class="bo-closer">${awaiting.length ? `${list(awaiting.map((r) => esc(shortName(r))))} ha${awaiting.length === 1 ? "s" : "ve"} been reported critical again; a confirmed return to the grid would put ${awaiting.length === 1 ? "it" : "them"} back in service. ` : ""}Every call, its test and how it will be scored is on the <a href="outlook.html">Outlook page</a>; the new units are on the <a href="buildout.html">Build-out page</a>.</p>`;
    },
    render(el) {
      const t0 = yearOf(cut) - 0.04, t1 = yearOf(horizon) + 0.02;
      const pos = (d) => `${Math.max(0, ((yearOf(d) - t0) / (t1 - t0)) * 100)}%`;
      const months = []; for (let y = Number(cut.slice(0, 4)); y <= Number(horizon.slice(0, 4)); y++) for (let m = 1; m <= 12; m += 3) { const d = `${y}-${String(m).padStart(2, "0")}-01`; if (d > cut && d <= horizon) months.push(d); }
      const rows = uniq(WATCH.map((w) => w.row));
      const anyCall = WATCH.find((w) => w.call)?.call;
      const callHead = anyCall ? (anyCall.curatorApproved === true ? "Dr. Sen's call" : "Call") : "";
      el.innerHTML = `<div class="bo-next fl-watch">
        <div class="bo-next-axis" aria-hidden="true"><span></span><div>${months.map((d) => `<i style="left:${pos(d)}">${d.slice(5, 7) === "01" ? d.slice(0, 4) : formatDate(d, "month").slice(0, 3)}</i>`).join("")}</div><p>${callHead}</p></div>
        ${rows.map((row) => {
          const items = WATCH.filter((w) => w.row === row);
          const marks = items.map((w) => `<span class="bo-nm${w.kind === "said" && !w.official ? " is-reported" : ""}${parseFloat(pos(w.date)) > 78 ? " fl-right" : ""}" style="left:${pos(w.date)}" ${tip(`${w.text}: ${formatDate(w.date, w.precision === "fy" ? "fy" : "month")}${w.kind === "said" ? ` (${w.official ? "official document" : "press report"})` : ""}`)}>${mark(w.kind, w.kind === "said" ? (w.official ? "Official expected date" : "Reported expected date") : "Fixed date")}<em>${esc(w.label)}</em></span>`).join("");
          const c = items.find((w) => w.call)?.call;
          const her = c ? `<a class="bo-her" href="outlook.html#${esc(c.id)}" title="${esc(c.statement)}"><span class="bo-prob" style="--p:${prob(c.id)}%"><i></i><b>${prob(c.id)}%</b></span><span>80% or more for the year</span></a>` : items.some((w) => w.build) ? `<a class="fl-watch-link" href="buildout.html">On Build-out</a>` : "<span></span>";
          return `<div class="bo-next-row"><p class="bo-pl-name">${esc(row)}</p><div class="bo-next-track">${marks}</div>${her}</div>`;
        }).join("")}
        ${anyCall && anyCall.curatorApproved !== true ? "" : ""}
      </div>`;
    },
    howCounted: "<p>Dated events that would change this page's answer, from today to the end of next year. Licence dates are AERB's validity for each station's operating licence, read to the end of the month; a licence date is a deadline for a renewal decision, so it is drawn grey. The load-factor call is settled by CEA's report for March 2027 (Sub-report 1), nuclear row, cumulative load factor for April to March. New units are those under construction with a public date for commercial operation by the end of next year, shown at that date; dates the tracker worked out itself are left out.</p>",
    evidence() {
      return { columns: ["What", "Date", "Kind", "Source"], rows: WATCH.map((w) => [w.text, formatDate(w.date, w.precision === "fy" ? "fy" : "month"), w.kind === "said" ? (w.official ? "Expected (official document)" : "Expected (press report)") : "Fixed date", src(w.sourceIds)]), sourceIds: uniq(WATCH.flatMap((w) => w.sourceIds || [])) };
    },
  });

  // Figures the page answer may quote as {name}.
  const outYearsLongest = longest ? yearOf(cut) - yearOf(longest.from) : 0;
  S.facts = Object.assign(S.facts || {}, {
    fleetMwe: num(fleetMwe),
    fleetUnits: String(fleet.length),
    fleetInServiceN: String(inService.length),
    fleetInServiceMwe: num(sum(inService)),
    fleetOfflineText: !offline.length ? "All are in service." : `${Say(offline.length)} of them, ${num(sum(offline))} MWe, ${offline.length === 1 ? "is" : "are"} shut for repair.`,
    fleetPlfFy25: pct(cea.fy25.value),
    fleetPlfFy26: pct(cea.fy26.value),
    fleetPlfYtd: pct(cea.ytd26.value),
    fleetPlfYtdPrev: pct(cea.ytd25.value),
    fleetAvgMwFy26: num(avgMw(cea.fy26)),
    fleetLongestOut: longest ? `${half(outYearsLongest)} years` : "None",
    fleetLongestOutText: longest ? `that ${shortName(longest.r)} has been in refurbishment, since ${formatDate(longest.from, "month")}, while still counted in the official total. No restart date is published.` : "No unit in the count is in a long refurbishment.",
    fleetCallDate: plfCall ? "Mar 2027" : "No call",
    fleetCallText: plfCall ? `when FY 2026-27 ends. ${plfCall.curatorApproved === true ? `Dr. Sen gives ${prob(plfCall.id)}% to` : `The tracker puts ${prob(plfCall.id)}% on`} the fleet running at 80% or more for the year.` : "No call on the fleet's output yet.",
    fleetOldShare: `${oldShare}%`,
  });

  // The one picture: capacity on paper against average output delivered. Links to section 2.
  S.heroes = Object.assign(S.heroes || {}, {
    fleet() {
      const rows = [
        { label: "On paper", mw: fleetMwe, cls: "is-paper", text: `${num(fleetMwe)} MWe`, tipText: `The official count: ${fleet.length} reactors, ${num(fleetMwe)} MWe gross` },
        ...[cea.fy26, cea.ytd26].filter((x) => x && avgMw(x)).map((x) => ({ label: x.label, mw: avgMw(x), cls: "is-done", text: `${num(avgMw(x))} MW`, tipText: `Average output, ${x.label}: ${avgHow(x)}` })),
      ];
      const w = (x) => `${(x / fleetMwe) * 100}%`;
      return `<figure class="nw-hero" aria-labelledby="hero-h"><h2 id="hero-h">${num(fleetMwe)} MWe on paper. ${num(avgMw(cea.fy26))} MW delivered on average in ${cea.fy26.label}.</h2>
        <p class="nw-hero-sub">Average output is electricity generated divided by the hours in the period; for April–October 2026, CEA's load factor times the ${num(cea.ytd26.base)} MW in the count. <a href="#fl-how-hard">How hard the fleet runs, in section 2</a></p>
        <div class="hero-bars">${rows.map((r) => `<div class="hero-row"><p>${esc(r.label)}</p><div><span class="hero-bar ${r.cls}" style="width:${w(r.mw)}" ${tip(r.tipText)}></span><b>${esc(r.text)}</b></div></div>`).join("")}</div></figure>`;
    },
  });

  S.pageMeta = Object.assign(S.pageMeta || {}, {
    fleet: { title: "Fleet", href: "fleet.html", question: "How much nuclear power does India actually get, and is that improving?" },
  });

})();
