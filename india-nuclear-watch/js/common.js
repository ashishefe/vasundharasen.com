// Shared helpers for India Nuclear Watch. The pages read one local generated bundle.
(function () {
  const data = window.NUCLEAR_WATCH;
  if (!data) {
    document.addEventListener("DOMContentLoaded", () => {
      const main = document.querySelector("#main");
      if (main) main.innerHTML = '<p class="noscript">The data bundle has not been generated. Run <code>python3 scripts/build_dashboard.py</code> from <code>india-nuclear-watch/</code>.</p>';
    });
    return;
  }

  const D = data.derived || {};
  const sourceMap = new Map((data.sources || []).map((s) => [s.id, s]));
  const trackMap = new Map((data.tracks || []).map((t) => [t.id, t]));
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uniq = (values) => [...new Set(values || [])];
  const num = (value, digits = 1) => {
    if (value === null || value === undefined || value === "") return "—";
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("en-GB", { maximumFractionDigits: digits }) : "—";
  };
  const percent = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? `${n}%` : "—";
  };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const formatDate = (value, precision = "day") => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
    if (!m) return value ? String(value) : "—";
    if (precision === "year") return m[1];
    if (precision === "fy") {
      const end = Number(m[1]);
      const start = Number(m[2]) <= 3 ? end - 1 : end;
      return `FY ${start}-${String(end).slice(-2)}`;
    }
    const monthYear = `${MONTHS[Number(m[2]) - 1].slice(0, 3)} ${m[1]}`;
    return precision === "month" ? monthYear : `${Number(m[3])} ${monthYear}`;
  };
  const formatDateTime = (value) => formatDate(value);
  const editionLabel = (edition) => {
    if (!edition) return "";
    const m = /^(\d{4})-(\d{2})/.exec(String(edition.id || ""));
    const month = m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : (edition.label || formatDate(edition.id, "month"));
    return edition.researchCut ? `${month} · research to ${formatDate(edition.researchCut)}` : (edition.label || month);
  };
  const stageOrder = ["Sanctioned", "First pour", "Fuel loading", "First criticality", "Grid synchronisation", "Commercial operation"];
  const rungOrder = ["Talk", "Paper", "Filing", "Money", "Steel"];
  const glossaryEntry = (term) => (data.site?.glossary || []).find((g) => String(g.term).toLowerCase() === term.toLowerCase());
  const glossaryDefinition = (term) => glossaryEntry(term)?.definition || "";
  const rungDefinition = (rung) => {
    const direct = glossaryDefinition(rung);
    if (direct) return direct;
    const ladder = glossaryDefinition("Evidence ladder");
    const markers = [...ladder.matchAll(/\b(Talk|Paper|Filing|Money|Steel)\s*\(/gi)];
    const index = markers.findIndex((m) => m[1].toLowerCase() === rung.toLowerCase());
    if (index < 0) return "";
    const marker = markers[index];
    return ladder.slice(marker.index + marker[0].length, markers[index + 1]?.index ?? ladder.length).trim().replace(/\)[,;.]?$/, "");
  };
  const slipText = (comparison) => {
    if ((comparison.expectedHistory || []).length === 1) return "one recorded forecast";
    return comparison.slippageText || (comparison.slippageMonths == null ? "Forecast comparison unavailable" : `${num(comparison.slippageMonths)} months`);
  };
  const summaryAnalysis = (track) => `<p class="analysis">${tag("Analysis")}${track.summaryApproved !== true ? "" : ""}${esc(track.summary || "")}</p>`;
  const pillarOrder = ["Fleet & Construction", "Law & Regulation", "New Entrants & SMRs", "Fuel & Supply Chain", "International"];
  const classKind = { "primary-official": "Official or company record", "secondary-press": "Press", analysis: "Analysis" };

  // Source chips resolve to the local ledger. The ledger contains the public URL.
  function sourceLinks(ids) {
    const sources = uniq(ids).map((id) => sourceMap.get(id)).filter(Boolean);
    if (!sources.length) return "";
    return `<span class="sources">${sources.map((s) => `<a href="method.html#source-${esc(s.id)}" title="${esc(s.title || s.id)}">${esc(s.publisher || s.id)}</a>`).join(" · ")}</span>`;
  }
  function sourceLink(s, label) {
    if (!s) return "";
    const text = label || s.publisher || s.id;
    const url = /^https?:\/\//i.test(s.url || "") ? s.url : "#";
    return `<a href="${esc(url)}" target="_blank" rel="noreferrer" title="${esc(`${s.title || s.id} · ${formatDate(s.date)}`)}">${esc(text)}</a>`;
  }
  function tag(text) { return text ? `<span class="tag">${esc(text)}</span>` : ""; }
  function downloadCsv(filename, headers, rows) {
    const cell = (value) => {
      let text = String(value ?? "");
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };
    const csv = [headers.map(cell).join(",")].concat(rows.map((row) => row.map(cell).join(","))).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function renderMasthead() {
    const edition = (data.editions || [])[0];
    const asOf = qs("#as-of");
    if (asOf && edition) {
      asOf.textContent = editionLabel(edition);
      asOf.dateTime = edition.id;
    }
    const generated = qs("#generated");
    if (generated) generated.textContent = D.generatedAt ? `${editionLabel(edition)}; built ${formatDate(String(D.generatedAt).slice(0, 10))}.` : editionLabel(edition);
    if (D.preview && !document.querySelector(".preview-bar")) {
      const bar = document.createElement("p");
      bar.className = "preview-bar";
      bar.textContent = `Preview: ${D.preview.proposal || "draft"}; ${D.preview.status === "approved" ? "approved" : "not yet approved"}. Not for publication.`;
      document.body.prepend(bar);
    }
  }
  function sourceText(ids) {
    return uniq(ids).map((id) => sourceMap.get(id)).filter(Boolean).map((s) => `${s.publisher || ""}, ${s.title || s.id} (${s.date || ""}) ${s.url || ""}`).join(" | ");
  }
  function recordSources(record) {
    const ids = [...(record?.sourceIds || [])];
    (record?.evidence || []).forEach((e) => ids.push(...(e.sourceIds || [])));
    (record?.milestones ? Object.values(record.milestones).flatMap((value) => Array.isArray(value) ? value : [value]) : []).forEach((m) => ids.push(...(m?.sourceIds || [])));
    (record?.expected ? Object.values(record.expected) : []).forEach((m) => ids.push(...(Array.isArray(m) ? m.flatMap((x) => x?.sourceIds || []) : (m?.sourceIds || []))));
    return uniq(ids);
  }
  function evidenceList(record) {
    const evidence = record?.evidence || [];
    return evidence.length ? `<ul class="evidence">${evidence.map((e) => `<li>${esc(e.detail || e.note || e.text || "Evidence")} ${sourceLinks(e.sourceIds)}</li>`).join("")}</ul>` : "";
  }

  window.NW = { data, D, sourceMap, trackMap, qs, qsa, esc, uniq, num, percent, formatDate, formatDateTime, editionLabel, stageOrder, rungOrder, glossaryDefinition, rungDefinition, slipText, summaryAnalysis, pillarOrder, classKind, sourceLinks, sourceLink, tag, downloadCsv, renderMasthead, sourceText, recordSources, evidenceList };
})();
