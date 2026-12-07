/* Entrants page: "Who besides NPCIL is really building, and how far have they got?"
   The evidence ladder is the said/done theme: Talk and Paper are said (hollow amber); Filing, Money and
   Steel are done (solid green). Grey marks are neither: waiting time and the tracker's what-ifs.
   Headlines are computed from the data; judgement speaks in the tracker's voice until the curator approves it.
   Every placement rests on a dated evidence record with sources in data/entrants.json. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, esc, num, formatDate, sourceLinks, uniq, sourceMap, trackMap } = G;
  const { cut, yearOf, say, Say, mark } = S;

  /* Shared helpers ------------------------------------------------------------------------- */
  const RUNGS = G.rungOrder; // Talk, Paper, Filing, Money, Steel
  const rIdx = (r) => RUNGS.findIndex((x) => x.toLowerCase() === String(r || "").toLowerCase());
  const DONE_AT = RUNGS.indexOf("Filing");
  const isDoneRung = (i) => i >= DONE_AT;
  const ents = (data.entrants || []).filter((e) => Array.isArray(e.evidence));
  const byId = new Map(ents.map((e) => [e.id, e]));
  const events = new Map((data.events || []).map((e) => [e.id, e]));
  const calls = new Map((data.calls || []).map((c) => [c.id, c]));
  const reactors = data.reactors || [];
  const prob = (id) => calls.get(id)?.history?.at(-1)?.probability;
  const callSays = (c, what) => (c.curatorApproved === true ? `Dr. Sen gives <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> to ${what}.` : `The tracker puts <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> on ${what}.`);
  const src = (ids) => ({ html: sourceLinks(ids || []) });
  const tip = (text) => `data-tip="${esc(text)}"`;
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const plural = (n, one, many) => (n === 1 ? one : many);
  const addMonths = (iso, m) => { const [y, mo, d] = iso.split("-").map(Number); const t = new Date(Date.UTC(y, mo - 1 + m, Math.min(d, 28))); return t.toISOString().slice(0, 10); };
  const pressOnly = (ids) => (ids || []).length > 0 && ids.every((id) => sourceMap.get(id)?.class !== "primary-official");

  const GROUPS = [
    { key: "public", label: "Public-sector firms" },
    { key: "state", label: "State governments" },
    { key: "private", label: "Private companies" },
    { key: "npcil", label: "NPCIL and BARC programmes" },
    { key: "foreign", label: "Foreign vendors" },
  ];
  // NPCIL's and BARC's own programmes are NPCIL, so they are not counted as builders "besides NPCIL";
  // foreign vendors supply builders and are not counted as builders either.
  const NPCIL_OWN = new Set(["nem-smr", "bsr"]);
  const groupOf = (e) => (e.kind === "foreign-vendor" ? "foreign" : e.kind === "private" ? "private" : NPCIL_OWN.has(e.id) ? "npcil" : /^Government of/i.test(e.name || "") ? "state" : "public");
  const isBuilder = (e) => ["public", "state", "private"].includes(groupOf(e));
  const npcilShare = (e) => /NPCIL (\d+)%/.exec(e.name || "")?.[1];
  const ownerNote = (e) => (npcilShare(e) ? `, a joint venture ${npcilShare(e)}% owned by NPCIL` : "");
  const DONE_WORDS = { Filing: "with a filing on record", Money: "with money committed", Steel: "with work on site" };
  const SHORT = { "nem-smr": "BARC–NPCIL small reactors", bsr: "Bharat Small Reactors", jindal: "Jindal", "lalitpur-power": "Lalitpur Power" };
  const shortName = (e) => SHORT[e.id] || String(e.name || e.id).replace(/\s*\(.*\)\s*$/, "").replace(/^Government of /i, "");
  const furthest = (e) => rIdx(e.furthestRung || e.rung);
  const declared = (e) => rIdx(e.declaredRung);
  const at = (e, i) => e.evidence.filter((ev) => rIdx(ev.rung) === i);
  const topStep = (e) => at(e, furthest(e)).at(-1) || null;
  const stepTip = (e) => { const s = topStep(e); return s ? `${shortName(e)}: furthest step ${RUNGS[furthest(e)]}, ${formatDate(s.date)}. ${s.detail}` : `${shortName(e)}: no evidence on record`; };
  const involvesNpcil = (e) => /NPCIL/.test(e.name || "") || e.evidence.some((ev) => isDoneRung(rIdx(ev.rung)) && /NPCIL/.test(ev.detail || ""));
  const allIds = (list) => uniq(list.flatMap((e) => e.sourceIds || e.evidence.flatMap((ev) => ev.sourceIds || [])));
  const rungMark = (i, reported) => (isDoneRung(i) ? mark("done", `${RUNGS[i]}: done`) : `<span class="${reported ? "is-reported" : ""}">${mark("said", `${RUNGS[i]}: said${reported ? ", press report only" : ""}`)}</span>`);

  const pastPaper = ents.filter((e) => isDoneRung(furthest(e)));
  const builders = ents.filter(isBuilder);
  const pastB = builders.filter((e) => isDoneRung(furthest(e)));
  const pastOther = pastPaper.filter((e) => !isBuilder(e));
  const has = (n) => (n === 1 ? "has" : "have");
  const builderDesc = (e) => `${shortName(e)}${ownerNote(e)}, ${DONE_WORDS[RUNGS[furthest(e)]] || ""}`;
  const otherDesc = (e) => (groupOf(e) === "foreign" ? `${shortName(e)}, through ${involvesNpcil(e) ? "NPCIL's projects" : "its partners' projects"} (${RUNGS[furthest(e)]})` : `${shortName(e)} (${RUNGS[furthest(e)]})`);
  const priv = ents.filter((e) => groupOf(e) === "private");
  const privDone = priv.filter((e) => isDoneRung(furthest(e)));
  const privMax = priv.length ? Math.max(...priv.map(furthest)) : -1;

  /* 1 How many ------------------------------------------------------------------------------ */
  S.register({
    id: "en-tally", page: "entrants", n: 1,
    question: "How many would-be builders have done more than talk and sign?",
    headline() {
      if (!builders.length) return "No would-be builders besides NPCIL are on record yet";
      return pastB.length ? `Only ${say(pastB.length)} of the ${builders.length} would-be builders besides NPCIL ${has(pastB.length)} got past talk and paper` : `None of the ${builders.length} would-be builders besides NPCIL has got past talk and paper`;
    },
    dek() {
      const first = pastB.length === 1 ? `It is ${builderDesc(pastB[0])}.` : pastB.length ? `They are ${pastB.map(builderDesc).join("; ")}.` : "";
      const other = pastOther.length ? ` Also past paper, but not new builders: ${list(pastOther.map(otherDesc))}.` : "";
      return `${first}${other}`.trim() || `All ${builders.length} have only announced plans or signed papers.`;
    },
    body() {
      const ash = byId.get("ashvini"), ros = byId.get("rosatom");
      const bits = [];
      if (ash && furthest(ash) === rIdx("steel")) bits.push("ASHVINI is 51% owned by NPCIL");
      if (ros && furthest(ros) === rIdx("steel")) bits.push("Rosatom's work on site is Kudankulam 3–6, which NPCIL owns and builds");
      return `<p>Each name sits at the furthest rung its own dated evidence reaches.${bits.length ? ` ${list(bits)}.` : ""} Hover or tab to a name for the step that placed it there.</p>`;
    },
    render(el) {
      const row = (i) => {
        const who = ents.filter((e) => furthest(e) === i);
        const groups = GROUPS.map((g) => ({ g, es: who.filter((e) => groupOf(e) === g.key).sort((a, b) => shortName(a).localeCompare(shortName(b))) })).filter((x) => x.es.length);
        return `<div class="en-rung${isDoneRung(i) ? " is-done" : " is-said"}"><p class="en-rung-name">${isDoneRung(i) ? mark("done", "Done rung") : mark("said", "Said rung")}<b ${tip(`${RUNGS[i]}: ${G.rungDefinition(RUNGS[i])}`)}>${esc(RUNGS[i])}</b><span>${who.length}</span></p>
          <div class="en-rung-who">${groups.length ? groups.map(({ g, es }) => `<p><span class="en-grp-label">${esc(g.label.replace(/ and programmes$/, ""))}</span>${es.map((e) => `<button type="button" class="en-chip" ${tip(stepTip(e))}>${esc(shortName(e))}</button>`).join("")}</p>`).join("") : '<p class="en-none">None</p>'}</div></div>`;
      };
      const order = [...RUNGS.keys()].reverse();
      el.innerHTML = `<div class="en-ladder">${order.map((i) => (i === DONE_AT - 1 ? '<p class="en-divide"><span>Above the line: done, a filing, money or work on site</span><span>Below: said</span></p>' : "") + row(i)).join("")}</div>`;
    },
    howCounted: `<p>${esc(G.glossaryDefinition("Evidence ladder"))}</p><p>Talk and Paper count as said: they commit no money and put nothing before an Indian authority. Filing, Money and Steel count as done. Would-be builders besides NPCIL are the public-sector firms (NTPC, NLC India and ASHVINI, a joint venture NPCIL owns 51% of), the state governments that signed MoUs or orders, and the private companies. NPCIL's and BARC's own programmes, and foreign vendors, which supply builders, are shown on the ladder but not counted as builders. NPCIL's existing fleet is on the Build-out page.</p>`,
    evidence() {
      const rows = [...ents].sort((a, b) => furthest(b) - furthest(a) || shortName(a).localeCompare(shortName(b))).map((e) => { const s = topStep(e); return [shortName(e), GROUPS.find((g) => g.key === groupOf(e)).label, RUNGS[furthest(e)] || "", s ? formatDate(s.date) : "", s ? s.detail : "", src(s ? s.sourceIds : [])]; });
      return { columns: ["Entrant", "Group", "Furthest rung", "Date", "The step that placed it", "Sources"], rows, sourceIds: uniq(ents.flatMap((e) => topStep(e)?.sourceIds || [])) };
    },
  });

  /* 2 How big: megawatts said against megawatts with work on site ------------------------- */
  // Each figure is checked against the wording of its evidence record; a figure the record no
  // longer carries is dropped rather than shown.
  const CLAIMS = [
    { id: "maharashtra", date: "2026-05-19", find: "25,400 MW", mw: 25400, kind: "MoUs with states", label: "Maharashtra, MoUs of 19 May 2026", phrase: "Maharashtra's MoUs of 19 May 2026" },
    { id: "bihar", date: "2026-11-20", find: "5,600 MW", mw: 5600, kind: "MoUs with states", label: "Bihar, MoUs with NTPC and NPCIL", phrase: "Bihar's MoUs" },
    { id: "jsw-energy", date: "2026-09-10", find: "2,800 MW", mw: 2800, kind: "MoUs with states", label: "JSW Energy, MoU with Maharashtra", phrase: "JSW Energy's MoU" },
    { id: "torrent-power", date: "2026-09-10", find: "1,400 MW", mw: 1400, kind: "MoUs with states", label: "Torrent Power, MoU with Maharashtra", phrase: "Torrent Power's MoU" },
    { id: "ntpc", date: "2026-06-02", find: "30 GW", mw: 30000, kind: "Company targets", label: "NTPC, target for 2047", phrase: "NTPC's target" },
    { id: "jindal", date: "2025-02-11", find: "18 GWe", mw: 18000, kind: "Company targets", label: "Jindal Nuclear Power, plan over two decades", phrase: "Jindal's plan" },
    { id: "adani-power", date: "2026-06-24", find: "10 GW", mw: 10000, kind: "Company targets", label: "Adani, target for 2035", phrase: "Adani's target" },
  ].map((c) => { const e = byId.get(c.id); const ev = e?.evidence.find((x) => x.date === c.date && (x.detail || "").includes(c.find)); if (!ev) console.warn(`Entrants: claim ${c.id} ${c.date} no longer matches its record; left out`); return ev ? { ...c, e, ev, reported: pressOnly(ev.sourceIds) } : null; }).filter(Boolean);
  const ash = byId.get("ashvini");
  const ashSteel = ash && furthest(ash) === rIdx("steel") ? at(ash, rIdx("steel")).at(-1) : null;
  const mahi = reactors.filter((r) => r.site === "Mahi Banswara" && /ASHVINI/.test(r.operator || ""));
  const mwOf = (units) => units.reduce((a, r) => a + (Number(r.mweGross) || 0), 0);
  const mahiMw = mwOf(mahi);
  // Only units whose own record shows excavation or a first pour count as work on site.
  const mahiDug = mahi.filter((r) => (r.milestones || {})["First pour"] || /excavation/i.test(r.note || ""));
  const mahiPoured = mahiDug.some((r) => (r.milestones || {})["First pour"]);
  const siteMw = ashSteel ? mwOf(mahiDug) : 0;
  const unitNos = mahiDug.map((r) => Number(/(\d+)$/.exec(r.name || r.id)?.[1])).filter(Boolean).sort((a, b) => a - b);
  const siteUnits = unitNos.length ? `Mahi Banswara ${unitNos.length > 1 ? `${unitNos[0]}–${unitNos.at(-1)}` : unitNos[0]}` : "Mahi Banswara";
  const privSteel = priv.filter((e) => furthest(e) === rIdx("steel"));
  const privSteelText = privSteel.length ? `${list(privSteel.map(shortName))} ${has(privSteel.length)} work on site too, with no megawatt figure on record` : "";
  const bigMou = [...CLAIMS].filter((c) => c.kind === "MoUs with states").sort((a, b) => b.mw - a.mw)[0];
  const privTargets = CLAIMS.filter((c) => c.kind === "Company targets" && groupOf(c.e) === "private").sort((a, b) => b.mw - a.mw);
  S.register({
    id: "en-scale", page: "entrants", n: 2,
    question: "How big are the plans, against what is being built?",
    headline() {
      const site = siteMw ? `work on site covers ${num(siteMw)} MWe, ${say(mahiDug.length)} of Mahi Banswara's ${say(mahi.length)} units` : "no new builder's work on site has a megawatt figure";
      const privPart = privSteel.length ? `; ${list(privSteel.map(shortName))} ${has(privSteel.length)} begun work too` : "";
      if (!bigMou) return `${site.charAt(0).toUpperCase()}${site.slice(1)}${privPart}`;
      return `${bigMou.phrase} name ${num(bigMou.mw)} MW; ${site}${privPart}`;
    },
    dek() {
      const where = ashSteel ? `That work is ASHVINI's${ownerNote(ash) ? `, ${ownerNote(ash).slice(2)}` : ""}: excavation, ${mahiPoured ? "with concrete poured" : "with no concrete poured yet"}` : "No new builder has work on site on record";
      return `${where}. ${privSteel.length ? `${privSteelText}.` : "No private company has work on site."}`;
    },
    body() {
      return `<p>MoUs and targets overlap: the MoUs Maharashtra signed that day with Adani Power, Reliance, NTPC and Lalitpur Power (which gave no figure) were all part of its 25,400 MW round, so the bars are not added up. MoUs and targets give megawatts without saying gross or net; unit ratings here are MWe gross. ${privTargets.length ? `The largest private target on record is ${esc(privTargets[0].phrase.replace(/'s (plan|target)$/, ""))}'s ${num(privTargets[0].mw)} MW.` : ""}</p><p>NPCIL's own Kudankulam 3–6, built with Rosatom, are on the Build-out page.</p>`;
    },
    render(el) {
      const max = Math.max(1, ...CLAIMS.map((c) => c.mw), siteMw);
      const w = (mw) => `calc((100% - 3.8rem) * ${(mw / max).toFixed(4)})`;
      const kinds = uniq(CLAIMS.map((c) => c.kind));
      const bar = (c) => `<div class="en-mw-row"><p>${esc(c.label)}</p><div><span class="en-mw-bar is-said${c.reported ? " is-reported" : ""}" style="width:${w(c.mw)}" ${tip(`${shortName(c.e)}, ${formatDate(c.ev.date)}: ${c.ev.detail}`)} tabindex="0"></span><b>${num(c.mw)}</b></div></div>`;
      el.innerHTML = `<div class="en-mw">${kinds.map((k) => `<p class="en-mw-kind">${esc(k)}</p>${CLAIMS.filter((c) => c.kind === k).map(bar).join("")}`).join("")}
        <p class="en-mw-kind">Work on site</p>
        <div class="en-mw-row"><p>${esc(siteUnits)}, ASHVINI</p><div>${siteMw ? `<span class="en-mw-bar is-done" style="width:${w(siteMw)}" ${tip(`ASHVINI, ${formatDate(ashSteel.date, "month")}: ${ashSteel.detail} Units with work on record: ${mahiDug.map((r) => r.name).join(", ")}; the site has ${mahi.length} units, ${num(mahiMw)} MWe in all.`)} tabindex="0"></span>` : ""}<b>${num(siteMw)}</b></div></div>
        <div class="en-mw-row"><p>Private companies</p><div><b>${privSteel.length ? `${esc(list(privSteel.map(shortName)))}: no figure on record` : "none"}</b></div></div>
        <p class="bo-note">Megawatts as each record states them. Hollow bars are said; a dotted outline means only the press has reported it. Solid: work on site.</p></div>`;
    },
    howCounted: "<p>Each bar is a figure stated in an evidence record: a state MoU, or a company's stated target. Ranges and per-unit figures stay in the evidence table. Bars are not summed because MoUs overlap: Maharashtra's 25,400 MW covers the MoUs signed that day with Adani Power, Reliance, NTPC and Lalitpur Power; the named MoUs add up to at most 20,400 MW, and the reports do not itemise the rest. Work on site means excavation or construction on record for the unit itself: AERB's excavation consent and the excavation cover Mahi Banswara 1 and 2, so the bar is their gross rating; units 3 and 4 have no work on record. MoU figures are in MW as stated, without saying gross or net; unit ratings are MWe gross. Kudankulam 3–6 are NPCIL's own units and are left out here.</p>",
    evidence() {
      const rows = CLAIMS.map((c) => [c.label, num(c.mw), c.kind, formatDate(c.ev.date), c.ev.detail, src(c.ev.sourceIds)]);
      if (ashSteel) rows.push([`${siteUnits}, ASHVINI`, num(siteMw), "Work on site", formatDate(ashSteel.date, "month"), ashSteel.detail, src([...(ashSteel.sourceIds || []), ...mahiDug.flatMap((r) => r.sourceIds || [])])]);
      return { columns: ["Plan", "MW", "Kind", "Date", "Record", "Sources"], rows, sourceIds: uniq([...CLAIMS.flatMap((c) => c.ev.sourceIds || []), ...(ashSteel?.sourceIds || []), ...mahi.flatMap((r) => r.sourceIds || [])]) };
    },
  });

  /* 3 Where each stands: the evidence trail ------------------------------------------------- */
  const privPaper = priv.filter((e) => furthest(e) === rIdx("paper"));
  const privTalk = priv.filter((e) => furthest(e) === rIdx("talk"));
  S.register({
    id: "en-trail", page: "entrants", n: 3, wide: true,
    question: "Where does each one stand on the evidence ladder?",
    headline() {
      if (!priv.length) return "No private company is on record yet";
      if (!privDone.length) return `None of the ${say(priv.length)} private companies has filed, committed money or started work`;
      return `${Say(privDone.length)} of the ${say(priv.length)} private companies ha${privDone.length === 1 ? "s" : "ve"} got past paper`;
    },
    dek() {
      const parts = [];
      if (privPaper.length) parts.push(`${Say(privPaper.length)} ha${privPaper.length === 1 ? "s" : "ve"} signed papers: NDAs with NPCIL, new companies or state MoUs`);
      if (privTalk.length) parts.push(`${say(privTalk.length)} ha${privTalk.length === 1 ? "s" : "ve"} only talk on record`);
      return parts.length ? `${parts.join("; ")}.` : "";
    },
    body() {
      const hin = byId.get("hindalco"), jsw = byId.get("jsw-energy");
      const notes = [];
      if (hin && furthest(hin) === rIdx("paper") && hin.evidence.some((ev) => /shown interest/.test(ev.detail || ""))) notes.push("Hindalco stays at Paper: two trade outlets say it filed the only proposal for NPCIL's small-reactor tender, but NPCIL's own statement of 31 August 2026 says only that it “has shown interest”");
      if (jsw && furthest(jsw) === rIdx("talk") && jsw.evidence.some((ev) => /MoU/.test(ev.detail || "") && pressOnly(ev.sourceIds))) notes.push("JSW Energy stays at Talk: its MoU with Maharashtra is known only from a press report that names no source, and no exchange filing on it has been found");
      return `<p>A press report moves an entrant up only when it names its primary source, and where the organisation's own later statement says less, the lesser rung holds.${notes.length ? ` So ${notes.length === 1 ? "one placement is" : "two placements are"} lower than some reports suggest. ${notes.join(". ")}.` : ""}</p><p>Each rests on the records in the evidence table.</p>`;
    },
    render(el) {
      const rows = GROUPS.map((g) => ({ g, es: ents.filter((e) => groupOf(e) === g.key).sort((a, b) => furthest(b) - furthest(a) || shortName(a).localeCompare(shortName(b))) })).filter((x) => x.es.length);
      const cell = (e, i) => {
        const items = at(e, i);
        const claimed = declared(e) === i && declared(e) > furthest(e);
        if (!items.length) return claimed ? `<td class="is-claimed"><span ${tip(`${shortName(e)} is listed at ${RUNGS[i]}; the record reaches only ${RUNGS[furthest(e)]}`)}>${mark("said", "Listed rung, not on record")}</span></td>` : '<td class="is-empty"><span class="bo-gap" aria-label="Nothing on record"></span></td>';
        const reported = !isDoneRung(i) && items.every((ev) => pressOnly(ev.sourceIds));
        const last = items.at(-1);
        return `<td class="${isDoneRung(i) ? "is-done" : "is-said"}${reported ? " is-reported" : ""}${i === furthest(e) ? " is-top" : ""}">${rungMark(i, reported)}<span class="en-yr" ${tip(`${shortName(e)} · ${RUNGS[i]}: ${items.map((ev) => `${formatDate(ev.date)}: ${ev.detail}`).join(" | ")}`)}>${esc(last.date.slice(0, 4))}${items.length > 1 ? `<i>×${items.length}</i>` : ""}</span></td>`;
      };
      el.innerHTML = `<table class="bo-matrix en-matrix"><caption class="visually-hidden">Evidence on each rung of the ladder, by entrant</caption>
        <thead><tr><th scope="col">Entrant</th>${RUNGS.map((r, i) => `<th scope="col" title="${esc(G.rungDefinition(r))}">${isDoneRung(i) ? mark("done", "Done rung") : mark("said", "Said rung")} ${esc(r)}</th>`).join("")}</tr></thead>
        ${rows.map(({ g, es }) => `<tbody><tr class="en-grp"><th scope="colgroup" colspan="${RUNGS.length + 1}">${esc(g.label)} <span>${es.length}</span></th></tr>${es.map((e) => `<tr><th scope="row"><button type="button" class="bo-tipbtn" ${tip(stepTip(e))}>${esc(shortName(e))}</button></th>${RUNGS.map((_, i) => cell(e, i)).join("")}</tr>`).join("")}</tbody>`).join("")}
      </table>
      <p class="bo-note">Each cell shows the year of the latest record on that rung, and ×n where there are several. Solid: done. Hollow: said; a dotted ring means every record on that rung is a press report. Tap or tab to a name for its furthest step.</p>`;
    },
    howCounted: `<p>Every dated record for an entrant sits on one rung, and the entrant sits at the furthest rung its records reach. ${esc(G.glossaryDefinition("Evidence ladder").replace(/^Each piece of evidence sits on one rung, and an entrant sits at the furthest rung its evidence reaches\.\s*/, ""))}</p><p>The tracker also stores the rung the curator last listed for each entrant. Where that is higher than the record, the chart shows a hollow ring on the listed rung; in this edition the two agree for every entrant.</p>`,
    evidence() {
      const rows = [];
      [...ents].sort((a, b) => GROUPS.findIndex((g) => g.key === groupOf(a)) - GROUPS.findIndex((g) => g.key === groupOf(b)) || shortName(a).localeCompare(shortName(b))).forEach((e) => e.evidence.forEach((ev) => rows.push([shortName(e), RUNGS[rIdx(ev.rung)] || ev.rung, formatDate(ev.date), ev.detail, src(ev.sourceIds)])));
      return { columns: ["Entrant", "Rung", "Date", "Record", "Sources"], rows, sourceIds: allIds(ents) };
    },
  });

  /* 4 Fuel and foreign partners --------------------------------------------------------------- */
  // Each item points at a record: an entrant's evidence on a rung, or a dated event. Done = a contract
  // signed, fuel delivered, a licence granted or work on site. Said = talks, MoUs, intent, targets.
  // Kazakhstan: done only once a record says the contract is signed and does not say signature is unconfirmed.
  function kazItems() {
    const evs = (data.events || []).filter((e) => e.trackId === "intl-uranium" && /Kaza/i.test(`${e.title} ${e.detail}`)).sort((a, b) => a.date.localeCompare(b.date));
    const signed = evs.filter((e) => /\bsigned\b|signature/i.test(`${e.title} ${e.detail}`) && !/\bno\b[^.]{0,60}(confirm|signature)/i.test(`${e.title} ${e.detail}`)).at(-1);
    if (signed) return [{ evt: signed.id, done: true, label: signed.title }];
    const out = [];
    if (events.has("evt-2026-04-07-kap-egm")) out.push({ evt: "evt-2026-04-07-kap-egm", label: "Long-term sale approved by the seller's shareholders; no signature confirmed" });
    if (events.has("evt-2026-11-04-kaz-contracts")) out.push({ evt: "evt-2026-11-04-kaz-contracts", label: "Kazakh officials report new contracts with unnamed Indian buyers" });
    return out;
  }
  const PARTNERS = [
    { name: "Russia", adj: "Russian", reactors: [
      { ent: "rosatom", rung: "steel", done: true, label: "Kudankulam 3–6, being built by NPCIL with Rosatom" },
      { evt: "evt-2025-11-10-rosatom-talks", label: "Talks on larger and small reactors; no agreement" },
      { evt: "evt-2026-10-16-ntpc-rosatom", label: "NTPC's proposal for six more VVER-1000s" }],
      fuel: [
      { ent: "rosatom", rung: "money", done: true, label: "Lifetime fuel for Kudankulam 3; first fuel delivered" },
      { evt: "evt-2026-06-09-kk4-fuel", done: true, label: "First core for Kudankulam 4 made and accepted" }] },
    { name: "France", adj: "French", reactors: [
      { evt: "evt-2026-04-09-edf-ntpc", label: "Non-binding EDF–NTPC MoU on EPRs" },
      { ent: "edf", rung: "talk", date: "2026-08-31", label: "Jaitapur, six EPRs: talks continue, no contract" }], fuel: [] },
    { name: "United States", adj: "US", reactors: [
      { ent: "westinghouse", rung: "talk", date: "2026-08-31", label: "Kovvada, six AP1000s: talks continue, no contract" },
      { evt: "evt-2025-04-01-holtec-810", label: "Holtec: US permit to share small-reactor data; no Indian filing" }], fuel: [] },
    { name: "Canada", adj: "Canadian", reactors: [], fuel: [
      { evt: "evt-2026-03-02-cameco", done: true, label: "Cameco contract: 8,300 MTU over 2027–2035" }] },
    { name: "Kazakhstan", adj: "Kazakh", reactors: [], fuel: kazItems() },
    { name: "Uzbekistan", adj: "Uzbek", reactors: [], fuel: [
      { evt: "evt-2025-03-26-ls-imports", done: true, label: "1,100 MTU contract, 600 delivered by March 2025; runs to 2026" },
      { evt: "evt-2026-08-30-uzbek-intent", label: "A successor arrangement: intent only" }] },
    { name: "Australia", adj: "Australian", reactors: [], fuel: [
      { evt: "evt-2026-07-09-australia", label: "Arrangement allowing sales signed; no sale contract" }] },
    { name: "India's own supply", home: true, reactors: [], fuel: [
      { evt: "evt-2026-05-01-nfc-kota", done: true, label: "NFC Kota licensed to make 700 MWe fuel" },
      { evt: "evt-2026-10-06-ucil-double", label: "UCIL to double uranium output by 2036; current output not published" }] },
  ];
  const resolve = (it) => {
    if (it.evt) { const e = events.get(it.evt); return e ? { ...it, date: e.date, sourceIds: e.sourceIds || [], record: `${e.title}. ${e.detail || ""}` } : null; }
    const e = byId.get(it.ent); if (!e) return null;
    const ev = at(e, rIdx(it.rung)).filter((x) => !it.date || x.date === it.date).at(-1);
    return ev ? { ...it, date: ev.date, sourceIds: ev.sourceIds || [], record: ev.detail } : null;
  };
  const partners = PARTNERS.map((p) => ({ ...p, reactors: p.reactors.map(resolve).filter(Boolean), fuel: p.fuel.map(resolve).filter(Boolean) }));
  const foreign = partners.filter((p) => !p.home);
  const buildsHere = foreign.filter((p) => p.reactors.some((i) => i.done));
  const fuelDone = foreign.filter((p) => p.fuel.some((i) => i.done));
  const fuelDoneOther = fuelDone.filter((p) => !buildsHere.includes(p));
  const byNpcil = buildsHere.length && buildsHere.every((p) => p.reactors.filter((i) => i.done).every((i) => i.ent && byId.get(i.ent) && involvesNpcil(byId.get(i.ent))));
  const kazHeld = foreign.find((p) => p.name === "Kazakhstan" && p.fuel.length && !p.fuel.some((i) => i.done));
  const foreignHead = !buildsHere.length ? "No foreign vendor has reactors being built in India" : buildsHere.length === 1 ? `${buildsHere[0].name} is the only foreign partner whose reactors are being built in India${byNpcil ? ", by NPCIL" : ""}` : `${list(buildsHere.map((p) => p.name))} have reactors being built in India${byNpcil ? ", by NPCIL" : ""}`;
  const talkOnly = foreign.filter((p) => p.reactors.length && !p.reactors.some((i) => i.done));
  const CAMECO = { mtu: 8300, from: 2027, to: 2035, sourceIds: ["src-ls-usq5313"] }, NEED = { mtu: 9000, to: 2033, sourceIds: ["src-ls-usq4230"] };
  const camecoBy2033 = Math.round((CAMECO.mtu * (NEED.to - CAMECO.from + 1)) / (CAMECO.to - CAMECO.from + 1) / 100) * 100;
  S.register({
    id: "en-partners", page: "entrants", n: 4, wide: true,
    question: "Fuel and foreign partners: who has signed or delivered what?",
    headline() {
      return foreignHead;
    },
    dek() {
      return `${fuelDone.length ? `Fuel contracts or deliveries on record: ${list(fuelDone.map((p) => p.name))}${kazHeld ? "; Kazakhstan's is approved by the seller, with no signature confirmed" : ""}. ` : ""}${talkOnly.length ? `${list(talkOnly.map((p) => p.adj))} reactor plans have only MoUs and talks.` : ""}`.trim();
    },
    body() {
      return `<p>DAE says imported uranium can feed only reactors under IAEA safeguards ${sourceLinks(["src-ls-usq5313"])}, and a parliamentary committee puts domestic supply at about 30% of what a future fleet of heavy-water reactors would need ${sourceLinks(["src-wnn-copu"])}. If Cameco's ${num(CAMECO.mtu)} MTU arrives in even yearly amounts, about ${num(camecoBy2033)} MTU comes by the end of ${NEED.to}, against DAE's estimate of about ${num(NEED.mtu)} MTU of imports needed for 2025–${NEED.to} (tracker's calculation; DAE may count the two figures differently).</p><p>No notice bringing the SHANTI Act into force has been found. Under its text, spent-fuel management and heavy-water production would stay with the state ${sourceLinks(["src-shanti-gazette"])}. The <a href="rules.html">Rules page</a> sets out which fuel activities a licensee could take on.</p>`;
    },
    render(el) {
      const item = (it) => { const rep = !it.done && pressOnly(it.sourceIds); return `<li class="${it.done ? "is-done" : "is-said"}${rep ? " is-reported" : ""}">${it.done ? mark("done", "Done") : mark("said", rep ? "Said, press report only" : "Said")}<span tabindex="0" ${tip(`${formatDate(it.date)}: ${it.record}`)}>${esc(it.label)}</span><time datetime="${esc(it.date)}">${esc(formatDate(it.date, "month"))}</time></li>`; };
      const col = (xs) => (xs.length ? `<ul>${xs.map(item).join("")}</ul>` : '<p class="en-none">Nothing on record</p>');
      el.innerHTML = `<div class="en-partners" role="table" aria-label="Reactor and fuel records by partner">
        <div class="en-p-head" role="row"><span role="columnheader">Partner</span><span role="columnheader">Reactors</span><span role="columnheader">Fuel</span></div>
        ${partners.map((p) => `<div class="en-p-row${p.home ? " is-home" : ""}" role="row"><p role="rowheader">${esc(p.name)}</p><div role="cell"><span class="en-p-label">Reactors</span>${col(p.reactors)}</div><div role="cell"><span class="en-p-label">Fuel</span>${col(p.fuel)}</div></div>`).join("")}
      </div><p class="bo-note">Solid: a contract signed, fuel delivered, a licence granted or work on site. Hollow: talks, MoUs and intent; a dotted ring means only the press has reported it.</p>`;
    },
    howCounted: "<p>For each partner, the tracker lists the latest records on reactors and on fuel. A record counts as done when it shows a signed contract, a delivery, a licence or work on site, and as said when it shows talks, an MoU, a statement of intent or a target. Two records rest on one side's word: Kazakhstan's contract is known from Kazatomprom's shareholder vote, with no signature confirmed by either side, so it counts as said until a record shows it signed; Australia's arrangement is signed but allows sales without making one, so it counts as said. The uranium sum assumes even yearly deliveries over the nine contract years and is the tracker's own arithmetic.</p>",
    evidence() {
      const rows = partners.flatMap((p) => [...p.reactors.map((i) => ["Reactors", i]), ...p.fuel.map((i) => ["Fuel", i])].map(([k, i]) => [p.name, k, i.done ? "Done" : "Said", formatDate(i.date), i.label, src(i.sourceIds)]));
      return { columns: ["Partner", "Area", "Said or done", "Date", "Record", "Sources"], rows, sourceIds: uniq([...partners.flatMap((p) => [...p.reactors, ...p.fuel].flatMap((i) => i.sourceIds)), ...CAMECO.sourceIds, ...NEED.sourceIds, "src-wnn-copu", "src-shanti-gazette"]) };
    },
  });

  /* 5 Why private firms are stuck ------------------------------------------------------------ */
  const bsrEvents = (data.events || []).filter((e) => e.trackId === "bsr-rfp").sort((a, b) => a.date.localeCompare(b.date));
  const deadline = bsrEvents.find((e) => /deadline passes/i.test(e.title || ""));
  const hin = byId.get("hindalco");
  const hinWord = hin?.evidence.find((ev) => /^NPCIL:/.test(ev.detail || ""));
  const bsr = byId.get("bsr");
  const bsrMoved = bsr && isDoneRung(furthest(bsr));
  const monthsSince = deadline ? Math.floor((yearOf(cut) - yearOf(deadline.date)) * 12 + 1e-9) : null;
  const GATES = [
    { track: "nuclear-shanti", open: ["announced"], text: "a notice bringing the SHANTI Act into force" },
    { track: "shanti-rules", open: ["announced", "consultation"], text: "the final SHANTI Rules and AERB Regulations" },
    { track: "nuclear-tariff", open: ["watching"], text: "a rule for pricing power from privately owned plants" },
    { track: "nuclear-fdi", open: ["watching"], text: "a press note allowing foreign investment" },
  ].filter((g) => g.open.includes(trackMap.get(g.track)?.stage));
  S.register({
    id: "en-why", page: "entrants", n: 5,
    question: "Why has no private firm got further?",
    headline() {
      if (bsrMoved) return "NPCIL's small-reactor offer to industry has moved past paper";
      return monthsSince != null && monthsSince > 0 ? `${Say(monthsSince)} months after NPCIL's deadline for industry proposals, no award or new tender is public` : "NPCIL's small-reactor offer to industry has no award or new tender";
    },
    dek() {
      const rules = trackMap.get("shanti-rules");
      return `In January 2026 NPCIL said it would rework the offer for the new law${rules?.stage === "consultation" ? ", whose Rules are still drafts" : ""}.`;
    },
    body() {
      return `<p>The Bharat Small Reactor tender asks an industrial user to pay for two 220 MWe reactors that NPCIL then runs. It has been the main route on record for private firms.</p>${GATES.length ? `<p>Still missing on the record: ${list(GATES.map((g) => g.text))}. The <a href="rules.html">Rules page</a> tracks each one.</p>` : ""}`;
    },
    render(el) {
      const steps = bsrEvents.map((e) => ({ date: e.date, label: e.title, sourceIds: e.sourceIds || [], detail: e.detail, neutral: /deadline passes/i.test(e.title || "") }));
      if (hinWord) steps.push({ date: hinWord.date, label: "NPCIL: Hindalco “has shown interest”", sourceIds: hinWord.sourceIds || [], detail: hinWord.detail });
      steps.sort((a, b) => a.date.localeCompare(b.date));
      el.innerHTML = `<ol class="en-steps">${steps.map((s) => `<li><time datetime="${esc(s.date)}">${esc(formatDate(s.date))}</time>${s.neutral ? mark("neutral", "Neither said nor done") : `<span class="${pressOnly(s.sourceIds) ? "is-reported" : ""}">${mark("said", "Said")}</span>`}<span tabindex="0" ${tip(s.detail || s.label)}>${esc(s.label)}</span></li>`).join("")}
        <li class="is-today"><time datetime="${esc(cut)}">${esc(formatDate(cut))}</time><span class="bo-gap" aria-hidden="true"></span><span>${bsrMoved ? "See the evidence table" : "No award, revised tender or contract is public"}</span></li></ol>
        <p class="bo-note">Every step so far is said: a tender, NDAs and statements. Grey: a deadline passing.</p>`;
    },
    howCounted: "<p>Every dated record on NPCIL's Bharat Small Reactor tender, from its publication to NPCIL's latest statement, plus NPCIL's word on Hindalco at its annual meeting. Months are counted from the extended deadline of 31 March 2026 to the research cut. “No award” means none on NPCIL's tender page or in any source reviewed. The missing pieces of law are listed from the Rules page's records.</p>",
    evidence() {
      const rows = bsrEvents.map((e) => [formatDate(e.date), e.title, e.detail || "", src(e.sourceIds)]);
      if (hinWord) rows.push([formatDate(hinWord.date), "NPCIL on Hindalco", hinWord.detail, src(hinWord.sourceIds)]);
      GATES.forEach((g) => { const t = trackMap.get(g.track); rows.push(["As of research cut", t.title, t.stageNote || "", src(t.sourceIds)]); });
      return { columns: ["Date", "Record", "Detail", "Sources"], rows, sourceIds: uniq([...bsrEvents.flatMap((e) => e.sourceIds || []), ...(hinWord?.sourceIds || []), ...(bsr?.evidence.flatMap((e) => e.sourceIds || []) || []), ...GATES.flatMap((g) => trackMap.get(g.track)?.sourceIds || [])]) };
    },
  });

  /* 6 The government's own small reactors ---------------------------------------------------- */
  const NEM = { months: [60, 72], aimYear: 2033, aimUnits: 5, sourceIds: ["src-rs-usq485"] };
  const nem = byId.get("nem-smr");
  const nemSanctioned = nem && furthest(nem) >= rIdx("money");
  const winA = addMonths(cut, NEM.months[0]), winB = addMonths(cut, NEM.months[1]);
  S.register({
    id: "en-smr", page: "entrants", n: 6,
    question: "Can the government's own small reactors meet the 2033 aim?",
    headline() {
      if (nemSanctioned) return "BSMR has its sanction; DAE puts the build at 60 to 72 months";
      return `Even with a Cabinet sanction today, DAE's own build time puts the first BSMR at ${formatDate(winA, "month")} to ${formatDate(winB, "month")}`;
    },
    dek() {
      return `The aim is at least ${say(NEM.aimUnits)} small reactors operating by ${NEM.aimYear}; the plan names four units${nemSanctioned ? "" : ", and the lead unit has no sanction yet"}.`;
    },
    body() {
      const c = calls.get("bsmr-sanction");
      return `<p>DAE's plan names one BSMR of 200 to 220 MWe and two SMR-55 units at Tarapur, and a test reactor of up to 5 MWt for hydrogen at Visakhapatnam. The 2026-27 budget shows no separate line for the mission.${c ? ` ${callSays(c, `a Cabinet sanction for BSMR by ${formatDate(c.resolveBy, "month")}`)}` : ""}</p>`;
    },
    render(el) {
      const t0 = 2025, t1 = NEM.aimYear + 2;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const ticks = []; for (let y = t0 + 1; y <= t1; y += 2) if (Math.abs(y - yearOf(cut)) > 1.3) ticks.push(y);
      const steps = (nem?.evidence || []).map((ev) => { const i = rIdx(ev.rung); return `<span class="bo-pm is-first" style="left:${pos(ev.date)}" ${tip(`${formatDate(ev.date)}: ${ev.detail}`)} tabindex="0">${isDoneRung(i) ? mark("done", RUNGS[i]) : mark("said", RUNGS[i])}</span>`; }).join("");
      el.innerHTML = `<div class="bo-pl en-smr" style="--today:${pos(cut)}">
        <div class="bo-pl-axis" aria-hidden="true"><span></span><div>${ticks.map((y) => `<i style="left:${pos(`${y}-01-01`)}">${y}</i>`).join("")}<b style="left:${pos(cut)}">today</b></div></div>
        <div class="bo-pl-row"><p class="bo-pl-name">Steps so far<span>${nemSanctioned ? "sanctioned" : "cleared; no sanction yet"}</span></p><div class="bo-pl-track">${steps}</div></div>
        <div class="bo-pl-row"><p class="bo-pl-name">If sanctioned today<span>${formatDate(winA, "month")}–${formatDate(winB, "month").replace(/^\w+ /, "")}</span></p><div class="bo-pl-track"><span class="en-window" style="left:${pos(winA)};width:calc(${pos(winB)} - ${pos(winA)})" ${tip(`DAE: built ${NEM.months[0]} to ${NEM.months[1]} months after sanction. From today: ${formatDate(winA, "month")} to ${formatDate(winB, "month")}`)} tabindex="0"></span></div></div>
        <div class="bo-pl-row"><p class="bo-pl-name">The aim<span>${NEM.aimUnits} operating by ${NEM.aimYear}</span></p><div class="bo-pl-track"><span class="bo-pm is-first" style="left:${pos(`${NEM.aimYear}-12-31`)}" ${tip(`Aim: at least ${NEM.aimUnits} small reactors operating by ${NEM.aimYear} (DAE, Rajya Sabha, 4 Dec 2025)`)} tabindex="0">${mark("said", "Aim")}</span></div></div>
      </div><p class="bo-note">Grey band: the tracker's what-if, DAE's 60 to 72 months counted from today. Hollow: said. Solid: a clearance on record.</p>`;
    },
    howCounted: "<p>DAE told the Rajya Sabha on 4 December 2025 that small reactors take “60 to 72 months after receipt of administrative and financial sanctions”, and set the aim of at least five operating by 2033. The grey band counts that time from the research cut, as if the Cabinet sanctioned BSMR that day; it is the tracker's what-if; the forecasts are the calls on the Outlook page. Clearances count as filings (done); the mission's announcement and site choices count as said. A Cabinet sanction would count as money.</p>",
    evidence() {
      const rows = (nem?.evidence || []).map((ev) => [formatDate(ev.date), RUNGS[rIdx(ev.rung)] || ev.rung, ev.detail, src(ev.sourceIds)]);
      const t = trackMap.get("nem-smr");
      (t?.parameters || []).forEach((p) => rows.push(["Parameter", p.label, p.value, src(p.sourceIds)]));
      return { columns: ["Date", "Rung or item", "Record", "Sources"], rows, sourceIds: uniq([...NEM.sourceIds, ...(nem ? allIds([nem]) : []), ...(t?.sourceIds || []), ...(t?.parameters || []).flatMap((p) => p.sourceIds || [])]) };
    },
  });

  /* 7 What to watch ------------------------------------------------------------------------ */
  const horizon = "2029-12-31";
  const mahi1 = reactors.find((r) => r.id === "mahi-banswara-1");
  const isOfficial = (ids) => (ids || []).some((id) => sourceMap.get(id)?.class === "primary-official");
  const fromEvidence = (entId, date, find, when, precision, label, head) => { const e = byId.get(entId); const ev = e?.evidence.find((x) => x.date === date && (x.detail || "").includes(find)); return ev ? { date: when, precision, label, head, sourceIds: ev.sourceIds || [], record: ev.detail } : null; };
  const pourExp = mahi1 && !(mahi1.milestones || {})["First pour"] ? (mahi1.futureExpected || []).find((f) => f.stage === "First pour") : null;
  const budget = (data.watch || []).find((w) => w.id === "watch-budget-2027");
  const WATCH = [
    { name: "Mahi Banswara", call: "mahi-epc", callWords: "contract awarded", marks: [pourExp && { date: pourExp.currentExpectedDate, precision: pourExp.currentExpectedPrecision, label: "first concrete", head: "first concrete at Mahi Banswara", sourceIds: pourExp.expectedHistory?.at(-1)?.sourceIds || [], record: pourExp.currentExpectedNote }] },
    { name: "NLC–NPCIL", marks: [fromEvidence("nlc", "2026-11-25", "FY 2026-27", "2027-03-31", "fy", "joint venture formed", "NLC India's joint venture with NPCIL")] },
    { name: "BSMR", call: "bsmr-sanction", callWords: "Cabinet sanction", marks: [budget && { date: budget.nextCheck, precision: "day", label: "budget", neutral: true, sourceIds: budget.sourceIds || [], record: budget.condition }] },
    { name: "Bharat Small Reactors", call: "bsr-agreement", callWords: "agreement with a user", marks: [] },
    { name: "Tata Power", marks: [fromEvidence("tata-power", "2026-07-28", "early 2028", "2028-03-31", "early", "construction starts", "Tata Power's construction start")] },
    { name: "Uranium", marks: [(() => { const e = events.get("evt-2026-03-02-cameco"); return e && { date: "2027-01-01", precision: "from", label: "Cameco deliveries begin", sourceIds: e.sourceIds || [], record: e.detail }; })()] },
    { name: "Private licence", call: "private-consent", callWords: "AERB consent (siting or later) for a private reactor", marks: [] },
    { name: "Private concrete", call: "private-first-pour", callWords: "first concrete by a private company", marks: [] },
    { name: "Non-Russian design", call: "non-russian-first-pour", callWords: "first concrete", marks: [] },
  ].map((w) => ({ ...w, c: w.call ? calls.get(w.call) : null, marks: w.marks.filter(Boolean).filter((m) => m.date > cut && m.date <= horizon) })).filter((w) => w.marks.length || w.c);
  const whenText = (m) => (m.precision === "early" ? `early ${m.date.slice(0, 4)}` : m.precision === "from" ? `from ${m.date.slice(0, 4)}` : formatDate(m.date, m.precision === "fy" ? "month" : m.precision));
  const dated = WATCH.flatMap((w) => w.marks.filter((m) => !m.neutral && m.head && !["from", "early", "year"].includes(m.precision)).map((m) => ({ w, m }))).sort((a, b) => a.m.date.localeCompare(b.m.date));
  S.register({
    id: "en-watch", page: "entrants", n: 7, wide: true,
    question: "What should happen next, and when?",
    headline() {
      const a = dated[0];
      return a ? `First up: ${a.m.head}, ${a.m.precision === "fy" ? `targeted by the end of ${formatDate(a.m.date, "fy")}` : `expected ${whenText(a.m)}`}` : `No dated step for a new builder falls due by the end of ${horizon.slice(0, 4)}`;
    },
    dek() {
      const c = calls.get("private-first-pour");
      return c ? callSays(c, `first concrete by a private company by the end of ${c.resolveBy.slice(0, 4)}`) : "";
    },
    body() {
      return "<p>Hollow marks are expected dates; a dotted ring and italics mean only the press has reported it. Grey marks are dates that are neither, such as the budget, and each call's deadline. On the right is a probability that the event happens by that deadline.</p><p class=\"bo-closer\">These are the dates that would change this page's answer. Every call, its test and how it will be scored is on the <a href=\"outlook.html\">Outlook page</a>.</p>";
    },
    render(el) {
      const t0 = yearOf(cut) - 0.04, t1 = yearOf(horizon) + 0.02;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const years = []; for (let y = Number(cut.slice(0, 4)) + 1; y <= Number(horizon.slice(0, 4)); y++) years.push(`${y}-01-01`);
      const anyDraft = WATCH.some((w) => w.c && w.c.curatorApproved !== true);
      el.innerHTML = `<div class="bo-next en-watch">
        <div class="bo-next-axis" aria-hidden="true"><span></span><div>${years.map((d) => `<i style="left:${pos(d)}">${d.slice(0, 4)}</i>`).join("")}</div><p>${anyDraft ? "Call" : "Dr. Sen's call"}</p></div>
        ${WATCH.map((w) => {
          let lastX = -1, up = false;
          const ms = [...w.marks].sort((a, b) => a.date.localeCompare(b.date)).map((m) => { const x = parseFloat(pos(m.date)); up = lastX >= 0 && x - lastX < 22 ? !up : false; lastX = x; const off = isOfficial(m.sourceIds); return `<span class="bo-nm${up ? " is-up" : ""}${m.neutral ? "" : off ? "" : " is-reported"}" style="left:${pos(m.date)}" tabindex="0" ${tip(`${w.name} · ${m.label}: ${whenText(m)}${m.neutral ? "" : ` (${off ? "official document" : "press report"})`}. ${m.record || ""}`)}>${m.neutral ? mark("neutral", m.label) : mark("said", `${off ? "Official" : "Reported"} expected date`)}<em>${esc(m.label)}</em></span>`; });
          if (w.c) ms.push(`<span class="bo-nm en-deadline" style="left:${pos(w.c.resolveBy)}" tabindex="0" ${tip(`Call deadline: ${formatDate(w.c.resolveBy)}. ${w.c.statement}`)}>${mark("neutral", "Call deadline")}</span>`);
          const her = w.c ? `<a class="bo-her" href="outlook.html#${esc(w.c.id)}" title="${esc(w.c.statement)}"><span class="bo-prob" style="--p:${prob(w.c.id)}%"><i></i><b>${prob(w.c.id)}%</b></span><span>${esc(w.callWords)} by ${esc(formatDate(w.c.resolveBy, "month"))}</span></a>` : "<span></span>";
          return `<div class="bo-next-row"><p class="bo-pl-name">${esc(w.name)}</p><div class="bo-next-track">${ms.join("")}</div>${her}</div>`;
        }).join("")}
        ${anyDraft ? "" : ""}
      </div>`;
    },
    howCounted: "<p>Expected dates for new builders and fuel deals between the research cut and the end of 2029, each from a dated record: Mahi Banswara's first concrete from the unit record; NLC's joint venture from its target of the end of FY 2026-27; Tata Power's construction start from its chief executive's “early 2028”; Cameco's first deliveries from the contract's 2027 start. A date counts as official when its record cites a government or company document, and as a press report otherwise. The budget date is the day the tracker next looks for mission money. Each call is settled by a named public document; the Outlook page has the tests.</p>",
    evidence() {
      const rows = [];
      WATCH.forEach((w) => { w.marks.forEach((m) => rows.push([w.name, m.label, whenText(m), m.neutral ? "Scheduled check" : isOfficial(m.sourceIds) ? "Official document" : "Press report", src(m.sourceIds)])); if (w.c) rows.push([w.name, `Call: ${w.c.statement}`, `${prob(w.c.id)}% by ${formatDate(w.c.resolveBy)}`, w.c.curatorApproved === true ? "Dr. Sen's call" : "Call", src(w.c.sourceIds)]); });
      return { columns: ["Subject", "What", "When", "Kind", "Source"], rows, sourceIds: uniq(WATCH.flatMap((w) => [...w.marks.flatMap((m) => m.sourceIds || []), ...(w.c?.sourceIds || [])])) };
    },
  });

  /* Figures the page answer may quote as {name} ------------------------------------------------ */
  const firstDated = dated[0];
  const mahiCall = calls.get("mahi-epc");
  S.facts = Object.assign(S.facts || {}, {
    entrantsTotal: String(ents.length),
    entrantsPastFigure: `${pastB.length} of ${builders.length}`,
    entrantsBuildersText: `would-be builders besides NPCIL ${pastB.length === 1 ? "has" : "have"} got past talk and paper${pastB.length ? `: ${pastB.map(builderDesc).join("; ")}` : ""}.`,
    entrantsBuildersSentence: pastB.length === 1 ? `Only one would-be builder besides NPCIL, ${shortName(pastB[0])}${npcilShare(pastB[0]) ? ` (${npcilShare(pastB[0])}% NPCIL)` : ""}, has got past talk and paper.` : pastB.length ? `Only ${say(pastB.length)} of ${builders.length} would-be builders besides NPCIL have got past talk and paper.` : `None of the ${builders.length} would-be builders besides NPCIL has got past talk and paper.`,
    entrantsPrivateSentence: privDone.length ? `Among private companies, ${list(privDone.map((e) => `${shortName(e)} (${RUNGS[furthest(e)]})`))} ${has(privDone.length)} got past paper.` : "No private company has filed, committed money or started work.",
    entrantsPrivateFigure: `${privDone.length} of ${priv.length}`,
    // Aliases for the answer merged before the review; remove once drafts/entrants-answer.json is merged.
    entrantsNpcilLine: pastB.length ? `${pastB.length === 1 ? "It is" : "They are"} ${pastB.map(builderDesc).join("; ")}.` : "",
    entrantsPrivateFurthest: privMax >= 0 ? RUNGS[privMax] : "nothing",
    entrantsPrivateText: privDone.length ? `private companies have got past paper: ${privDone.map((e) => `${shortName(e)}, ${DONE_WORDS[RUNGS[furthest(e)]]}`).join("; ")}.` : `private companies have filed with a regulator, committed money or started work. The furthest any has got is ${privMax >= 0 ? RUNGS[privMax].toLowerCase() : "nothing"}${privMax === rIdx("paper") ? ": NDAs, new companies and state MoUs" : ""}.`,
    entrantsMouMw: bigMou ? num(bigMou.mw) : "—",
    entrantsMouPhrase: bigMou ? bigMou.phrase : "state MoUs",
    entrantsSiteLine: `${siteMw ? `Work on site covers ${num(siteMw)} MWe gross: excavation for ${siteUnits} by ASHVINI (${npcilShare(ash) || "part-owned by"}${npcilShare(ash) ? "% NPCIL" : " NPCIL"}), ${mahiPoured ? "with concrete poured" : "with no concrete yet"}.` : "No new builder has work on site with a megawatt figure."}${privSteel.length ? ` ${privSteelText}.` : ""}`,
    entrantsForeignBuilder: buildsHere.length === 1 ? buildsHere[0].name : buildsHere.length ? `${buildsHere.length} countries` : "None",
    entrantsForeignLine: `${buildsHere.length === 1 ? `is the only foreign partner whose reactors are being built in India${byNpcil ? ", by NPCIL" : ""}.` : buildsHere.length ? `have reactors being built in India${byNpcil ? ", by NPCIL" : ""}.` : "foreign vendor has reactors being built in India."} ${talkOnly.length ? `${list(talkOnly.map((p) => p.adj))} reactor plans have only MoUs and talks.` : ""} ${fuelDoneOther.length ? `${list(fuelDoneOther.map((p) => p.name))} ${has(fuelDoneOther.length)} uranium contracts or deliveries on record.` : ""}`.replace(/\s+/g, " ").trim(),
    entrantsFirstTestDate: mahiCall ? formatDate(mahiCall.resolveBy, "month") : firstDated ? whenText(firstDated.m) : "None due",
    entrantsFirstTestText: mahiCall ? `is the deadline for the biggest near-term test: ASHVINI awarding the main reactor (“nuclear-island”) contract at Mahi Banswara. ${mahiCall.curatorApproved === true ? `Dr. Sen gives it ${prob("mahi-epc")}%.` : `The tracker puts ${prob("mahi-epc")}% on it.`}${pourExp ? ` First concrete is expected ${formatDate(pourExp.currentExpectedDate, pourExp.currentExpectedPrecision)} (press).` : ""}` : (firstDated ? `First up: ${firstDated.m.head}.` : "No dated tests fall due before 2030."),
  });

  // The one picture to remember: megawatts named in one day's MoUs against megawatts with work on site.
  S.heroes = Object.assign(S.heroes || {}, {
    entrants() {
      if (!bigMou) return "";
      const max = Math.max(bigMou.mw, siteMw, 1), w = (mw) => `calc((100% - 5.6rem) * ${(mw / max).toFixed(4)})`;
      const label = (text, t) => `<p><button type="button" class="bo-tipbtn" ${tip(t)}>${esc(text)}</button></p>`;
      const rows = [
        `<div class="hero-row">${label("MoUs", `${bigMou.label}: ${bigMou.ev.detail}`)}<div><span class="hero-bar is-said" style="width:${w(bigMou.mw)}"></span><b>${num(bigMou.mw)} MW</b></div></div>`,
        `<div class="hero-row">${label("On site", siteMw ? `ASHVINI, ${siteUnits}: ${ashSteel.detail} Units 1–${mahi.length} together are ${num(mahiMw)} MWe; only these have work on record.` : "No new builder's work on site has a megawatt figure on record.")}<div>${siteMw ? `<span class="hero-bar is-done" style="width:${w(siteMw)}"></span>` : ""}<b>${num(siteMw)} MWe</b></div></div>`,
        `<div class="hero-row">${label("Private, on site", privSteel.length ? privSteelText : "No private company has work on site on record.")}<div><b>${privSteel.length ? esc(list(privSteel.map(shortName))) : "none"}</b></div></div>`,
      ];
      return `<figure class="nw-hero en-hero" aria-labelledby="hero-h"><h2 id="hero-h">MoUs signed in one day: ${num(bigMou.mw)} MW.<br />Work on site: ${num(siteMw)} MWe.</h2>
        <p class="nw-hero-sub">${esc(bigMou.phrase)}, against new builders' work on site: excavation for ${esc(siteUnits)} by ASHVINI${esc(ownerNote(ash))}. MoUs give megawatts without saying gross or net; units are rated in MWe gross. <a href="#en-scale">Every figure, in section 2</a></p>
        <div class="hero-bars">${rows.join("")}</div></figure>`;
    },
  });

  // Preview answer until it is merged into data/pages.json.
  S.pageMeta = Object.assign(S.pageMeta || {}, {
    entrants: { title: "Entrants", href: "entrants.html", question: "Who besides NPCIL is really building, and how far have they got?" },
  });
})();
