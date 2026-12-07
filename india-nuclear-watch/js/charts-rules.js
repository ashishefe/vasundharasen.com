/* Rules page: "Can anyone besides the state build a reactor yet?"
   The law has its own ladder: Bill → Act → in force → Rules → Regulations → first licence → AERB consents
   → first concrete. A Gazette notification is the "done" event; drafts, consultations and statements are "said".
   Each step flips to done when an event matching it is added to data/events.json (see STEPS below).
   Headlines are computed from the data; judgement speaks in the tracker's voice until the curator approves it. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, esc, formatDate, sourceLinks, uniq, sourceMap, trackMap } = G;
  const { cut, yearOf, say, Say, mark } = S;

  const events = data.events || [];
  const evById = new Map(events.map((e) => [e.id, e]));
  const ev = (id) => evById.get(id) || null;
  const calls = new Map((data.calls || []).map((c) => [c.id, c]));
  const prob = (id) => calls.get(id)?.history?.at(-1)?.probability;
  const src = (ids) => ({ html: sourceLinks(ids || []) });
  const tip = (text) => `data-tip="${esc(text)}"`;
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const DAY = 86400000;
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
  const half = (x) => { const r = S.roundHalf(x); return Number.isInteger(r) ? String(r) : `${Math.floor(r)}½`; };
  const months = (d) => { const r = S.roundHalf(d / 30.4375); return r < 1 ? `${d} day${d === 1 ? "" : "s"}` : `${half(d / 30.4375)} month${r === 1 ? "" : "s"}`; };
  const isOfficial = (e) => (e?.sourceIds || []).some((id) => sourceMap.get(id)?.class === "primary-official");
  const when = (e) => e.displayDate || formatDate(e.date);
  const param = (trackId, label) => (trackMap.get(trackId)?.parameters || []).find((p) => p.label === label && !p.heldBack) || null;
  const watchItem = (id) => (data.watch || []).find((w) => w.id === id) || null;
  // The first event on a track whose title matches `re` (and not `not`): how a step becomes "done".
  const findEvent = (trackId, re, not) => events.filter((e) => e.trackId === trackId && re.test(e.title || "") && !(not && not.test(e.title || ""))).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
  // Until the curator approves a call, its probability is a draft and must say so.
  const callSays = (c, what) => (c.curatorApproved === true ? `Dr. Sen gives <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> to ${what}.` : `The tracker puts <a href="outlook.html#${esc(c.id)}">${prob(c.id)}%</a> on ${what}.`);
  const draftTag = "";

  /* The ladder ---------------------------------------------------------------------------- */
  const E = {
    introduced: ev("evt-2025-12-15-shanti-introduced"), passed: ev("evt-2025-12-18-shanti-passed"), assent: ev("evt-2025-12-20-shanti-assent"),
    minJan: ev("evt-2026-01-25-rules-coming-months"), minMay: ev("evt-2026-05-13-shanti-rules-statement"), noLicences: ev("evt-2026-07-23-no-private-licences"),
    drafts: ev("evt-2026-08-14-shanti-drafts"), closed: ev("evt-2026-09-04-shanti-draft-consultation"),
    rsFdi: ev("evt-2026-03-19-rs-fdi"), aecFdi: ev("evt-2026-04-17-aec-fdi"), session: ev("evt-2026-12-04-session-dates"),
    scNotice: ev("evt-2026-08-17-sc-limited-notice"),
  };
  // A call scored "right" also counts as the step's done record (for steps with no event detector).
  const callDone = (id) => { const c = calls.get(id); return c && c.outcome === "right" ? { id: `call-${id}`, date: c.outcomeDate || c.resolvedOn || c.outcomeEditionId || cut, title: c.statement, detail: `Call settled: ${c.test || ""}`, sourceIds: c.outcomeSourceIds || c.sourceIds || [] } : null; };
  const STEPS = [
    { key: "bill", label: "Bill introduced", short: "the Bill", who: ["Parliament"], done: E.introduced },
    { key: "passed", label: "Passed by both Houses", short: "its passage", who: ["Parliament"], done: E.passed },
    { key: "act", label: "Assent and Gazette: the Act", short: "the Act", who: ["President"], done: E.assent, sourceIds: ["src-shanti-gazette"] },
    { key: "start", label: "Start date notified", law: "s.1(2)", short: "the start date", who: ["DAE"], done: findEvent("nuclear-shanti", /commencement|in force/i, /\bno\b|\bnot\b/i) || callDone("shanti-commencement"), none: "No notification located", callId: "shanti-commencement", sourceIds: watchItem("watch-shanti-commencement")?.sourceIds },
    { key: "rules", label: "Final Rules notified", law: "s.84", short: "the final Rules", who: ["DAE"], done: findEvent("shanti-rules", /final[^.]*Rules/i, /\bno\b|draft/i) || callDone("shanti-rules"), said: [E.drafts, E.closed], callId: "shanti-rules" },
    { key: "regs", label: "Final Regulations notified", law: "s.85", short: "the final Regulations", who: ["AERB"], done: findEvent("shanti-rules", /final[^.]*Regulations/i, /\bno\b|draft/i), said: [E.drafts, E.closed] },
    { key: "licence", label: "First licence to a company not owned by government", short: "a private licence", who: ["DAE"], done: findEvent("shanti-rules", /licen[cs]e[^.]*(granted|issued)/i, /\bno\b/i), noteEvents: [E.noLicences] },
    { key: "consent", label: "AERB design approval and siting consent", short: "an AERB consent", who: ["AERB"], callId: "private-consent", done: callDone("private-consent") },
    { key: "pour", label: "First concrete for a private reactor", short: "first concrete", who: ["The company"], callId: "private-first-pour", done: callDone("private-first-pour") },
  ].map((s) => ({ ...s, said: (s.said || []).filter(Boolean), noteEvents: (s.noteEvents || []).filter(Boolean) }))
    .map((s) => ({ ...s, status: s.done ? "done" : s.said.length ? "said" : "none" }));
  const step = (k) => STEPS.find((s) => s.key === k);
  const doneSteps = STEPS.filter((s) => s.status === "done");
  const lastDone = doneSteps.at(-1);
  const actDate = (E.assent || lastDone?.done || {}).date || cut;
  const sinceAct = days(actDate, cut);
  const billDays = E.introduced && E.assent ? days(E.introduced.date, E.assent.date) : null;
  const stepIds = (s) => uniq([...(s.sourceIds || []), ...(s.done?.sourceIds || []), ...s.said.flatMap((e) => e.sourceIds || []), ...s.noteEvents.flatMap((e) => e.sourceIds || [])]);
  const gazetteDate = E.assent ? /Gazette.*? on (\d{1,2} \w{3} \d{4})/.exec(E.assent.detail || "")?.[1] || null : null;
  const startDone = () => step("start").done;
  // Plain words for the law in force today, read from the start-date step.
  const lawNow = () => (startDone() ? `The Act came into force on a date notified ${when(startDone())}` : "None of this applies until the Centre notifies the Act's start date; until then the Atomic Energy Act 1962 and the liability Act of 2010 appear to remain the law");

  /* 1 Who may build ------------------------------------------------------------------------- */
  const WHO_COLS = ["Central Government and bodies it wholly owns", "Other government companies (such as NTPC, ASHVINI)", "Indian private company", "Company incorporated abroad"];
  const WHO_ROWS = [
    { act: "Build, own and run a power reactor", law: "s.3(1), s.2(9)", cells: ["yes", "yes", "yes", "no"] },
    { act: "Make fuel, including enrichment up to a notified level", law: "s.3(2)(b)", cells: ["yes", "yes", "yes", "no"] },
    { act: "Enrich above that level", law: "s.3(5)(a)", cells: ["state", "if", "if", "no"] },
    { act: "Manage and reprocess spent fuel", law: "s.3(5)(b)", cells: ["state", "no", "no", "no"] },
    { act: "Make heavy water", law: "s.3(5)(c)", cells: ["state", "no", "no", "no"] },
    { act: "Mine uranium and thorium", law: "s.5(2)", cells: ["yes", "yes", "no", "no"] },
  ];
  const WHO_SHORT = ["Wholly owned", "Other govt cos", "Private", "Abroad"];
  const CELL = { yes: "Can apply for a licence", no: "No", state: "Only these bodies", if: "Only if notified" };
  S.register({
    id: "ru-who-may", page: "rules", n: 1, wide: true,
    question: "What did the law change, and for whom?",
    headline: "The 2025 Act would let Indian companies apply for a reactor licence",
    dek() { return "A company incorporated abroad could not hold one, and enrichment, spent fuel and heavy water would stay with the Central Government and bodies it wholly owns."; },
    body() {
      const a = trackMap.get("ashvini-mahi");
      return `<p>A licence would still depend on DAE finding the company capable, in money, management and skills, for the plant's whole life (s.7(1)), and none may go to a company controlled by entities hostile to national security (s.7(4)). ${lawNow()}.${a ? " ASHVINI, the NPCIL–NTPC joint venture that began excavation at Mahi Banswara in March 2026, is owned by two government companies." : ""} <a href="entrants.html">The Entrants page</a> covers which companies are moving.</p>`;
    },
    render(el) {
      el.innerHTML = `<table class="ru-may"><caption class="visually-hidden">Who may do what under the SHANTI Act's text, once in force</caption>
        <thead><tr><th scope="col">Under the Act's text${startDone() ? "" : ", once in force"}</th>${WHO_COLS.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${WHO_ROWS.map((r) => `<tr><th scope="row">${esc(r.act)}<span>${esc(r.law)}</span></th>${r.cells.map((c, i) => `<td class="ru-may-${c}" data-label="${esc(WHO_SHORT[i])}"><span ${tip(`${WHO_COLS[i]} · ${r.act}: ${CELL[c].toLowerCase()} (${r.law})`)}>${esc(CELL[c])}</span></td>`).join("")}</tr>`).join("")}</tbody></table>`;
    },
    howCounted: "<p>Read from the text of the SHANTI Act 2025 (Act No. 39 of 2025) as published in the Gazette. Section 3(1) lists who may apply for a licence: government departments and bodies, government companies, “any other company” and joint ventures among them; section 2(9) says a company “does not include a company incorporated outside India”. Applying is not the same as being granted: section 7(1) ties a licence to financial, technical and management capability, and section 7(4) bars companies controlled by entities “inimical to defence and national security”. Section 3(5) reserves enrichment (“unless otherwise notified”), spent-fuel management and heavy water to the Central Government or bodies it <i>wholly</i> owns, which leaves out government companies with other shareholders, such as NTPC and the NPCIL–NTPC joint venture ASHVINI. Section 3(2)(b) makes enrichment up to a notified threshold licensable. Section 5(2) keeps mining with the Government, government companies and government-controlled corporations. Foreign shareholding in an Indian company is a separate question, left to FDI policy (section 4 on this page).</p>",
    evidence() {
      const rows = WHO_ROWS.map((r) => [r.act, ...r.cells.map((c) => CELL[c]), r.law, src(["src-shanti-gazette"])]);
      const extra = ["Who may hold a licence", "Reserved to the State"].map((l) => param("nuclear-shanti", l)).filter(Boolean);
      return { columns: ["Activity", ...WHO_COLS, "Section", "Source"], rows, sourceIds: uniq(["src-shanti-gazette", "src-rs-q6-2026", ...extra.flatMap((p) => p.sourceIds || [])]) };
    },
  });

  /* 2 The ladder ---------------------------------------------------------------------------- */
  const statusText = (s) => {
    if (s.status === "done") return s.key === "act" && gazetteDate ? `Done: assent ${formatDate(s.done.date)}; Gazette ${gazetteDate}` : `Done ${when(s.done)}`;
    if (s.key === "rules" || s.key === "regs") return `Draft ${formatDate(E.drafts.date)}${E.closed ? `; comments closed ${formatDate(E.closed.date)}` : ""}`;
    if (s.key === "licence" && E.noLicences) return `None granted, DAE told the Rajya Sabha (${formatDate(E.noLicences.date, "month")}, press report); applications only after the Rules`;
    if (s.status === "said") return `Said ${when(s.said.at(-1))}`;
    return s.none || "Not started";
  };
  const stepTip = (s) => s.status === "done" ? `${s.done.title}: ${s.done.detail || ""}` : s.said.length ? s.said.map((e) => `${when(e)}: ${e.title}`).join(" · ") : s.noteEvents.length ? s.noteEvents.map((e) => `${when(e)}: ${e.title}`).join(" · ") : `${s.label}: ${s.none || "no public step yet"}`;
  S.register({
    id: "ru-ladder", page: "rules", n: 2, wide: true,
    question: "Which legal steps are done, and which are only promised?",
    headline() {
      const n = doneSteps.length, next = STEPS[n];
      if (n === STEPS.length) return "Every step is done: a private company has poured first concrete";
      if (!n) return `None of the ${say(STEPS.length)} steps is done`;
      const gaps = STEPS.slice(0, STEPS.indexOf(lastDone)).filter((s) => s.status !== "done");
      if (gaps.length) return `${Say(n)} of ${say(STEPS.length)} steps are done, but ${list(gaps.map((s) => s.short))} still ha${gaps.length === 1 ? "s" : "ve"} no record`;
      return `${Say(n)} of ${say(STEPS.length)} steps are done; ${next ? `nothing after ${lastDone.short} has been notified` : `the last was ${lastDone.short}`}`;
    },
    dek() {
      const sd = STEPS.filter((s) => s.status === "said").length, no = STEPS.filter((s) => s.status === "none").length;
      if (!sd && !no) return "";
      return `${sd ? `${Say(sd)} more exist${sd === 1 ? "s only as a draft" : " only as drafts"}` : "No other step exists even as a draft"}${no ? `, and ${say(no)} ha${no === 1 ? "s" : "ve"} no public step yet` : ""}.`;
    },
    body() {
      const r = step("rules"), st = step("start");
      const reading = r.done ? (st.done ? "With the start date and final Rules both notified, the next test is whether DAE admits and decides a private application." : "The final Rules are out, but the Act's licensing sections have no notified start date yet.") : `Because DAE will take private applications only after the final Rules, they are the step a private applicant now waits for. ${st.done ? "The start date is already notified." : "The start date could come before them or with them."}`;
      return `<p>${E.noLicences && !step("licence").done ? "DAE told the Rajya Sabha in July 2026 that it will consider private applications only after the Rules are notified (reported by PTI). " : ""}${draftTag} ${reading}</p>`;
    },
    render(el) {
      const anyDraft = STEPS.some((s) => s.callId && calls.get(s.callId) && calls.get(s.callId).curatorApproved !== true);
      el.innerHTML = `<ol class="ru-ladder">${STEPS.map((s) => {
        const reported = s.status === "said" && !s.said.some(isOfficial);
        const c = s.callId && calls.get(s.callId);
        const kind = s.status === "none" ? "neutral" : s.status;
        return `<li class="ru-rung is-${s.status}${reported ? " is-reported" : ""}">
          <span class="ru-rung-mark" tabindex="0" role="button" ${tip(stepTip(s))}>${mark(kind, s.status === "done" ? "Done" : s.status === "said" ? (reported ? "Said, press report only" : "Said: draft or statement") : "No public step yet")}</span>
          <p class="ru-rung-name">${esc(s.label)}<span>${esc(s.who.join(", "))}${s.law ? ` · ${esc(s.law)}` : ""}</span></p>
          <p class="ru-rung-status">${esc(statusText(s))}</p>
          ${c && s.status !== "done" ? `<a class="bo-her" href="outlook.html#${esc(c.id)}" title="${esc(c.statement)}"><span class="bo-prob" style="--p:${prob(c.id)}%"><i></i><b>${prob(c.id)}%</b></span><span>by ${esc(formatDate(c.resolveBy, "month"))}</span></a>` : "<span></span>"}
        </li>`;
      }).join("")}</ol>
      <p class="bo-note">Solid: notified or otherwise on the record. Hollow: a draft or statement; a dotted ring means only the press reported it. Grey: no public step yet. On the right, the chance that the step happens by the date shown.</p>`;
    },
    howCounted: "<p>The ladder is the order the SHANTI Act and its draft Rules and Regulations set for a company that is not owned by government: the Act; its start date, which the Centre must notify (s.1(2)); the Rules DAE makes (s.84) and the Regulations AERB makes (s.85); a licence from DAE; AERB's design approval and stage-wise safety authorisation, of which siting comes first (draft Regulations 6–10); then first concrete. A step counts as done only on a dated record of the act itself: for law, a Gazette notification. The Bill's introduction and passage are drawn solid on the parliamentary record as reported by PRS Legislative Research and World Nuclear News; assent and Gazette publication rest on the Gazette text. Drafts, consultations and ministers' statements count as said. A step marked grey has no public step yet; for the licence step that includes DAE's reported statement that no private licence has been granted, which records that nothing has happened, so it is drawn grey. The tracker has searched for a start-date notification and found none; that is not proof that none exists.</p>",
    evidence() {
      const rows = STEPS.map((s) => [s.label, s.who.join(", "), s.law || "", s.status === "done" ? "Done" : s.status === "said" ? "Said" : "No public step yet", statusText(s), s.callId && calls.get(s.callId) ? `${prob(s.callId)}% by ${formatDate(calls.get(s.callId).resolveBy, "month")}` : "", src(stepIds(s))]);
      return { columns: ["Step", "Who acts", "Law", "Status", "Record", "Call", "Sources"], rows, sourceIds: uniq(STEPS.flatMap(stepIds)) };
    },
  });

  /* 3 How long ------------------------------------------------------------------------------ */
  const TL = [
    { label: "The Act", sub: "Parliament", items: [E.introduced, E.passed, E.assent], doneAll: true },
    { label: "Start date", noun: "the start date", sub: "DAE · s.1(2)", step: "start", items: [] },
    { label: "Rules", noun: "the final Rules", sub: "DAE · s.84", step: "rules", items: [E.minJan, E.minMay, E.noLicences, E.drafts, E.closed] },
    { label: "Regulations", noun: "the final Regulations", sub: "AERB · s.85", step: "regs", items: [E.drafts, E.closed] },
    { label: "Private licence", noun: "a private licence", sub: "DAE", step: "licence", items: [E.noLicences], neutral: [E.noLicences] },
    { label: "Foreign investment", noun: "a DPIIT press note on FDI", sub: "DPIIT", key: "fdi", items: [E.rsFdi, E.aecFdi] },
  ].map((r) => {
    const done = r.doneAll ? E.assent : r.step ? step(r.step).done : r.key === "fdi" ? findEvent("nuclear-fdi", /press note/i, /\bno\b/i) : null;
    const items = uniq([...r.items, done].filter(Boolean)).map((e) => ({ e, kind: r.doneAll || e === done ? "done" : (r.neutral || []).includes(e) ? "neutral" : "said" }));
    return { ...r, done, items };
  });
  const tlSaid = uniq(TL.flatMap((r) => r.items.filter((i) => i.kind === "said").map((i) => i.e)));
  const laterDone = TL.filter((r) => !r.doneAll && r.done);
  S.register({
    id: "ru-waiting", page: "rules", n: 3, wide: true,
    question: "How long has each step taken?",
    headline() {
      const r = step("rules");
      if (r.done) return `The final Rules came ${months(days(actDate, r.done.date))} after the Act`;
      return E.minJan ? `In ${formatDate(E.minJan.date, "month")} the minister was reported to expect the Rules “in the coming months”; ${months(days(E.minJan.date, cut))} on, there is no final text` : `${months(sinceAct)} after the Act, there are no final Rules`;
    },
    dek() {
      return `${billDays != null ? `Parliament took ${billDays} days from Bill to Act. ` : ""}${laterDone.length ? `Since then the record shows ${list(laterDone.map((r) => r.noun))}.` : `Since then the record holds ${say(tlSaid.length)} drafts, consultations and statements, and no notification.`}`;
    },
    body() {
      return "<p>Each row runs from the Act's assent to today. Hollow marks are drafts and statements; a dotted ring means only the press reported it. The grey line is time spent with nothing notified.</p>";
    },
    render(el) {
      const t0 = yearOf("2025-12-01"), t1 = Math.max(yearOf(cut) + 0.08, ...TL.flatMap((r) => r.items.map((i) => yearOf(i.e.date)))) + 0.02;
      const pos = (d) => `${((yearOf(d) - t0) / (t1 - t0)) * 100}%`;
      const ticks = []; for (let y = 2026; y <= Math.floor(t1); y++) for (const m of ["01", "04", "07", "10"]) { const d = `${y}-${m}-01`; if (yearOf(d) < t1 && Math.abs(yearOf(d) - yearOf(cut)) > 0.1) ticks.push(d); }
      el.innerHTML = `<div class="bo-pl ru-tl" style="--today:${pos(cut)}">
        <div class="bo-pl-axis" aria-hidden="true"><span></span><div>${ticks.map((d) => `<i style="left:${pos(d)}">${d.slice(5, 7) === "01" ? d.slice(0, 4) : formatDate(d, "month").slice(0, 3)}</i>`).join("")}<b style="left:${pos(cut)}">today</b></div><span></span></div>
        ${TL.map((r) => {
          const waitFrom = r.doneAll ? null : actDate, waitTo = r.done ? r.done.date : cut;
          const line = waitFrom ? `<span class="ru-tl-wait${r.done ? " is-closed" : ""}" style="left:${pos(waitFrom)};width:calc(${pos(waitTo)} - ${pos(waitFrom)})"></span>` : "";
          const marks = r.items.map(({ e, kind }) => { const rep = kind === "said" && !isOfficial(e); return `<span class="bo-pm${rep ? " is-reported" : ""}" style="left:${pos(e.date)}" tabindex="0" role="button" ${tip(`${when(e)}: ${e.title}${!isOfficial(e) ? " (press report)" : ""}`)}>${mark(kind, `${kind === "done" ? "Done" : kind === "said" ? "Said" : "Record"}: ${e.title}`)}</span>`; }).join("");
          const right = r.doneAll ? (billDays != null ? `${billDays} days, Bill to Act` : "Done") : r.done ? `${months(days(actDate, r.done.date))} after the Act` : `${months(sinceAct)}, not yet`;
          return `<div class="bo-pl-row"><p class="bo-pl-name">${esc(r.label)}<span>${esc(r.sub)}</span></p><div class="bo-pl-track">${line}${marks}</div><p class="bo-pl-slip">${esc(right)}</p></div>`;
        }).join("")}
      </div>`;
    },
    howCounted: "<p>Every dated record the tracker holds for each step, from the Bill's introduction on 15 Dec 2025 to the research cut. Waiting time runs from the Act's assent to the step's notification, or to today if it has none. Solid marks are the parliamentary record and Gazette publication. Hollow marks are drafts, consultations and statements by ministers or DAE; a dotted ring means the tracker holds only a press report of the statement. The minister's January and May remarks are each known from a single press report. On the licence row, the grey mark is DAE's reported statement that no private licence had been granted. Third-party comments on the drafts (industry, think tanks) are left out. Foreign investment is shown because the Act leaves it to FDI policy; a DPIIT press note would be its done mark.</p>",
    evidence() {
      const rows = TL.flatMap((r) => r.items.map(({ e, kind }) => [r.label, when(e), kind === "done" ? "Done" : kind === "neutral" ? `Record of no action (${isOfficial(e) ? "official" : "press"})` : isOfficial(e) ? "Said (official)" : "Said (press)", e.title, src(e.sourceIds)]));
      return { columns: ["Step", "Date", "Kind", "Record", "Sources"], rows, sourceIds: uniq(TL.flatMap((r) => r.items.flatMap(({ e }) => e.sourceIds || []))) };
    },
  });

  /* 4 What else is open -------------------------------------------------------------------- */
  const caps = param("shanti-liability", "Operator caps (thermal MW)");
  const capRange = caps ? (() => { const n = [...caps.value.matchAll(/₹([\d,]+) crore/g)].map((m) => Number(m[1].replace(/,/g, ""))); return n.length ? `₹${Math.min(...n).toLocaleString("en-IN")}–${Math.max(...n).toLocaleString("en-IN")} crore` : null; })() : null;
  const fdiDone = findEvent("nuclear-fdi", /press note/i, /\bno\b/i);
  const TERMS = [
    { key: "fdi", label: "Foreign investment", short: "foreign investment", who: ["DPIIT"], track: "nuclear-fdi", done: fdiDone, kind: "said",
      now: E.aecFdi ? `Barred under current FDI policy. An Atomic Energy Commission clearance of a proposal was announced on ${formatDate(E.aecFdi.date)}; it was then in inter-ministerial consultation.` : "Barred; no DPIIT press note.", settles: "A DPIIT press note" },
    { key: "tariff", label: "Tariffs for private plants", short: "tariffs", who: ["DAE"], track: "nuclear-tariff", kind: "said",
      now: "The Act would give tariff-setting to the Centre (s.37). The draft Rules leave the norms to a committee not yet formed (r.106).", settles: "Tariff norms notified" },
    { key: "fees", label: "Licence and safety fees", short: "fees", who: ["DAE", "AERB"], track: "shanti-rules", kind: "said",
      now: "“To be notified”. Neither draft gives amounts.", settles: "Fee notifications from DAE and AERB" },
    { key: "liability", label: "Liability", short: "liability", who: ["DAE"], track: "shanti-liability", kind: "neutral", done: startDone(), doneText: (d) => `The Act's caps${capRange ? ` of ${capRange}` : ""} apply from its start date, notified ${when(d)}.`,
      now: `Set today by the 2010 Act, which appears to apply until the new Act's start date, including its supplier clause s.17(b). The new Act's caps${capRange ? ` of ${capRange}` : ""} wait on that date.`, settles: "The Act's start date (DAE)" },
  ].map((t) => ({ ...t, status: t.done ? "done" : t.kind }));
  const courtNote = E.scNotice ? `A challenge to the liability sections is before the Supreme Court: limited notice ${formatDate(E.scNotice.date)}, no ruling on the merits.` : "";
  const openTerms = TERMS.filter((t) => t.status !== "done");
  const termIds = (t) => uniq([...(trackMap.get(t.track)?.sourceIds || []), ...(t.done?.sourceIds || [])]);
  S.register({
    id: "ru-open-terms", page: "rules", n: 4,
    question: "What else must be settled before a private plant makes sense?",
    headline() {
      return openTerms.length === TERMS.length ? `None of the ${say(TERMS.length)} money terms for a private plant is settled under the new law` : openTerms.length ? `${Say(openTerms.length)} of ${say(TERMS.length)} money terms for a private plant are not yet settled under the new law` : "Every money term for a private plant is settled under the new law";
    },
    dek() {
      const f = TERMS[0];
      return f.done ? `DPIIT opened foreign investment on ${formatDate(f.done.date)}.` : `Foreign investment is still barred${E.aecFdi ? "; a clearance announced in April 2026 has not become a DPIIT press note" : ""}.`;
    },
    body() {
      return `<p>Under the Act's text, a supplier would carry liability only if a contract says so (s.16). ${startDone() ? "With the start date notified, that rule replaces the 2010 Act's clause giving the operator recourse against a supplier of defective equipment." : "Until the start date, the 2010 Act's clause giving the operator recourse against a supplier of defective equipment appears to apply."} ${courtNote} Industry asked for clear tariff rules, a model power purchase agreement and an FDI policy when it commented on the drafts (Business Today, 23 Aug 2026).</p>`;
    },
    render(el) {
      el.innerHTML = `<div class="ru-terms">${TERMS.map((t) => `<div class="ru-term is-${t.status}">
          <p class="ru-term-name">${mark(t.status === "neutral" ? "neutral" : t.status, t.status === "done" ? "Done" : t.status === "said" ? "Said: draft or statement only" : "Waiting")}<b>${esc(t.label)}</b><span>${esc(t.who.join(", "))}</span></p>
          <p class="ru-term-now">${esc(t.done ? (t.doneText ? t.doneText(t.done) : `Done ${when(t.done)}: ${t.done.title}`) : t.now)}</p>
          ${t.done ? "" : `<p class="ru-term-settle">Settled by: ${esc(t.settles)}</p>`}
        </div>`).join("")}</div>`;
    },
    howCounted: "<p>Four terms a company would need fixed before it could price a plant: whether foreign shareholders may invest, how its power would be priced, what licensing and safety authorisation cost, and its liability. A term counts as settled under the new law when a notified rule in force fixes it: a DPIIT press note for foreign investment, notified tariff norms, notified fees, and for liability the Act's start date, which brings its caps into force. Some terms are already set under the old regime (foreign investment is barred; the 2010 Act governs liability); the card says so. Draft text counts as said; liability, which waits on the start date with no draft involved, is grey. The Act's text bars only companies incorporated abroad from holding a licence; how much of an Indian licensee foreigners may own is left to FDI policy.</p>",
    evidence() {
      const rows = TERMS.map((t) => [t.label, t.who.join(", "), t.status === "done" ? "Settled under the new law" : t.status === "said" ? "Said (draft or statement)" : "Waiting on the start date", t.done && t.doneText ? t.doneText(t.done) : t.now, t.settles, src(termIds(t))]);
      if (courtNote) rows.push(["Liability challenge", "Supreme Court", "Pending", courtNote, "A judgment on the merits", src(E.scNotice.sourceIds)]);
      return { columns: ["Term", "Who decides", "Status", "Where it stands", "What would settle it", "Sources"], rows, sourceIds: uniq(TERMS.flatMap(termIds)) };
    },
  });

  /* 5 Who decides --------------------------------------------------------------------------- */
  // Open steps a public body can take. Liability waits on the start date, so it is not counted twice;
  // AERB's consent needs a private application first; the Supreme Court case is shown beside, not counted.
  const PEND_LABEL = { start: "Start date notified (also brings the liability caps into force)", consent: "Design approval and siting consent, once a company applies" };
  const pending = [
    ...STEPS.filter((s) => s.status !== "done" && s.key !== "pour").map((s) => ({ label: PEND_LABEL[s.key] || s.label, who: s.who, status: s.status === "none" ? "neutral" : "said" })),
    ...openTerms.filter((t) => t.key !== "liability").map((t) => ({ label: t.label, who: t.who, status: t.status })),
  ];
  const shared = pending.filter((p) => p.who.length > 1);
  const byWho = [...pending.reduce((m, p) => { p.who.forEach((w) => { if (!m.has(w)) m.set(w, []); m.get(w).push(p); }); return m; }, new Map()).entries()]
    .map(([who, items]) => ({ who, items })).sort((a, b) => b.items.length - a.items.length || a.who.localeCompare(b.who));
  const WHO_NAMES = { DAE: "Department of Atomic Energy", AERB: "Atomic Energy Regulatory Board", DPIIT: "Department for Promotion of Industry and Internal Trade", "Supreme Court": "Supreme Court of India" };
  S.register({
    id: "ru-who-decides", page: "rules", n: 5,
    question: "Who holds the open decisions?",
    headline() {
      const top = byWho[0];
      if (!top) return "No open decision sits with a public body";
      if (top.items.length === pending.length) return pending.length === 1 ? `The one open decision sits with ${top.who}` : `${pending.length === 2 ? "Both" : `All ${say(pending.length)}`} open decisions sit with ${top.who}`;
      return `${Say(top.items.length)} of the ${say(pending.length)} open decisions sit with ${top.who}`;
    },
    dek() {
      const rest = byWho.slice(1).map((g) => `${g.who} ${say(g.items.length)}`);
      return `Open decisions are the ladder's open steps plus the money terms in section 4. ${rest.length ? `${list(rest)}${shared.length ? `; ${list(shared.map((p) => p.label.toLowerCase()))} sit${shared.length === 1 && !/s$/.test(shared[0].label) ? "s" : ""} with both, so the cards add to ${byWho.reduce((a, g) => a + g.items.length, 0)}` : ""}.` : ""}${courtNote ? " A court challenge to the liability sections is also pending." : ""}`;
    },
    body() {
      return "<p>Under the Act's text, AERB would become a statutory board whose members are picked on the advice of a committee the Atomic Energy Commission sets up (s.17(4)); the Supreme Court has asked the Union to clarify that section. Final Rules and Regulations must also be laid before both Houses of Parliament (s.86).</p>";
    },
    render(el) {
      el.innerHTML = `<div class="ru-who">${byWho.map((g) => `<div class="ru-who-card"><p class="ru-who-head"><b>${g.items.length}</b><span>${esc(g.who)}<i>${esc(WHO_NAMES[g.who] || "")}</i></span></p>
          <ul>${g.items.map((p) => `<li>${mark(p.status, p.status === "said" ? "Said: draft or statement only" : "No public step yet")}${esc(p.label)}</li>`).join("")}</ul></div>`).join("")}${courtNote ? `<div class="ru-who-card is-aside"><p class="ru-who-head"><b>·</b><span>Supreme Court<i>Pending case; nothing on the ladder waits on it</i></span></p><ul><li>${mark("neutral", "Pending")}Challenge to the liability sections, W.P.(C) 240/2026</li></ul></div>` : ""}</div>`;
    },
    howCounted: "<p>Every step on the ladder (section 2) that is not done, except first concrete, which is the company's own, plus every money term in section 4 that is still open. Liability is not counted separately: under the new law it waits on the start date, which is DAE's. Each step is assigned to the body the Act or the draft texts name: DAE as the Central Government for the start date, Rules, licences, tariffs and licence fees (s.1(2), s.6(1), s.37, s.84); AERB for Regulations, design approval, safety authorisation and its fees (s.6(2), s.85); DPIIT for FDI policy. AERB can act on a consent only once a company has a licence and applies. Fees sit with both DAE and AERB, so the cards add to one more than the steps. The Supreme Court case is shown beside the count: the Court need not act for any step to happen. Hollow: a draft or statement exists. Grey: no public step yet.</p>",
    evidence() {
      const rows = byWho.flatMap((g) => g.items.map((p) => [g.who, p.label, p.status === "said" ? "Said (draft or statement)" : "No public step yet"]));
      if (courtNote) rows.push(["Supreme Court (not counted)", "Challenge to the liability sections", courtNote]);
      return { columns: ["Who acts", "Open step", "Status"], rows, sourceIds: uniq(["src-shanti-gazette", "src-dae-draft-shanti-rules-2026", "src-dae-draft-shanti-regs-2026", "src-rs-q3041-2026", "src-sco-shanti", "src-livelaw-aug2026"]) };
    },
  });

  /* 6 After the Rules: the draft path ------------------------------------------------------- */
  const tlParam = param("shanti-rules", "Licence timelines (draft)");
  const licenceDays = Number(/Licence within (\d+) days/i.exec(tlParam?.value || "")?.[1]) || null;
  const valParam = param("shanti-rules", "Validity");
  const authYears = Number(/Safety authorisation (\d+) years/i.exec(valParam?.value || "")?.[1]) || null;
  const PATH = [
    { label: "In-principle approval", who: "DAE", law: "r.5", note: "Optional, before a site or design is chosen; can be revoked", clock: "" },
    { label: "Licence", who: "DAE", law: "r.32(3)", note: "One licence to build, own, run and decommission (r.3(1))", clock: licenceDays ? `Within ${licenceDays} days of admittance` : "" },
    { label: "Design approval", who: "AERB", law: "reg.6–7", note: "Needs the licence first; if AERB refuses, the licence can be cancelled (r.7)", clock: "No fixed deadline" },
    { label: "Siting authorisation", who: "AERB", law: "reg.9", note: "First of AERB's stage-wise authorisations", clock: "No fixed deadline" },
    { label: "Construction authorisation", who: "AERB", law: "reg.10", note: authYears ? `Valid ${authYears} years, never beyond the licence (reg.50)` : "", clock: "No fixed deadline" },
    { label: "First concrete", who: "The company", law: "", note: "", clock: "", end: true },
  ];
  S.register({
    id: "ru-path", page: "rules", n: 6, wide: true,
    question: "Once the Rules are out, what would a private applicant face?",
    headline() {
      return licenceDays ? `Under the draft Rules, DAE would decide a licence within ${licenceDays} days; AERB would have no fixed deadline` : "Under the drafts, AERB would have no fixed deadline for its approvals";
    },
    dek() { return "A licence would come before AERB looks at the design, and could be cancelled if the design then fails."; },
    body() {
      return "<p>A foreign design must be certified by the regulator of a “country of origin” and be operating somewhere (draft r.3(3)(a)). The draft defines a country of origin as one “self-reliant” in reactor design and supply chain “whose regulatory approvals are trusted globally”, and names none. One industry executive told Business Today this would push a foreign small modular reactor licence application to 2034–35. Takshashila asked DAE in September 2026 to separate AERB's design approval from DAE's licence. Both drafts may change before they are notified.</p>";
    },
    render(el) {
      el.innerHTML = `<ol class="ru-path">${PATH.map((p) => `<li class="${p.end ? "is-end" : ""}">
          <p class="ru-path-name">${mark(p.end ? "neutral" : "said", p.end ? "Not started" : "Said: in the draft texts")}<b>${esc(p.label)}</b></p>
          <p class="ru-path-who">${esc(p.who)}${p.law ? ` · ${esc(p.law)}` : ""}</p>
          ${p.clock ? `<p class="ru-path-clock${/No fixed/.test(p.clock) ? " is-open" : ""}">${esc(p.clock)}</p>` : ""}
          ${p.note ? `<p class="ru-path-note">${esc(p.note)}</p>` : ""}
        </li>`).join("")}</ol>
        <p class="bo-note">Hollow: the step as the 14 Aug 2026 drafts describe it. Before a licence, a foreign design must also be certified in a “country of origin”, as the draft defines it, and be operating somewhere (r.3(3)(a)).</p>`;
    },
    howCounted: "<p>The order and clocks come from the draft SHANTI Rules (DAE, under s.84) and draft SHANTI Regulations (AERB, under s.85), both published 14 Aug 2026. Rule 32(3) sets the licence clock from admittance of a complete application, “unless otherwise specified by notification”. Regulation 45 gives AERB's review an indicative timeframe only, so the tracker shows no fixed deadline. Regulation 6 makes a licence a precondition for seeking design approval; rule 7 lets DAE cancel the licence if design approval fails. Commissioning and operation authorisations come after first concrete and are not shown. Every step is draft text, so every mark is hollow.</p>",
    evidence() {
      const rows = PATH.map((p) => [p.label, p.who, p.law, p.clock, p.note]);
      [["Sequencing", "shanti-rules"], ["Foreign designs", "shanti-rules"], ["Licence timelines (draft)", "shanti-rules"], ["Validity", "shanti-rules"], ["In-principle approval", "shanti-rules"]].forEach(([l, t]) => { const p = param(t, l); if (p) rows.push([`Draft text: ${l}`, "", "", "", `${p.value}`]); });
      return { columns: ["Step", "Who", "Draft clause", "Clock", "Note"], rows, sourceIds: uniq(["src-dae-draft-shanti-rules-2026", "src-dae-draft-shanti-regs-2026", "src-takshashila-shanti", "src-bt-industry-concerns"]) };
    },
  });

  /* 7 What to watch ------------------------------------------------------------------------- */
  const WATCH_CALLS = ["shanti-commencement", "shanti-rules", "fdi-press-note", "sc-merits", "private-consent", "private-first-pour"].map((id) => calls.get(id)).filter((c) => c && !c.outcome && !STEPS.some((st) => st.callId === c.id && st.status === "done"))
    .sort((a, b) => a.resolveBy.localeCompare(b.resolveBy) || (prob(b.id) - prob(a.id)));
  // Short call names shared with the Entrants page; keep the two lists the same.
  const CALL_LABEL = { "shanti-commencement": "Start date for the Act notified", "shanti-rules": "Final SHANTI Rules notified", "fdi-press-note": "FDI opened by press note", "sc-merits": "Supreme Court rules on the merits", "private-consent": "AERB consent (siting or later) for a private reactor", "private-first-pour": "First concrete for a private reactor" };
  const CALL_IN_SENTENCE = { "shanti-commencement": "the start date for the Act", "shanti-rules": "the final SHANTI Rules" };
  const CALL_CLAUSE = { "fdi-press-note": "a DPIIT press note opens FDI", "sc-merits": "the Supreme Court rules on the merits", "private-consent": "AERB gives a private reactor a siting or later consent", "private-first-pour": "a private company pours first concrete" };
  const CALL_NOUN = { "shanti-commencement": "the start date", "shanti-rules": "final SHANTI Rules", "fdi-press-note": "an FDI press note", "sc-merits": "a Supreme Court ruling on the merits", "private-consent": "a private AERB consent", "private-first-pour": "private first concrete" };
  const callLabel = (c) => CALL_LABEL[c.id] || c.statement;
  const sessionDates = E.session ? /(\d{1,2})[–-](\d{1,2}) (\w+) (\d{4})/.exec(E.session.title + " " + (E.session.detail || "")) : null;
  const firstCalls = WATCH_CALLS.filter((c) => WATCH_CALLS[0] && c.resolveBy === WATCH_CALLS[0].resolveBy);
  const lastPour = WATCH_CALLS.find((c) => c.id === "private-first-pour") || null;
  S.register({
    id: "ru-watch", page: "rules", n: 7, wide: true,
    question: "What would change this answer, and when?",
    headline() {
      if (!firstCalls.length) return "No dated tests are set for the law";
      const notif = firstCalls.every((c) => CALL_IN_SENTENCE[c.id]);
      const plural = firstCalls.length > 1 || firstCalls[0].id === "shanti-rules";
      return notif ? `First to settle, by ${formatDate(firstCalls[0].resolveBy, "month")}: whether ${list(firstCalls.map((c) => CALL_IN_SENTENCE[c.id]))} ${plural ? "are" : "is"} notified` : `First to settle, by ${formatDate(firstCalls[0].resolveBy, "month")}: whether ${list(firstCalls.map((c) => CALL_CLAUSE[c.id] || (CALL_IN_SENTENCE[c.id] ? `${CALL_IN_SENTENCE[c.id]} ${c.id === "shanti-rules" ? "are" : "is"} notified` : c.statement)))}`;
    },
    dek() {
      if (!firstCalls.length) return "";
      const ps = uniq(firstCalls.map((c) => prob(c.id))), approved = firstCalls.every((c) => c.curatorApproved === true);
      const lead = approved ? "Dr. Sen gives" : "The tracker puts";
      const each = ps.length === 1 ? `${ps[0]}% on ${firstCalls.length > 1 ? "each" : "it"}` : firstCalls.map((c) => `${prob(c.id)}% on ${CALL_NOUN[c.id] || c.statement}`).join(" and ");
      return `${lead} ${each}${lastPour && !firstCalls.includes(lastPour) ? `, and ${prob(lastPour.id)}% on a private company pouring first concrete by the end of ${lastPour.resolveBy.slice(0, 4)}` : ""}.`;
    },
    body() {
      return `<p>${sessionDates ? `Parliament's winter session is reported for ${sessionDates[1]}–${sessionDates[2]} ${sessionDates[3]} ${sessionDates[4]} (one press report). ` : ""}Final Rules or Regulations, once notified, must be laid before both Houses (s.86). The law calls move together: the start-date call's note expects the start date to come with the final Rules, and the two private-company calls depend on both.</p>
        <p class="bo-closer">These are the dates that would change this page's answer. Every call, its test and how it will be scored is on the <a href="outlook.html">Outlook page</a>.</p>`;
    },
    render(el) {
      const end = WATCH_CALLS.length ? WATCH_CALLS.at(-1).resolveBy : `${Number(cut.slice(0, 4)) + 1}-12-31`;
      const t0 = yearOf(cut) - 0.05, t1 = yearOf(end) + 0.2;
      const pos = (d) => `${Math.max(0, ((yearOf(d) - t0) / (t1 - t0)) * 100)}%`;
      const years = []; for (let y = Number(cut.slice(0, 4)) + 1; y <= Number(end.slice(0, 4)); y++) years.push(`${y}-01-01`);
      const anyDraft = WATCH_CALLS.some((c) => c.curatorApproved !== true);
      const session = sessionDates ? (() => { const m = { December: "12" }[sessionDates[3]]; return m ? { a: `${sessionDates[4]}-${m}-${sessionDates[1].padStart(2, "0")}`, b: `${sessionDates[4]}-${m}-${sessionDates[2].padStart(2, "0")}` } : null; })() : null;
      el.innerHTML = `<div class="bo-next ru-watch">
        <div class="bo-next-axis" aria-hidden="true"><span></span><div>${years.map((d) => `<i style="left:${pos(d)}">${d.slice(0, 4)}</i>`).join("")}</div><p>${anyDraft ? "Call" : "Dr. Sen's call"}</p></div>
        ${session ? `<div class="bo-next-row"><p class="bo-pl-name">Parliament<span>winter session, reported</span></p><div class="bo-next-track"><span class="ru-session" style="left:${pos(session.a)}" tabindex="0" ${tip(`${E.session.title}. ${E.session.detail || ""}`)}>${mark("neutral", "Reported sitting")}<em>reported ${esc(sessionDates[1])}–${esc(sessionDates[2])} Dec</em></span></div><span></span></div>` : ""}
        ${WATCH_CALLS.map((c) => `<div class="bo-next-row"><p class="bo-pl-name">${esc(callLabel(c))}</p>
          <div class="bo-next-track"><span class="ru-by" style="left:${pos(cut)};width:calc(${pos(c.resolveBy)} - ${pos(cut)})"></span><span class="bo-nm" style="left:${pos(c.resolveBy)}" tabindex="0" ${tip(`${c.statement} Test: ${c.test}`)}>${mark("neutral", `Deadline of the call: ${formatDate(c.resolveBy, "month")}`)}</span></div>
          <a class="bo-her" href="outlook.html#${esc(c.id)}" title="${esc(c.statement)}"><span class="bo-prob" style="--p:${prob(c.id)}%"><i></i><b>${prob(c.id)}%</b></span><span>by ${esc(formatDate(c.resolveBy, "month"))}</span></a></div>`).join("")}
        ${anyDraft ? "" : ""}
      </div>`;
    },
    howCounted: "<p>Every call on the Outlook page that a change in nuclear law would settle: the four Law &amp; Regulation calls and the two New Entrants calls on a private company's first AERB consent and first concrete. Each bar runs from today to the call's deadline; the figure on the right is the probability that the event happens by then. Each call is settled by a named public document, given in its test. Parliament's winter-session dates rest on one press report (News24, 4 Dec 2026).</p>",
    evidence() {
      const rows = WATCH_CALLS.map((c) => [callLabel(c), c.statement, formatDate(c.resolveBy), `${prob(c.id)}%${c.curatorApproved === true ? "" : ""}`, c.test, src(c.sourceIds)]);
      const w = ["watch-shanti-commencement", "watch-shanti-rules", "watch-aerb-regs", "watch-nuclear-fdi", "watch-sc-shanti", "watch-winter-session"].map(watchItem).filter(Boolean);
      w.forEach((x) => rows.push(["Watch item", x.condition, `next check ${formatDate(x.nextCheck)}`, "", `Where it would appear: ${x.register}`, src(x.sourceIds)]));
      return { columns: ["Test", "Statement", "Deadline", "Probability", "How it is settled", "Sources"], rows, sourceIds: uniq([...WATCH_CALLS.flatMap((c) => c.sourceIds || []), ...w.flatMap((x) => x.sourceIds || []), ...(E.session?.sourceIds || [])]) };
    },
  });

  /* Facts for the page answer ---------------------------------------------------------------- */
  const rulesOpen = WATCH_CALLS.find((c) => c.id === "shanti-rules") || null;
  const missing = [!step("start").done && "start", !step("rules").done && "rules"].filter(Boolean);
  const stillMissing = missing.length === 2 ? "Neither a start date nor final Rules is notified." : missing[0] === "start" ? "The final Rules are notified, but the Act's start date is not." : missing[0] === "rules" ? "The Act's start date is notified, but the final Rules are not." : "The start date and the final Rules are both notified.";
  const licenceDone = step("licence").done;
  // Each dated record of a licence granted to a company not owned by government counts once.
  const licenceCount = events.filter((e) => e.trackId === "shanti-rules" && /licen[cs]e[^.]*(granted|issued)/i.test(e.title || "") && !/\bno\b/i.test(e.title || "")).length || (licenceDone ? 1 : 0);
  const assentMonth = E.assent ? formatDate(E.assent.date, "month").replace(/^(\w{3}) /, (m, x) => `${{ Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December" }[x]} `) : "";
  const answerLead = step("pour").done ? "Yes: a private company has poured first concrete." : licenceDone ? "On paper, yes: a private company holds a licence, but none has started building." : "Not yet.";
  S.facts = Object.assign(S.facts || {}, {
    rulesDone: String(doneSteps.length),
    rulesSteps: String(STEPS.length),
    rulesLastDone: lastDone ? `${lastDone.short}, ${when(lastDone.done)}` : "none yet",
    rulesSinceAct: half(sinceAct / 30.4375),
    rulesStillMissing: stillMissing,
    rulesAnswerLead: answerLead,
    rulesAnswerStatus: `${E.assent ? `Parliament passed the SHANTI Act in ${assentMonth}. ` : ""}${licenceDone ? `The first private licence came ${months(days(actDate, licenceDone.date))} after the Act.` : `${half(sinceAct / 30.4375)} months on, no private company holds a licence. ${stillMissing}`}`,
    rulesLicences: String(licenceCount),
    rulesLicenceText: licenceCount === 0 ? `private licences granted.${E.noLicences ? " DAE told Parliament it will consider applications only after the final Rules." : ""}` : licenceCount === 1 ? `private licence granted, on ${when(licenceDone)}.` : `private licences granted; the first on ${when(licenceDone)}.`,
    rulesOpenTerms: openTerms.length === TERMS.length ? `All ${TERMS.length}` : openTerms.length ? `${openTerms.length} of ${TERMS.length}` : `All ${TERMS.length}`,
    rulesOpenList: list(openTerms.map((t) => t.short)),
    rulesOpenText: openTerms.length ? `money term${openTerms.length === 1 ? "" : "s"} for a private plant not yet settled under the new law: ${list(openTerms.map((t) => t.short))}.` : "money terms for a private plant are all settled under the new law.",
    rulesCallP: rulesOpen ? `${prob(rulesOpen.id)}%` : lastPour ? `${prob(lastPour.id)}%` : "Settled",
    rulesCallText: rulesOpen ? `${rulesOpen.curatorApproved === true ? "Dr. Sen gives" : "The tracker puts"} ${prob(rulesOpen.id)}% on final Rules by ${formatDate(rulesOpen.resolveBy, "month")}${lastPour ? ` and ${prob(lastPour.id)}% on private first concrete by the end of ${lastPour.resolveBy.slice(0, 4)}` : ""}.`
      : lastPour ? `${lastPour.curatorApproved === true ? "Dr. Sen gives" : "The tracker puts"} ${prob(lastPour.id)}% on private first concrete by the end of ${lastPour.resolveBy.slice(0, 4)}.` : "Every law call on this page has been settled; the scores are on the Outlook page.",
  });

  /* The one picture: Parliament's five days against the wait since ------------------------- */
  S.heroes = Object.assign(S.heroes || {}, {
    rules() {
      if (!E.introduced || !E.assent) return "";
      const r = step("rules"), draftDays = E.drafts ? days(actDate, E.drafts.date) : null;
      const finalDays = r.done ? days(actDate, r.done.date) : sinceAct;
      const max = Math.max(finalDays, billDays, draftDays || 0) * 1.04, w = (d) => `max(3px, calc(${(d / max).toFixed(4)} * (100% - 8rem)))`; // leaves room for the label
      const rows = [
        `<div class="hero-row"><p>Bill to Act</p><div><button type="button" class="hero-bar is-done ru-hero-btn" style="width:${w(billDays)}" aria-label="Bill to Act: ${billDays} days" ${tip(`Introduced ${formatDate(E.introduced.date)}; assent ${formatDate(E.assent.date)}${gazetteDate ? `; Gazette ${gazetteDate}` : ""}`)}></button><b>${billDays} days</b></div></div>`,
        draftDays != null ? `<div class="hero-row"><p>Act to draft Rules</p><div><button type="button" class="hero-bar is-said ru-hero-btn" style="width:${w(draftDays)}" aria-label="Act to draft Rules: ${months(draftDays)}" ${tip(`Draft Rules and Regulations published ${formatDate(E.drafts.date)}`)}></button><b>${months(draftDays)}</b></div></div>` : "",
        `<div class="hero-row"><p>Act to final Rules</p><div><button type="button" class="hero-bar ${r.done ? "is-done" : "ru-hero-wait"} ru-hero-btn" style="width:${w(finalDays)}" aria-label="Act to final Rules: ${r.done ? months(finalDays) : `not yet, ${months(finalDays)}`}" ${tip(r.done ? `Final Rules notified ${when(r.done)}` : `No final Rules notified by ${formatDate(cut)}`)}></button><b>${r.done ? months(finalDays) : `${months(finalDays)}, not yet`}</b></div></div>`,
      ];
      return `<figure class="nw-hero ru-hero" aria-labelledby="hero-h"><h2 id="hero-h">Bill to Act: ${billDays} days.<br />Act to final Rules: ${r.done ? months(finalDays) : `not yet, ${months(finalDays)} on`}.</h2>
        <p class="nw-hero-sub">The SHANTI Act, from its introduction in the Lok Sabha to the Rules after which DAE says it will take private applications. <a href="#ru-waiting">Every dated step, in section 3</a></p>
        <div class="hero-bars">${rows.join("")}</div></figure>`;
    },
  });

  S.pageMeta = Object.assign(S.pageMeta || {}, {
    rules: { title: "Rules", href: "rules.html", question: "Can anyone besides the state build a reactor yet?" },
  });
})();
