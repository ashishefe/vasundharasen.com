/* Outlook page: "Where is it going, how sure are we, and why?"
   The page every other page's "what to watch" section points to. Each call has a card with id="<call id>",
   so links like outlook.html#pfbr-grid land on its statement, probability, deadline and test.
   Grammar: an open call is a hollow grey ring (a forecast, not a promise, so never amber). A call that came
   true is solid green (a checkable event); one that did not is solid grey. Official expected dates on
   section 2 are the only amber marks: they are promises.
   Until curatorApproved is true, every probability speaks in the tracker's voice. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, esc, num, formatDate, sourceLinks, uniq, sourceMap, pillarOrder } = G;
  const { cut, yearOf, say, Say, mark } = S;

  const calls = (data.calls || []).filter((c) => c && c.id && c.resolveBy);
  const prob = (c) => Number(c.history?.at(-1)?.probability);
  const isOpen = (c) => !c.outcome;
  const approved = (c) => c.curatorApproved === true;
  const allApproved = calls.length > 0 && calls.every(approved);
  const yearOfCall = (c) => Number(String(c.resolveBy).slice(0, 4));
  const src = (ids) => ({ html: sourceLinks(ids || []) });
  const tip = (text) => `data-tip="${esc(text)}"`;
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const pct = (x) => `${x}%`;
  const byDeadline = (a, b) => String(a.resolveBy).localeCompare(String(b.resolveBy)) || prob(b) - prob(a);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const monthsBetween = (a, b) => Math.round((yearOf(b) - yearOf(a)) * 12);
  const editionMonth = (id) => formatDate(id, "month");

  // Who is speaking. Until Dr. Sen approves every call, the page says they are drafts.
  const lead = allApproved ? "Dr. Sen's calls" : "The tracker's calls";
  const callSays = (c, what) => (approved(c) ? `Dr. Sen puts ${prob(c)}% on ${what}.` : `The tracker puts ${prob(c)}% on ${what}.`);
  const draftTag = (c) => (approved(c) ? "" : "");

  // Short labels for charts, and noun phrases for sentences. Proposed as data fields in drafts/outlook-notes.md;
  // a call without one falls back to its statement.
  const SHORT = {
    "rapp8-cod": "RAPP-8 in commercial operation",
    "pfbr-grid": "PFBR on the grid",
    "kk3-grid": "Kudankulam 3 on the grid",
    "capacity-10gw": "10,000 MWe in commercial operation",
    "shanti-rules": "Final SHANTI Rules notified",
    "shanti-commencement": "SHANTI Act commencement notified",
    "fdi-press-note": "Press note allows FDI in nuclear power",
    "private-consent": "AERB consent for a private company",
    "private-first-pour": "Private first concrete",
    "bsmr-sanction": "Cabinet sanctions BSMR at Tarapur",
    "bsr-agreement": "Bharat Small Reactor deal with industry",
    "mahi-epc": "Mahi Banswara nuclear-island contract",
    "plf-fy27": "Fleet load factor 80% or more, FY 2026-27",
    "non-russian-first-pour": "First concrete for a non-Russian foreign design",
    "sc-merits": "Supreme Court rules on the SHANTI Act",
  };
  const NOUN = {
    "rapp8-cod": "RAPP-8 entering commercial operation",
    "pfbr-grid": "PFBR reaching the grid",
    "kk3-grid": "Kudankulam 3 reaching the grid",
    "capacity-10gw": "10,000 MWe in commercial operation",
    "shanti-rules": "the final SHANTI Rules",
    "shanti-commencement": "the SHANTI Act's commencement",
    "fdi-press-note": "a press note allowing FDI",
    "private-consent": "an AERB consent for a private company",
    "private-first-pour": "private first concrete",
    "bsmr-sanction": "Cabinet sanction for the BSMR",
    "bsr-agreement": "a Bharat Small Reactor deal",
    "mahi-epc": "the Mahi Banswara contract",
    "plf-fy27": "an 80% fleet load factor",
    "non-russian-first-pour": "first concrete for a non-Russian foreign design",
    "sc-merits": "a Supreme Court ruling on the SHANTI Act",
  };
  const short = (c) => SHORT[c.id] || String(c.statement || c.id).replace(/\.$/, "");
  const noun = (c) => NOUN[c.id] || short(c).charAt(0).toLowerCase() + short(c).slice(1);
  const reasoning = (c) => String(c.history?.at(-1)?.note || "").replace(/^Draft starting probability, for Dr\. Sen to revise\.\s*/i, "");
  const firstSentence = (t) => (/^(.+?\.)(\s|$)/.exec(t)?.[1] || t);
  const why = (c) => firstSentence(reasoning(c));
  const groupName = (g) => String(g || "").replace(/^Depends? on /i, "");

  // The mark for a call: hollow grey ring while open; solid once settled.
  function ring(c) {
    if (c.outcome === "right") return mark("done", "Came true");
    if (c.outcome === "wrong") return '<span class="sd ol-miss" role="img" aria-label="Did not happen by the deadline"></span>';
    if (c.outcome === "void") return '<span class="sd ol-void" role="img" aria-label="Void"></span>';
    return '<span class="sd ol-open" role="img" aria-label="Open call"></span>';
  }
  const ringKey = () => `<p class="ol-key"><span>${ring({})}Open call, at its probability</span><span>${mark("done", "Solid green mark")}Came true</span><span><span class="sd ol-miss" aria-hidden="true"></span>Did not happen by the deadline</span></p>`;
  const tipFor = (c) => `${short(c)} by ${formatDate(c.resolveBy)}: ${prob(c)}%${approved(c) ? "" : ""}. ${why(c)}`;

  const open = calls.filter(isOpen);
  const years = uniq(calls.map(yearOfCall)).sort();
  const openYears = uniq(open.map(yearOfCall)).sort();
  const firstYear = openYears[0];
  const dueFirst = open.filter((c) => yearOfCall(c) === firstYear);
  const likely = open.filter((c) => prob(c) > 50);
  const later = open.filter((c) => yearOfCall(c) > firstYear);
  const laterYears = uniq(later.map(yearOfCall)).sort();
  const yearWords = (ys) => list(ys.map(String)).replace(" and ", ys.length === 2 ? " or " : " and ");
  const allIds = (cs) => uniq(cs.flatMap((c) => c.sourceIds || []));
  const evidenceRows = (cs) => cs.map((c) => [short(c), formatDate(c.resolveBy), c.pillar || "", c.group ? groupName(c.group) : "none", `${prob(c)}%${approved(c) ? "" : ""}`, c.outcome || "open", c.test || "", src(c.sourceIds)]);
  const EV_COLS = ["Call", "Deadline", "Pillar", "Hangs on", "Probability", "Outcome", "What settles it", "Sources"];

  /* 1 By year ------------------------------------------------------------------------------- */
  S.register({
    id: "ol-by-year", page: "outlook", n: 1, wide: true,
    question: `What is likely by the end of ${list(years.map(String))}?`,
    headline() {
      if (!calls.length) return "No calls are on the slate yet";
      if (!open.length) return "Every call has been settled";
      const inFirst = likely.filter((c) => yearOfCall(c) === firstYear).length;
      const where = !likely.length ? "" : inFirst === likely.length ? `, ${likely.length === 1 ? "" : "all "}due in ${firstYear}` : `, ${say(inFirst)} of them due in ${firstYear}`;
      return open.length === 1 ? `${lead} rate the one open call ${likely.length ? "more likely than not" : "less likely than not"}` : `${lead} rate ${say(likely.length)} of the ${say(open.length)} open calls more likely than not${where}`;
    },
    dek() {
      if (!later.length) return open.length ? `Every open call falls due in ${firstYear}.` : "";
      const top = [...later].sort((a, b) => prob(b) - prob(a))[0], low = Math.min(...later.map(prob));
      const lows = later.filter((c) => prob(c) === low);
      return `Of the ${say(later.length)} due in ${yearWords(laterYears)}, the best odds are ${prob(top)}%, for ${noun(top)}; ${list(lows.map(noun))} get${lows.length === 1 ? "s" : ""} ${low}%.`;
    },
    body() {
      const fleet = likely.filter((c) => c.pillar === "Fleet & Construction").map(noun), law = likely.filter((c) => c.pillar === "Law & Regulation").map(noun);
      return `<p>Each row is one call: a dated event and the chance it happens by the deadline. Rows right of the middle line are rated more likely than not.${fleet.length || law.length ? ` In ${firstYear} those are ${list([...fleet, ...law, ...likely.filter((c) => !["Fleet & Construction", "Law & Regulation"].includes(c.pillar)).map(noun)])}.` : ""}</p>
        <p>Click a row for the call's exact test. ${allApproved ? "" : ""}</p>`;
    },
    render(el) {
      const ticks = [0, 25, 50, 75, 100];
      el.innerHTML = `<div class="ol-yr">
        <div class="ol-yr-axis" aria-hidden="true"><span></span><span></span><div>${ticks.map((t) => `<i style="left:${t}%">${t}%</i>`).join("")}</div><span></span></div>
        ${years.map((y) => {
          const ys = calls.filter((c) => yearOfCall(c) === y);
          const lk = ys.filter((c) => isOpen(c) && prob(c) > 50).length;
          const pillars = [...pillarOrder, ...uniq(ys.map((c) => c.pillar)).filter((p) => !pillarOrder.includes(p))].filter((p) => ys.some((c) => c.pillar === p));
          return `<div class="ol-yr-band"><p class="ol-yr-head"><b>By end-${y}</b> ${ys.length} call${ys.length === 1 ? "" : "s"} · ${lk ? `${say(lk)} more likely than not` : "none more likely than not"}</p>
            ${pillars.map((p) => ys.filter((c) => c.pillar === p).sort(byDeadline).map((c, i) => `<a class="ol-yr-row" href="#${esc(c.id)}" ${tip(tipFor(c))}>
              <span class="ol-yr-pillar">${i === 0 ? esc(p) : ""}</span>
              <span class="ol-yr-name">${esc(short(c))}<small>by ${esc(formatDate(c.resolveBy))}</small></span>
              <span class="ol-yr-track"><span class="ol-lean" style="left:${Math.min(prob(c), 50)}%;width:${Math.abs(prob(c) - 50)}%"></span><span class="ol-dot" style="left:${prob(c)}%">${ring(c)}</span></span>
              <b class="ol-yr-p">${prob(c)}%</b></a>`).join("")).join("")}</div>`;
        }).join("")}
        ${ringKey()}${allApproved ? "" : ""}
      </div>`;
    },
    howCounted: "<p>Every call on the slate, placed by the year of its deadline and grouped by the tracker's five pillars. The mark sits at the call's latest probability: the chance, in ten-point steps from 10% to 90%, that the event happens on or before the deadline. “More likely than not” means above 50%; a 50% call counts as neither. A call settles only on the public document named in its test.</p>",
    evidence() { return { columns: EV_COLS, rows: evidenceRows([...calls].sort(byDeadline)), sourceIds: allIds(calls) }; },
  });

  /* 2 Against public dates -------------------------------------------------------------------- */
  // A call is about one unit when its statement names exactly one unit whose tested stage is not yet done.
  // The stage comes from the statement's wording. Proposed as call fields (unitId, stage) in the notes.
  const reactorList = (data.reactors || []).filter((r) => (r.operatingStatus || "") !== "excluded");
  const latestRec = (f) => (f.expectedHistory || []).at(-1) || {};
  const isInference = (f) => /tracker's (inference|calculation)/i.test(`${latestRec(f).note || f.currentExpectedNote || ""} ${latestRec(f).wording || ""}`);
  const isOfficial = (f) => (latestRec(f).sourceIds || []).some((id) => sourceMap.get(id)?.class === "primary-official");
  const firstOf = (v) => (Array.isArray(v) ? v[0] : v) || null;
  const SHOWN = ["Grid synchronisation", "Commercial operation"];
  const stageLabel = (s) => ({ "Grid synchronisation": "on the grid", "Commercial operation": "commercial" }[s] || s.toLowerCase());
  const stageWords = (s) => ({ "Grid synchronisation": "grid connection", "Commercial operation": "commercial operation" }[s] || s.toLowerCase());
  const unitName = (r) => /\(([^)]+)\)/.exec(r.name || "")?.[1] || r.name || r.id;
  const reEsc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stageOfCall = (c) => (/synchronised to the grid|grid synchronisation/i.test(c.statement) ? "Grid synchronisation" : /enters commercial operation/i.test(c.statement) ? "Commercial operation" : null);
  const namesUnit = (c, r) => {
    const code = unitName(r), plain = String(r.name || "").replace(/\s*\(.*\)\s*$/, ""), m = /^(.*\D)\s+(\d+)$/.exec(plain);
    if (code !== r.name && new RegExp(`\\b${reEsc(code)}\\b`).test(c.statement)) return true;
    if (m) return new RegExp(`\\b${reEsc(m[1])}\\s+(unit\\s+)?${m[2]}\\b`, "i").test(c.statement);
    return plain.length > 12 && c.statement.includes(plain);
  };
  const unitRows = calls.map((c) => {
    const stage = stageOfCall(c); if (!stage) return null;
    const hits = reactorList.filter((r) => namesUnit(c, r) && !firstOf((r.milestones || {})[stage]));
    if (hits.length !== 1) return null;
    const r = hits[0];
    const exp = (r.futureExpected || []).filter((f) => SHOWN.includes(f.stage) && !isInference(f) && !firstOf((r.milestones || {})[f.stage]));
    const own = exp.find((f) => f.stage === stage) || null;
    const ownEnd = own ? S.endOf(own.currentExpectedDate, own.currentExpectedPrecision) : null;
    return { c, r, stage, exp, own, ownEnd };
  }).filter(Boolean).sort((a, b) => byDeadline(a.c, b.c));
  const openUnits = unitRows.filter((u) => isOpen(u.c));
  const measured = openUnits.filter((u) => u.ownEnd);
  const slack = measured.map((u) => monthsBetween(u.ownEnd, u.c.resolveBy));
  const rangeOf = (xs, unit = "") => (Math.min(...xs) === Math.max(...xs) ? `${xs[0]}${unit}` : `${Math.min(...xs)}${unit} to ${Math.max(...xs)}${unit}`);
  S.register({
    id: "ol-official", page: "outlook", n: 2,
    question: "How do the calls compare with the units' expected dates?",
    headline() {
      if (!measured.length) return "No open unit call has a public expected date to compare";
      return `Even with ${rangeOf(slack)} month${Math.max(...slack) === 1 ? "" : "s"} beyond the expected date, ${lead.toLowerCase().replace("dr. sen", "Dr. Sen")} give ${list(measured.map((u) => `${unitName(u.r)} ${prob(u.c)}%`))}`;
    },
    dek() {
      const parts = measured.map((u) => `${unitName(u.r)}'s ${stageWords(u.stage)} is expected ${formatDate(u.own.currentExpectedDate, u.own.currentExpectedPrecision === "fy" ? "month" : u.own.currentExpectedPrecision || "month")} (${isOfficial(u.own) ? "official" : "press report"})`);
      const noDate = openUnits.filter((u) => !u.ownEnd).map((u) => { const cod = u.exp.find((f) => f.stage === "Commercial operation"); return `${unitName(u.r)} has no public date for ${stageWords(u.stage)}${cod ? `; its commercial operation is expected ${formatDate(cod.currentExpectedDate, "month")}` : ""}`; });
      const line = noDate.length ? noDate : parts;
      return line.length ? `${line.join(". ")}.` : "";
    },
    body() {
      return `<p>The reasons recorded with each call: ${openUnits.map((u) => `<b>${esc(unitName(u.r))}:</b> ${esc(why(u.c))}`).join(" ")}</p>
        <p>The <a href="buildout.html#bo-how-late">Build-out page</a> shows how far each unit under construction has slipped against its first promise.</p>`;
    },
    render(el) {
      if (!unitRows.length) { el.innerHTML = '<p class="bo-note">No call is tied to a single unit.</p>'; return; }
      const ds = unitRows.flatMap((u) => [u.c.resolveBy, ...u.exp.map((f) => S.endOf(f.currentExpectedDate, f.currentExpectedPrecision))]);
      const t0 = Math.min(yearOf(cut), ...ds.map(yearOf)) - 0.08, t1 = Math.max(...ds.map(yearOf)) + 0.22;
      const frac = (d) => (yearOf(d) - t0) / (t1 - t0), pos = (d) => `${frac(d) * 100}%`;
      const edge = (d) => (frac(d) < 0.15 ? " is-start" : frac(d) > 0.85 ? " is-end" : "");
      const ticks = []; for (let y = Math.floor(t0); y <= Math.ceil(t1); y++) for (const m of ["01", "07"]) { const d = `${y}-${m}-01`; if (yearOf(d) > t0 + 0.05 && yearOf(d) < t1 - 0.05 && Math.abs(yearOf(d) - yearOf(cut)) > 0.25) ticks.push(d); }
      el.innerHTML = `<div class="ol-off" style="--today:${pos(cut)}">
        <div class="ol-off-axis" aria-hidden="true"><span></span><div>${ticks.map((d) => `<i style="left:${pos(d)}">${formatDate(d, "month")}</i>`).join("")}<b style="left:${pos(cut)}${frac(cut) < 0.12 ? ";transform:translateX(-.2rem)" : ""}">today</b></div><span>Call</span></div>
        ${unitRows.map((u) => {
          const groups = new Map(); u.exp.forEach((f) => { const k = S.endOf(f.currentExpectedDate, f.currentExpectedPrecision); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); });
          let lastX = -1, low = false;
          const said = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, fs]) => { const off = fs.some(isOfficial); const x = frac(d); low = lastX >= 0 && x - lastX < 0.3 ? !low : false; lastX = x; return `<button type="button" class="ol-off-said ol-tipbtn${off ? "" : " is-reported"}${low ? " is-low" : ""}${edge(d)}" style="left:${pos(d)}" ${tip(`${unitName(u.r)}: ${fs.map((f) => f.stage.toLowerCase()).join(" and ")} expected ${formatDate(fs[0].currentExpectedDate, fs[0].currentExpectedPrecision)} (${off ? "official document" : "press report"})`)}>${mark("said", `${off ? "Official" : "Reported"} expected date`)}<em>${esc(fs.map((f) => stageLabel(f.stage)).join(" + "))}</em></button>`; }).join("");
          const call = `<button type="button" class="ol-off-call ol-tipbtn${edge(u.c.resolveBy)}" style="left:${pos(u.c.resolveBy)}" ${tip(tipFor(u.c))}>${ring(u.c)}<em>deadline</em></button>`;
          const span = u.ownEnd ? `<span class="ol-off-gap" style="left:${pos(u.ownEnd)};width:calc(${pos(u.c.resolveBy)} - ${pos(u.ownEnd)})"></span>` : "";
          return `<div class="ol-off-row"><p class="bo-pl-name">${esc(unitName(u.r))}<span>call: ${esc(u.stage === "Commercial operation" ? "in commercial operation" : "on the grid")}</span></p>
            <div class="ol-off-track">${span}${said}${call}</div>
            <a class="ol-off-p" href="#${esc(u.c.id)}"><span class="bo-prob" style="--p:${prob(u.c)}%"><i></i><b>${prob(u.c)}%</b></span><span>by ${esc(formatDate(u.c.resolveBy, "month"))}</span></a></div>`;
        }).join("")}
        <p class="bo-note">Amber: the expected date (a dotted ring means only the press has reported it). Grey ring: the call's deadline. The grey bar runs from the expected date of the stage the call tests to the deadline. Tap or tab to a mark for its details.</p>
      </div>`;
    },
    howCounted: "<p>Calls about one unit's next step: the tracker finds them by the unit each call names and the stage its statement tests (grid connection or commercial operation), skipping stages already done. Each is set beside the unit's latest public expected dates for those stages, as held on the Build-out page. A date counts as official when its latest record cites a government, NPCIL or regulator document; otherwise it is a press report. Dates the tracker worked out itself are left out. The extra time runs from the end of the expected period for the stage the call tests (a “March 2027” date is kept until 31 March 2027) to the call's deadline, in whole months; a call whose stage has no public date is shown but not measured. Settled calls are drawn but left out of the counts.</p>",
    evidence() {
      const rows = unitRows.flatMap((u) => u.exp.map((f) => [unitName(u.r), f.stage, formatDate(f.currentExpectedDate, f.currentExpectedPrecision), isOfficial(f) ? "Official document" : "Press report", `${short(u.c)} by ${formatDate(u.c.resolveBy)}: ${prob(u.c)}%${approved(u.c) ? "" : ""}`, src(latestRec(f).sourceIds)]));
      return { columns: ["Unit", "Stage", "Expected", "Kind", "Call", "Source"], rows, sourceIds: uniq([...unitRows.flatMap((u) => u.exp.flatMap((f) => latestRec(f).sourceIds || [])), ...allIds(unitRows.map((u) => u.c))]) };
    },
  });

  /* 3 How sure --------------------------------------------------------------------------------- */
  const dist = (c) => Math.abs(prob(c) - 50);
  S.register({
    id: "ol-sure", page: "outlook", n: 3,
    question: "Where are the calls most and least sure, and why?",
    headline() {
      const mid = open.filter((c) => prob(c) >= 40 && prob(c) <= 60).length;
      const kind = allApproved ? "call" : "call";
      if (!open.length) return "No open calls to weigh";
      return open.length === 1 ? `The one open ${kind} is at ${prob(open[0])}%` : mid === 0 ? `None of the ${say(open.length)} open ${kind}s sits at 40% to 60%` : `${Say(mid)} of the ${say(open.length)} ${kind}s sit${mid === 1 ? "s" : ""} at 40% to 60%, close to even odds`;
    },
    dek() {
      if (!open.length) return "";
      const far = Math.max(...open.map(dist)), firm = open.filter((c) => dist(c) === far);
      const top = [...open].sort((a, b) => prob(b) - prob(a))[0];
      const firmText = `Firmest: ${firm.length > 1 ? `${prob(firm[0])}% each for` : `${prob(firm[0])}% for`} ${list(firm.map(noun))}`;
      return `${firmText}.${firm.includes(top) ? "" : ` Highest: ${prob(top)}%, for ${noun(top)}.`}`;
    },
    body() {
      if (!open.length) return "";
      const far = Math.max(...open.map(dist)), firm = open.filter((c) => dist(c) === far);
      const top = [...open].sort((a, b) => prob(b) - prob(a))[0];
      const reasons = uniq([...firm, top]).map((c) => `<b>${esc(cap(noun(c)))}:</b> ${esc(why(c))}`);
      return `<p>${reasons.join(" ")}</p><p>The tracker's rules allow only ten-point steps and never 0% or 100%. A 50% call always costs 0.25 on the score; a 90% call costs 0.01 if it comes true and 0.81 if it does not.</p>`;
    },
    render(el) {
      const steps = [90, 80, 70, 60, 50, 40, 30, 20, 10];
      el.innerHTML = `<div class="ol-sure">${steps.map((s) => {
        const at = open.filter((c) => prob(c) === s).sort(byDeadline);
        return `<div class="ol-sure-row${s === 50 ? " is-even" : s > 50 ? " is-likely" : ""}"><p class="ol-sure-p">${s}%${s === 50 ? "<span>even</span>" : ""}</p><div class="ol-sure-chips">${at.length ? at.map((c) => `<a class="ol-chip" href="#${esc(c.id)}" ${tip(tipFor(c))}>${esc(short(c))}<small>${esc(formatDate(c.resolveBy, "month"))}</small></a>`).join("") : '<span class="ol-none" aria-label="No calls"></span>'}</div></div>`;
      }).join("")}
      <p class="bo-note">Rows above “even” are rated more likely than not. Hover, tap or tab to a call for the reason behind its number.</p></div>`;
    },
    howCounted: "<p>Every open call, placed at its latest probability. “Sure” means far from 50% in either direction: a 10% call is as firm a judgement as a 90% call, a bet that the event will not happen. The reason shown for each call is the first sentence of the note recorded with its probability; the full note is on the call's card in section 6.</p>",
    evidence() {
      const cs = [...open].sort((a, b) => prob(b) - prob(a));
      return { columns: ["Call", "Probability", "Deadline", "Reason recorded with the probability", "Sources"], rows: cs.map((c) => [short(c), `${prob(c)}%${approved(c) ? "" : ""}`, formatDate(c.resolveBy), reasoning(c), src(c.sourceIds)]), sourceIds: allIds(cs) };
    },
  });

  /* 4 Linked calls ----------------------------------------------------------------------------- */
  const groups = [...calls.reduce((m, c) => { if (c.group) { if (!m.has(c.group)) m.set(c.group, []); m.get(c.group).push(c); } return m; }, new Map()).entries()]
    .map(([g, cs]) => ({ g, name: groupName(g), cs: cs.sort(byDeadline) })).sort((a, b) => b.cs.length - a.cs.length);
  const alone = calls.filter((c) => !c.group).sort(byDeadline);
  const bets = groups.length + alone.length;
  const groupsText = list(groups.map((x) => `${say(x.cs.length)} hang on ${x.name}`));
  const chip = (c) => `<a class="ol-chip ol-chip-p" href="#${esc(c.id)}" ${tip(tipFor(c))}>${ring(c)}<b>${prob(c)}%</b>${esc(short(c))}<small>${esc(formatDate(c.resolveBy, "month"))}</small></a>`;
  S.register({
    id: "ol-linked", page: "outlook", n: 4,
    question: "Which calls stand or fall together?",
    headline() { return calls.length < 2 ? `${Say(calls.length)} call${calls.length === 1 ? "" : "s"} on the slate` : groups.length ? `Grouped by shared event, the ${say(calls.length)} calls come down to ${say(bets)} separate question${bets === 1 ? "" : "s"}` : `Each of the ${say(calls.length)} calls is a separate question`; },
    dek() { return groups.length ? `${cap(groupsText)}.` : ""; },
    body() {
      const byId = (id) => calls.find((c) => c.id === id);
      const capC = byId("capacity-10gw"), consent = byId("private-consent");
      const parts = [];
      if (capC && capC.group) parts.push(`<p>The 10,000 MWe call needs the same reactors as the unit calls beside it. ${esc(why(capC))}</p>`);
      if (consent && consent.group) parts.push(`<p>The private calls need the final Rules first. ${esc(why(consent))}</p>`);
      return parts.join("") || "<p>Calls that depend on the same event share a group in the data.</p>";
    },
    render(el) {
      el.innerHTML = `<div class="ol-link">${groups.map((x) => `<div class="ol-link-grp"><p class="ol-link-name"><b>${esc(cap(x.name))}</b><span>${x.cs.length} calls</span></p><div class="ol-link-chips">${x.cs.map(chip).join("")}</div></div>`).join("")}
        ${alone.length ? `<div class="ol-link-grp is-alone"><p class="ol-link-name"><b>No shared event</b><span>${alone.length} call${alone.length === 1 ? "" : "s"}</span></p><div class="ol-link-chips">${alone.map(chip).join("")}</div></div>` : ""}
        ${ringKey()}</div>`;
    },
    howCounted: "<p>Calls that turn on the same event carry the same group in the data, set when the slate was drafted: the unit calls and the 10,000 MWe call share the new reactors; the Rules, commencement, private consent and private concrete calls share the final SHANTI Rules. Each group counts as one question, and each call outside a group as one more. Grouping is a judgement.</p>",
    evidence() {
      const cs = [...groups.flatMap((x) => x.cs), ...alone];
      return { columns: EV_COLS, rows: evidenceRows(cs), sourceIds: allIds(cs) };
    },
  });

  /* 5 Scoring ---------------------------------------------------------------------------------- */
  const D = G.D || {};
  const scoredN = Number.isFinite(Number(D.brierCount)) ? Number(D.brierCount) : 0;
  const scoreNow = scoredN && D.brierScore != null ? Number(D.brierScore) : null;
  const ps = open.map((c) => prob(c) / 100);
  const mean = (xs) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null);
  const best = mean(ps.map((p) => Math.min(p, 1 - p) ** 2));
  const worst = mean(ps.map((p) => Math.max(p, 1 - p) ** 2));
  const calibrated = mean(ps.map((p) => p * (1 - p)));
  const f2 = (x) => (x == null ? "—" : x.toFixed(2));
  const deadlines = uniq(calls.map((c) => c.resolveBy)).sort();
  const firstDue = deadlines.find((d) => calls.some((c) => isOpen(c) && c.resolveBy === d));
  const firstDueCalls = open.filter((c) => c.resolveBy === firstDue).sort((a, b) => prob(b) - prob(a));
  S.register({
    id: "ol-score", page: "outlook", n: 5,
    question: "How will the calls be scored, and how have they done?",
    headline() {
      if (scoreNow != null) return `Score so far: ${f2(scoreNow)} on ${say(scoredN)} settled call${scoredN === 1 ? "" : "s"}`;
      return "No call has been scored yet";
    },
    dek() {
      const ref = open.length ? `${scoreNow != null ? "The open calls" : allApproved ? "These calls" : "The calls"} would score between ${f2(best)} and ${f2(worst)}, against 0.25 for saying 50% to everything; lower is better.` : "Lower is better, and 0 is perfect.";
      return `${ref}${firstDue && scoreNow == null ? ` The first ${say(firstDueCalls.length)} settle on ${formatDate(firstDue)}.` : ""}`;
    },
    body() {
      return `<p>Each settled call costs the square of the gap between its probability and what happened. A 70% call that comes true costs (1 − 0.7)² = 0.09; if it fails, 0.7² = 0.49. The score is the average cost, the Brier score, shown with the number of calls behind it; void calls are left out. Saying 50% to everything always scores 0.25.</p>
        <p>The score uses the probability published in the last edition before the call settled. Probabilities can move each month, and every move stays on the call's card.</p>`;
    },
    render(el) {
      const max = Math.max(0.5, Math.ceil(((worst || 0) + 0.02) * 10) / 10), pos = (x) => `${(x / max) * 100}%`;
      const lean = allApproved ? "she leans" : "the calls lean";
      const rows = [
        { x: scoreNow, label: "Score so far", note: scoreNow != null ? `${scoredN} settled call${scoredN === 1 ? "" : "s"}` : `none yet${firstDue ? `; first results ${formatDate(firstDue)}` : ""}`, her: true },
        { x: best, label: "If every call goes the likelier way", note: "the best these probabilities can score" },
        { x: calibrated, label: "If events happen at the stated odds", note: "the expected score" },
        { x: 0.25, label: "Saying 50% to everything", note: "the score that shows no knowledge" },
        { x: worst, label: "If every call goes the other way", note: "the worst these probabilities can score" },
      ];
      const ticks = []; for (let t = 0; t <= max + 1e-9; t += 0.1) ticks.push(t);
      el.innerHTML = `<div class="ol-score">
        <div class="ol-sc-axis" aria-hidden="true"><span></span><div>${ticks.map((t) => `<i style="left:${pos(t)}">${t.toFixed(1)}</i>`).join("")}</div><span></span></div>
        ${rows.map((r) => `<div class="ol-sc-row${r.her ? " is-her" : ""}"><p class="bo-pl-name">${esc(r.label)}<span>${esc(r.note)}</span></p>
          <div class="ol-sc-track">${r.x != null ? `<span class="ol-sc-bar" style="width:${pos(r.x)}"></span><span class="ol-sc-dot" style="left:${pos(r.x)}">${r.her ? mark("done", "Score so far") : '<span class="sd sd-neutral" role="img" aria-label="Reference score"></span>'}</span>` : '<span class="ol-sc-empty">no call settled yet</span>'}</div>
          <b class="ol-sc-v">${r.x != null ? f2(r.x) : "—"}</b></div>`).join("")}
        <div class="ol-settle">${deadlines.map((d) => { const cs = calls.filter((c) => c.resolveBy === d).sort((a, b) => prob(b) - prob(a)); return `<div class="ol-settle-col"><p><b>${esc(formatDate(d))}</b>${cs.length} call${cs.length === 1 ? "" : "s"} · ${cs.filter((c) => !isOpen(c)).length} settled</p><div>${cs.map((c) => `<a class="ol-settle-dot" href="#${esc(c.id)}" ${tip(tipFor(c))}>${ring(c)}</a>`).join("")}</div></div>`; }).join("")}</div>
      </div>`;
    },
    howCounted: "<p>The Brier score, as set in the tracker's rules: for each call settled right or wrong, the squared difference between its probability (as a share of 1) and the outcome (1 if the event happened by the deadline, 0 if not), averaged across settled calls. Void calls are excluded; a call can be voided only if its test becomes impossible, with a recorded reason. The reference points on the line use the current open calls' probabilities: “the way the calls lean” scores each call as if the likelier outcome happened (a 50% call costs 0.25 either way); “expected” is the average of p × (1 − p). These are arithmetic on the probabilities, not results.</p>",
    evidence() {
      const cs = [...calls].sort(byDeadline);
      return { columns: ["Call", "Deadline", "Probability", "Cost if it happens", "Cost if it does not", "Outcome", "Sources"], rows: cs.map((c) => { const p = prob(c) / 100; return [short(c), formatDate(c.resolveBy), `${prob(c)}%${approved(c) ? "" : ""}`, ((1 - p) ** 2).toFixed(2), (p ** 2).toFixed(2), c.outcome || "open", src(c.sourceIds)]; }), sourceIds: allIds(cs) };
    },
  });

  /* 6 Every call, with its test ---------------------------------------------------------------- */
  function historyChart(c) {
    const h = c.history || [];
    if (h.length < 2) return "";
    const W = 240, H = 64, L = 4, R = 4, T = 6, B = 14;
    const sx = (i) => L + (i / (h.length - 1)) * (W - L - R), sy = (p) => T + (1 - p / 100) * (H - T - B);
    let d = `M${sx(0)},${sy(h[0].probability)}`; h.forEach((x, i) => { if (i) d += `H${sx(i)}V${sy(x.probability)}`; });
    return `<svg class="ol-hist" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Probability by edition: ${esc(h.map((x) => `${editionMonth(x.editionId)} ${x.probability}%`).join(", "))}"><line x1="${L}" x2="${W - R}" y1="${sy(50)}" y2="${sy(50)}" class="ol-hist-mid"/><path d="${d}"/>${h.map((x, i) => `<text x="${sx(i)}" y="${H - 2}" text-anchor="${i === 0 ? "start" : i === h.length - 1 ? "end" : "middle"}">${esc(editionMonth(x.editionId))}</text>`).join("")}</svg>`;
  }
  function card(c) {
    const h = c.history || [], p = prob(c);
    const says = h.length === 1
      ? `${approved(c) ? "Dr. Sen puts" : "The tracker puts"} ${p}% on this: first estimate, ${editionMonth(h[0].editionId)} edition.`
      : `${approved(c) ? "Dr. Sen puts" : "The tracker puts"} ${p}% on this, ${p > prob({ history: h.slice(0, -1) }) ? "up" : p < prob({ history: h.slice(0, -1) }) ? "down" : "unchanged"} from ${prob({ history: h.slice(0, -1) })}% last edition.`;
    const outcome = c.outcome ? `<p class="ol-card-out is-${esc(c.outcome)}">${c.outcome === "right" ? "Came true" : c.outcome === "wrong" ? "Did not happen by the deadline" : "Void"}${c.outcomeEditionId ? `, settled in the ${esc(editionMonth(c.outcomeEditionId))} edition` : ""}${c.voidReason ? `: ${esc(c.voidReason)}` : ""}</p>` : "";
    return `<article class="ol-card${c.outcome ? ` is-${esc(c.outcome)}` : ""}" id="${esc(c.id)}" tabindex="-1" aria-labelledby="${esc(c.id)}-t">
      <div class="ol-card-p"><span class="bo-prob" style="--p:${p}%"><i></i><b>${p}%</b></span>${draftTag(c)}</div>
      <h3 id="${esc(c.id)}-t">${esc(c.statement)}</h3>
      <p class="ol-card-meta">By <time datetime="${esc(c.resolveBy)}">${esc(formatDate(c.resolveBy))}</time> · ${esc(c.pillar || "")}${c.group ? ` · hangs on ${esc(groupName(c.group))}` : ""}</p>
      ${outcome}
      <p class="ol-card-says">${esc(says)}</p>
      <p class="ol-card-test"><b>What settles it:</b> ${esc(c.test)}</p>
      ${historyChart(c)}
      <details><summary>Why this number</summary><p>${esc(reasoning(c))}</p><p>${sourceLinks(c.sourceIds)}</p></details>
    </article>`;
  }
  S.register({
    id: "ol-calls", page: "outlook", n: 6, wide: true,
    question: "What settles each call, and when?",
    headline() { return !calls.length ? "No calls are on the slate yet" : firstDue ? `First test: ${say(firstDueCalls.length)} call${firstDueCalls.length === 1 ? "" : "s"} settle${firstDueCalls.length === 1 ? "s" : ""} by ${formatDate(firstDue)}` : "Every call has been settled"; },
    dek() { return firstDueCalls.length ? `${cap(list(firstDueCalls.map(noun)))}.` : ""; },
    body() {
      return "<p>Each card gives the call, its deadline and the public document that settles it. A call's wording and test never change after publication; only the probability moves, and every move stays on the card.</p><p class=\"bo-closer\">The “what to watch” sections on the other pages link to these cards.</p>";
    },
    render(el, opts) {
      // Cards fold by deadline (within a year, by date); the soonest open deadline starts open (all open on the chart page).
      const large = opts?.size === "large";
      const soon = firstDue || deadlines[0];
      el.innerHTML = `<div class="ol-cards">${deadlines.map((d) => {
        const ds = calls.filter((c) => c.resolveBy === d).sort((a, b) => prob(b) - prob(a));
        return `<details class="ol-cards-year"${large || d === soon ? " open" : ""}><summary><b>Due by ${esc(formatDate(d))}</b> ${ds.length} call${ds.length === 1 ? "" : "s"} · ${ds.filter((c) => !isOpen(c)).length} settled <span class="ol-cards-dots" aria-hidden="true">${ds.map(ring).join("")}</span></summary>
          <div class="ol-cards-grid">${ds.map(card).join("")}</div></details>`;
      }).join("")}</div>`;
      if (large) return;
      // A link like outlook.html#pfbr-grid must land on an open, visible card: on load, on hashchange and on in-page clicks.
      const reveal = (id, scroll) => {
        const t = id && document.getElementById(id);
        if (!t || !t.closest(".ol-cards")) return;
        const d = t.closest("details.ol-cards-year"); if (d && !d.open) d.open = true;
        if (scroll) requestAnimationFrame(() => t.scrollIntoView({ block: "start" }));
      };
      const fromHash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; } };
      reveal(fromHash(), true);
      if (!window.__olCardsWired) {
        window.__olCardsWired = true;
        window.addEventListener("hashchange", () => reveal(fromHash(), true));
        document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a) reveal(a.getAttribute("href").slice(1), false); });
      }
    },
    howCounted: "<p>Every call on the slate, folded by deadline (the soonest open deadline starts open) and, within each deadline, from most to least likely. The statement and test are fixed when a call is published. A new call is added openly with its date, never quietly. “Why this number” is the note recorded with the latest probability, with its sources.</p>",
    evidence() { return { columns: EV_COLS, rows: evidenceRows([...calls].sort(byDeadline)), sourceIds: allIds(calls) }; },
  });

  /* Facts for the page answer ------------------------------------------------------------------ */
  const laterTop = [...later].sort((a, b) => prob(b) - prob(a))[0];
  const laterLow = later.length ? Math.min(...later.map(prob)) : null;
  const laterLows = later.filter((c) => prob(c) === laterLow);
  const expectedN = Math.round(open.reduce((a, c) => a + prob(c) / 100, 0));
  // Whole phrases where a count can be zero, so the answer never reads "No of no".
  const likelyFirst = dueFirst.filter((c) => prob(c) > 50).sort((a, b) => prob(b) - prob(a));
  const who = allApproved ? "Dr. Sen" : "the tracker";
  const answerLine = (() => {
    if (!calls.length) return "No calls are on the slate yet.";
    if (!open.length) return `Every call on the slate has been settled.${scoreNow != null ? ` Score: ${f2(scoreNow)} on ${say(scoredN)} call${scoredN === 1 ? "" : "s"}.` : ""}`;
    const head = allApproved ? "Dr. Sen's calls" : "The tracker's calls";
    const n = `${say(dueFirst.length)} open call${dueFirst.length === 1 ? "" : "s"} due in ${firstYear}`;
    const first = likelyFirst.length ? `rate ${likelyFirst.length === dueFirst.length ? (dueFirst.length === 1 ? `the one ${n.replace(/^one /, "")}` : `all ${n}`) : `${say(likelyFirst.length)} of the ${n}`} more likely than not` : `rate none of the ${n} more likely than not`;
    const rest = laterTop ? `. Nothing due in ${yearWords(laterYears)} is above ${prob(laterTop)}%` : "";
    return `${head} ${first}${rest}.`;
  })();
  S.facts = Object.assign(S.facts || {}, {
    outlookAnswerLine: answerLine,
    outlookP1Figure: open.length ? `${likelyFirst.length} of ${dueFirst.length}` : "None open",
    outlookP1Text: open.length ? `open calls due by the end of ${firstYear} that ${who} rates more likely than not.` : "Every call has been settled; the cards below show how each came out.",
    outlookP2Figure: laterTop ? `${prob(laterTop)}%` : "None",
    outlookP2Text: laterTop ? `the best odds for any open call due in ${yearWords(laterYears)}: ${noun(laterTop)}. The lowest: ${laterLows.length === 1 ? `${laterLow}%, for ${noun(laterLows[0])}` : `${laterLow}% each, for ${laterLows.map(noun).slice(0, -1).join(", for ")} and for ${noun(laterLows.at(-1))}`}.` : (open.length ? `open calls due after ${firstYear}.` : "open calls left to weigh."),
    outlookP3Figure: open.length ? `About ${expectedN}` : "None",
    outlookP3Text: open.length ? `of the ${say(open.length)} open events happen if the calls are right on average; added up, their probabilities come to ${(Math.round(open.reduce((a, c) => a + prob(c), 0)) / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 })}.` : "of the events is still open.",
    outlookP4Figure: calls.length ? `${bets} question${bets === 1 ? "" : "s"}` : "No calls",
    outlookP4Text: calls.length ? (groups.length ? `behind the ${say(calls.length)} calls: ${groupsText}, so those calls stand or fall together.` : `behind the ${say(calls.length)} calls; none shares an event with another.`) : "on the slate yet.",
    outlookP5Figure: firstDue ? formatDate(firstDue) : scoreNow != null ? f2(scoreNow) : "None due",
    outlookP5Text: firstDue ? `when the next ${firstDueCalls.length === 1 ? "call settles" : `${say(firstDueCalls.length)} calls settle`}. ${scoreNow != null ? `Score so far: ${f2(scoreNow)} on ${say(scoredN)} call${scoredN === 1 ? "" : "s"}.` : "None has been scored yet."}` : scoreNow != null ? `the final score, on ${say(scoredN)} settled call${scoredN === 1 ? "" : "s"}; lower is better.` : "No call is left to settle.",
  });


  // The one picture to remember: four calls from the state's next reactor to private concrete.
  const HERO = ["rapp8-cod", "shanti-rules", "private-consent", "private-first-pour"];
  S.heroes = Object.assign(S.heroes || {}, {
    outlook() {
      const hs = HERO.map((id) => calls.find((c) => c.id === id)).filter(Boolean);
      if (hs.length < 2) return "";
      const a = hs[0], z = hs.at(-1);
      const yr = (c) => formatDate(c.resolveBy, "month");
      return `<figure class="nw-hero ol-hero" aria-labelledby="hero-h"><h2 id="hero-h">${esc(cap(noun(a)))} by ${esc(yr(a))}: ${prob(a)}%. ${esc(cap(noun(z)))} by ${esc(String(yearOfCall(z)))}: ${prob(z)}%.</h2>
        <p class="nw-hero-sub">Four calls, from the state's next reactor through the SHANTI Rules to a private company's first concrete${hs.some((c) => !approved(c)) ? "" : ""}. <a href="#ol-by-year">Every call by year, in section 1</a></p>
        <div class="hero-bars">${hs.map((c) => `<div class="hero-row ol-hero-row"><p><a href="#${esc(c.id)}">${esc(short(c))}</a><span>by ${esc(yr(c))}</span></p><div><button type="button" class="ol-hero-bar ol-tipbtn" style="width:${prob(c)}%" aria-label="${esc(`${short(c)}: ${prob(c)}%`)}" ${tip(tipFor(c))}></button><b>${prob(c)}%</b></div></div>`).join("")}</div>
        ${hs.some((c) => !approved(c)) ? "" : ""}</figure>`;
    },
  });

  S.pageMeta = Object.assign(S.pageMeta || {}, {
    outlook: { title: "Outlook", href: "outlook.html", question: "Where is it going, how sure are we, and why?" },
  });
})();
