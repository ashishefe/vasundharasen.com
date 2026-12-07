/* Renders an answer page (answer, argument, sections) or a single chart page from the registry. */
(function () {
  const G = window.NW, S = window.SD;
  if (!G || !S) return;
  const { data, qs, esc, formatDate, sourceLinks } = G;
  G.renderMasthead();
  const page = document.body.dataset.page;

  const dek = (c) => (c.dek ? `<p class="nw-q-dek">${c.dek()}</p>` : "");
  const headline = (c) => (typeof c.headline === "function" ? c.headline() : c.headline);
  const chartHref = (c) => `chart.html?id=${encodeURIComponent(c.id)}`;

  const fill = (text) => String(text).replace(/\{(\w+)\}/g, (m, k) => (S.facts && k in S.facts ? S.facts[k] : (console.warn(`Page answer asks for unknown figure {${k}}`), m)));
  // "Read the Fleet page", from the page a point links to.
  const moreLabel = (href) => { const m = Object.values(S.pageMeta || {}).find((x) => x.href === href.split("#")[0]); return m ? `Read the ${m.title} page` : "Read more"; };
  function renderAnswerHead(pageId) {
    const answer = S.pageText(pageId, "answer") || (S.draftAnswers || {})[pageId]; // draftAnswers: preview only, until merged into data/pages.json
    if (answer && answer.points?.length) qs("#page-answer").innerHTML = (pageId === "overview" && answer.text ? `<p class="nw-ov-lead">${esc(fill(answer.text))}</p>` : "") + `<ol class="nw-points">${answer.points.map((p) => `<li>${p.href ? `<a href="${esc(p.href)}">` : ""}<b>${esc(fill(p.figure))}</b><span>${esc(fill(p.text))}</span>${p.href ? `<em class="nw-point-more">${esc(moreLabel(p.href))} →</em></a>` : ""}</li>`).join("")}</ol>`;
    else if (answer && answer.text) qs("#page-answer").innerHTML = `<p>${esc(fill(answer.text))}</p>`;
    qs("#said-done-key").innerHTML = S.keyHtml();
    const hero = qs("#page-hero"), heroHtml = (S.heroes || {})[pageId];
    if (hero && heroHtml) hero.innerHTML = heroHtml();
  }
  function renderAnswerPage(pageId) {
    const list = S.charts(pageId).sort((a, b) => a.n - b.n);
    renderAnswerHead(pageId);
    qs("#argument-list").innerHTML = list.map((c) => `<li${c.pending ? ' class="is-pending"' : ""}><a href="#${esc(c.id)}">${esc(headline(c))}</a></li>`).join("");
    qs("#sections").innerHTML = list.map((c) => `<section class="nw-q${c.pending ? " is-pending" : ""}${c.wide ? " is-wide" : ""}" id="${esc(c.id)}" aria-labelledby="${esc(c.id)}-h">
        <header><h2 id="${esc(c.id)}-h"><span class="nw-q-n">${c.n}</span>${esc(headline(c))}</h2>${dek(c)}<p class="nw-q-question">${esc(c.question)}</p></header>
        <figure class="nw-q-chart" data-chart="${esc(c.id)}"></figure>
        <div class="nw-q-body">${c.body ? c.body() : ""}</div>
        ${c.pending ? "" : `<footer>${sourceLinks(c.evidence().sourceIds.slice(0, 4))}<a class="nw-q-open" href="${chartHref(c)}">Open chart, data and how we counted</a></footer>`}
      </section>`).join("");
    list.forEach((c) => c.render(qs(`[data-chart="${c.id}"]`), { size: "section" }));
  }

  function renderChartPage() {
    const id = new URLSearchParams(location.search).get("id");
    const c = id && S.chart(id);
    const main = qs("#main");
    if (!c) { main.innerHTML = '<p class="nw-chart-missing">No chart by that name. <a href="index.html">Go to the overview</a>.</p>'; return; }
    const meta = (S.pageMeta || {})[c.page] || {};
    document.title = `${headline(c)} · India Nuclear Watch`;
    const ev = c.evidence();
    main.innerHTML = `<article class="nw-chart-page">
      <p class="nw-crumbs"><a href="${esc(meta.href || "index.html")}">${esc(meta.title || "Back")}</a> · <a href="${esc(meta.href || "index.html")}#${esc(c.id)}">${esc(c.question)}</a></p>
      <h1>${esc(headline(c))}</h1>${dek(c)}
      <p class="nw-key">${S.keyHtml()}</p>
      <figure class="nw-q-chart is-large" data-chart="${esc(c.id)}"></figure>
      <div class="nw-chart-cols">
        <section><h2>What it shows</h2>${c.body ? c.body() : ""}</section>
        <section><h2>How we counted</h2>${c.howCounted || ""}</section>
      </div>
      ${ev.rows.length ? `<section class="nw-evidence"><h2>The evidence</h2><div class="nw-table-wrap"><table class="dir-list"><thead><tr>${ev.columns.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${ev.rows.map((r) => `<tr>${r.map((v) => `<td>${v && typeof v === "object" ? v.html : esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <h3>Sources</h3><p>${sourceLinks(ev.sourceIds)}</p></section>` : ""}
    </article>`;
    c.render(qs(`[data-chart="${c.id}"]`), { size: "large" });
  }

  // The Overview: the site-wide answer, then each page's one-line answer and its argument, linked.
  const PAGES = ["fleet", "buildout", "rules", "entrants", "outlook"];
  function renderOverview() {
    renderAnswerHead("overview");
    const edition = S.edition || {};
    qs("#page-cards").innerHTML = PAGES.map((id, i) => {
      const meta = (S.pageMeta || {})[id];
      if (!meta) return `<article class="nw-ov-card is-pending"><p class="nw-ov-n">${i + 1}</p><h3>Being rebuilt</h3></article>`;
      const ans = S.pageText(id, "answer") || (S.draftAnswers || {})[id] || {};
      const list = S.charts(id).sort((a, b) => a.n - b.n);
      return `<article class="nw-ov-card">
        <a class="nw-ov-head" href="${esc(meta.href)}"><span class="nw-ov-n" aria-hidden="true">${i + 1}</span><h3>${esc(meta.title)} <span aria-hidden="true">→</span></h3><p class="nw-ov-q">${esc(meta.question)}</p></a>
        ${ans.text ? `<p class="nw-ov-a">${esc(fill(ans.text))}</p>` : ""}
        <p class="nw-ov-steps-label">${list.length} steps</p>
        <ol class="nw-ov-list">${list.map((c, k) => `<li><span class="nw-ov-step" aria-hidden="true">${k + 1}</span><a href="${esc(meta.href)}#${esc(c.id)}">${esc(headline(c))}</a></li>`).join("")}</ol>
        <a class="nw-ov-more" href="${esc(meta.href)}">Read the ${esc(meta.title)} story →</a>
      </article>`;
    }).join("");
    const counts = PAGES.map((id) => S.charts(id).length).filter(Boolean);
    const lo = Math.min(...counts), hi = Math.max(...counts), say = S.say;
    const title = qs("#ov-title");
    if (title && counts.length) { title.classList.remove("visually-hidden"); title.textContent = `${S.Say(counts.length)} stories, each told in ${lo === hi ? say(lo) : `${say(lo)} or ${say(hi)}`} steps`; }
    qs("#changes").innerHTML = /baseline/i.test(edition.label || "") ? `<p>This is the first edition, so there is nothing to compare yet. From the next edition, the biggest changes since the last one appear here, each linked to the finding it moves.</p>` : "";
  }

  if (page === "chart") renderChartPage(); else if (page === "overview") renderOverview(); else renderAnswerPage(page);

  // One tooltip for every [data-tip] mark: hover, focus or tap.
  const tipEl = document.createElement("div");
  tipEl.className = "nw-tip"; tipEl.hidden = true; tipEl.setAttribute("role", "tooltip"); tipEl.id = "nw-tip";
  document.body.appendChild(tipEl);
  const showTip = (el) => {
    tipEl.textContent = el.dataset.tip; tipEl.hidden = false;
    const b = el.getBoundingClientRect(), w = tipEl.offsetWidth;
    tipEl.style.left = `${Math.max(8, Math.min(window.scrollX + b.left + b.width / 2 - w / 2, window.scrollX + document.documentElement.clientWidth - w - 8))}px`;
    tipEl.style.top = `${window.scrollY + b.top - tipEl.offsetHeight - 8}px`;
  };
  const hideTip = () => { tipEl.hidden = true; };
  document.addEventListener("mouseover", (e) => { const t = e.target.closest("[data-tip]"); if (t) showTip(t); });
  document.addEventListener("mouseout", (e) => { if (e.target.closest("[data-tip]")) hideTip(); });
  // Focusable marks point screen readers at the tooltip while it shows.
  document.addEventListener("focusin", (e) => { const t = e.target.closest("[data-tip]"); if (t) { showTip(t); t.setAttribute("aria-describedby", "nw-tip"); } });
  document.addEventListener("focusout", (e) => { e.target.removeAttribute?.("aria-describedby"); hideTip(); });
  document.addEventListener("click", (e) => { const t = e.target.closest("[data-tip]"); if (t) showTip(t); });
})();
