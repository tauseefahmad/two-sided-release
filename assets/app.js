(function () {
  "use strict";

  const LENSES = {
    H: { name: "Hypothesis", q: "How do the authors state it?" },
    O: { name: "Operationalization", q: "Which variables, which design?" },
    C: { name: "Context", q: "Where, which species, which enemies?" },
    E: { name: "Evidence", q: "What was found, and which way it points" }
  };
  const TABS = ["sides", "overview", "compare", "evidence", "differences", "hik", "sources"];

  const state = {
    data: null, hik: null,
    lenses: new Set(["H", "O", "C", "E"]),
    detail: false, highlight: null,
    kind: "all", find: "",
    quiz: { on: false, answers: {} },
    hikFilter: { code: "", verdict: "", q: "", cell: "" }
  };

  const one = (sel, root = document) => root.querySelector(sel);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const ENT = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const safe = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ENT[ch]);
  const study = (id) => state.data.studies.find((s) => s.id === id);

  /* ---------- code parsing (Hi Knowledge scheme) ---------- */
  function parseCode(code) {
    let c = (code || "").trim();
    let indicator = null, compared = null, enemies = "";
    if (/^P\s/.test(c)) { indicator = "P"; c = c.slice(2).trim(); }
    const m = c.match(/^(HA|AN|INi|INI|INi|A)(I|D)?([sg])?$/i) || c.match(/^(HA|AN|INi|A)([sg])?$/i);
    if (m) {
      compared = m[1].toUpperCase() === "INI" ? "INi" : m[1].toUpperCase() === "A" ? "A" : m[1].toUpperCase();
      if (!indicator) indicator = (m[2] || "").toUpperCase() || null;
      const last = c.slice(-1);
      if (last === "s" || last === "g") enemies = last;
    } else if (/^Ang$/i.test(c)) { compared = "AN"; enemies = "g"; }
    return { compared, indicator, enemies };
  }

  /* ---------- boot ---------- */
  Promise.all([
    fetch("data/studies.json").then((r) => r.json()),
    fetch("data/hi-knowledge-summary.json").then((r) => r.json())
  ]).then(([data, hik]) => {
    state.data = data; state.hik = hik;
    one("#loading").remove();
    renderOverview(); renderSides(); renderMatrix(); renderEvidence(); renderDifferences(); renderHik(); renderSources();
    bind();
    route();
  }).catch((err) => {
    console.error(err.stack);
    one("#loading").textContent = "Data files did not load (" + err.message + "). Open the app through a web server, for example: python -m http.server 8000";
  });

  /* ---------- routing ---------- */
  function route() {
    const parts = (location.hash || "#sides").slice(1).split("/");
    const tab = TABS.includes(parts[0]) ? parts[0] : "overview";
    all(".tab").forEach((s) => (s.hidden = s.id !== "tab-" + tab));
    all(".tabs a").forEach((a) => a.setAttribute("aria-selected", a.dataset.tab === tab ? "true" : "false"));
    if (tab === "evidence") animateBars();
    if (tab === "sides" && parts[1]) readHash(decodeURIComponent(parts[1]));
    if (parts[1] && parts[2] && study(parts[1]) && LENSES[parts[2]]) showSource(parts[1], parts[2], false);
    else hideSource(false);
  }
  window.addEventListener("hashchange", route);

  /* ---------- overview ---------- */
  function renderOverview() {
    const h = state.data.hypothesis;
    one("#hyp-name").textContent = h.name;
    one("#hyp-def").textContent = "“" + h.definition + "”";
    one("#hyp-def-src").innerHTML = 'Definition: <a href="' + safe(h.definition_source.url) + '" target="_blank" rel="noopener">' + safe(h.definition_source.label) + "</a>. Earlier wording: " + safe(h.older_definition);
    one("#hyp-explain").innerHTML = h.explanation.map((p) => "<p>" + safe(p) + "</p>").join("");

    one("#study-cards").innerHTML = state.data.studies.map((s) =>
      '<button class="scard" style="--c:' + s.color + '" data-goto="compare/' + s.id + '/H">' +
      '<div class="t">' + safe(s.short) + ' <span class="muted small">· ' + safe(s.authors_short) + "</span></div>" +
      '<div class="m">' + safe(s.invader) + "</div>" +
      '<div class="m">Enemies: ' + safe(s.enemy_type) + "</div>" +
      '<span class="verdict ' + s.verdict + '">' + safe(s.verdict_label) + "</span></button>"
    ).join("");

    // hierarchy grid
    const H = h.hierarchy;
    const counts = {};
    state.hik.freshwater.forEach((r) => {
      const p = parseCode(r.code);
      if (!p.compared || !p.indicator) return;
      const k = p.compared + "-" + p.indicator;
      counts[k] = (counts[k] || 0) + 1;
    });
    let html = '<div></div>' + H.indicator.map((i) => '<div class="hhead">' + safe(i.label) + " (" + i.code + ")<small>" + safe(i.text) + "</small></div>").join("");
    H.compared.forEach((c) => {
      html += '<div class="hhead">' + safe(c.label) + " (" + c.code + ")<small>" + safe(c.text) + "</small></div>";
      H.indicator.forEach((i) => {
        const key = c.code + "-" + i.code;
        const chips = [];
        state.data.studies.forEach((s) => s.hik_coding.forEach((hc) => {
          const p = parseCode(hc.code);
          if (p.compared === c.code && p.indicator === i.code) {
            const indirect = /indirect/i.test(hc.note);
            chips.push('<span class="mini' + (indirect ? " indirect" : "") + '" style="--c:' + s.color + '" data-goto="compare/' + s.id + '/O" data-hint="' + safe(s.authors_short + " · " + hc.code + " · " + hc.verdict + (indirect ? " (indirect)" : "")) + '"><i></i>' + safe(s.short.split(",")[0]) + "</span>");
          }
        }));
        html += '<div class="hcell" tabindex="0" role="gridcell" data-cell="' + key + '" aria-label="' + safe(c.label + ", " + i.label) + '">' +
          '<div class="count"><b>' + (counts[key] || 0) + "</b> freshwater rows</div>" + chips.join("") + "</div>";
      });
    });
    one("#hierarchy").innerHTML = html;
  }

  /* ---------- both sides: weigh the evidence ---------- */
  const STEP = 4.5, MAXTILT = 13.5;
  const SIDES = ["for", "against"];
  function initWeights() {
    state.weigh = {};
    state.data.studies.forEach((s) => {
      state.weigh[s.id] = { for: new Set(s.sides.for.map((_, k) => k)), against: new Set(s.sides.against.map((_, k) => k)), preset: null };
    });
  }
  function balanceSvg(s) {
    const pan = (x, side) => '<g transform="translate(' + x + ',12)"><g class="hang ' + (side === "for" ? "pf" : "pa") + '"><line x1="0" y1="0" x2="0" y2="40" class="rope"/><path d="M -46 40 Q 0 68 46 40 Z" class="dish"/>' +
      s.sides[side].map((_, k) => '<circle cx="' + (-24 + k * 24) + '" cy="31" r="9" class="weight" data-side="' + side + '" data-k="' + k + '"/>').join("") + "</g></g>";
    return '<svg viewBox="-170 -20 340 150" class="balance" role="img" aria-label="Balance for ' + safe(s.short) + '">' +
      '<path d="M -26 120 L 0 18 L 26 120 Z" class="post"/>' +
      '<g class="beam"><line x1="-120" y1="12" x2="120" y2="12" class="bar"/><circle cx="0" cy="12" r="6" class="pivot"/>' +
      pan(-120, "for") + pan(120, "against") + "</g>" +
      '<text x="-120" y="136" class="lab" text-anchor="middle">Towards release</text><text x="120" y="136" class="lab" text-anchor="middle">Against release</text></svg>';
  }
  function renderSides() {
    one("#thesis").textContent = state.data.thesis;
    initWeights();
    const list = (s, side) => s.sides[side].map((x, k) =>
      '<li data-side="' + side + '" data-k="' + k + '"><button class="ev" data-study="' + s.id + '" data-side="' + side + '" data-k="' + k + '" aria-pressed="true">' +
      '<span class="tick" aria-hidden="true"></span><span>' + safe(x.text) + '</span></button>' +
      '<a href="' + safe(x.url) + '" target="_blank" rel="noopener" class="cite">' + safe(x.where) + " ↗</a></li>").join("");
    one("#balances").innerHTML = state.data.studies.map((s) =>
      '<article class="bal" id="bal-' + s.id + '" data-tilt="level" style="--c:' + s.color + '">' +
      '<header><div><b>' + safe(s.short) + '</b> <span class="muted small">' + safe(s.authors_short) + " · enemies: " + safe(s.enemy_type) + "</span></div>" +
      '<button class="linkbtn" data-reset="' + s.id + '">Count everything</button></header>' +
      '<p class="q">' + safe(s.sides.question) + "</p>" +
      '<div class="bal-grid"><ul class="side for"><li class="sh">Points towards release</li>' + list(s, "for") + "</ul>" +
      '<div class="bal-mid">' + balanceSvg(s) + '<div class="readings" role="group" aria-label="Choose a reading">' +
      s.sides.readings.map((r, i) => '<button class="chip reading" data-study="' + s.id + '" data-r="' + i + '" aria-pressed="false">' + safe(r.label) + "</button>").join("") +
      '</div><p class="verdict-line" aria-live="polite"></p></div>' +
      '<ul class="side against"><li class="sh">Points against release</li>' + list(s, "against") + "</ul></div>" +
      '<p class="small muted">Authors\' overall verdict: <span class="verdict ' + s.verdict + '">' + safe(s.verdict_label) + '</span> <button class="linkbtn" data-goto="compare/' + s.id + '/E">Full evidence extraction</button></p></article>'
    ).join("");
    state.data.studies.forEach((s) => updateBalance(s.id, false));
    renderScoreboard();
  }
  function lean(id) {
    const w = state.weigh[id], d = w.against.size - w.for.size;
    return { f: w.for.size, a: w.against.size, d, key: d < 0 ? "for" : d > 0 ? "against" : "level" };
  }
  const LEAN_TEXT = { for: "leans towards release", against: "leans against release", level: "is balanced" };
  function updateBalance(id, sync = true) {
    const s = study(id), w = state.weigh[id], el = one("#bal-" + id), L = lean(id);
    const angle = Math.max(-MAXTILT, Math.min(MAXTILT, L.d * STEP));
    el.dataset.tilt = L.key;
    one(".beam", el).style.transform = "rotate(" + angle + "deg)";
    all(".hang", el).forEach((p) => (p.style.transform = "rotate(" + -angle + "deg)"));
    SIDES.forEach((side) => {
      all('.weight[data-side="' + side + '"]', el).forEach((c) => c.classList.toggle("off", !w[side].has(+c.dataset.k)));
      all('.side li[data-side="' + side + '"]', el).forEach((li) => {
        const on = w[side].has(+li.dataset.k);
        li.classList.toggle("off", !on);
        one(".ev", li).setAttribute("aria-pressed", on);
      });
    });
    all(".reading", el).forEach((b) => { const on = +b.dataset.r === w.preset; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const line = one(".verdict-line", el);
    if (w.preset !== null) line.textContent = s.sides.readings[w.preset].verdict;
    else line.textContent = "Counting " + L.f + " for and " + L.a + " against: the evidence " + LEAN_TEXT[L.key] + ".";
    if (sync) { renderScoreboard(); writeHash(); }
  }
  function sameSet(set, arr) { return set.size === arr.length && arr.every((k) => set.has(k)); }
  function setReading(id, i) {
    const r = study(id).sides.readings[i], w = state.weigh[id];
    w.for = new Set(r.counts.for); w.against = new Set(r.counts.against); w.preset = i;
    updateBalance(id);
  }
  function toggleItem(id, side, k) {
    const w = state.weigh[id], s = study(id);
    w[side].has(k) ? w[side].delete(k) : w[side].add(k);
    const match = s.sides.readings.findIndex((r) => sameSet(w.for, r.counts.for) && sameSet(w.against, r.counts.against));
    w.preset = match >= 0 ? match : null;
    updateBalance(id);
  }
  function resetStudy(id) {
    const s = study(id);
    state.weigh[id] = { for: new Set(s.sides.for.map((_, k) => k)), against: new Set(s.sides.against.map((_, k) => k)), preset: null };
    updateBalance(id);
  }
  function renderScoreboard() {
    const tally = { for: 0, level: 0, against: 0 };
    const chips = state.data.studies.map((s) => {
      const L = lean(s.id); tally[L.key]++;
      return '<button class="sb-chip ' + L.key + '" style="--c:' + s.color + '" data-jump="' + s.id + '"><i></i>' + safe(s.short.split(",")[0]) +
        ' <b>' + (L.key === "for" ? "▲ towards" : L.key === "against" ? "▼ against" : "= balanced") + "</b></button>";
    }).join("");
    one("#scoreboard").innerHTML = '<div class="sb-row">' + chips + '</div><div class="sb-row sb-sum"><span>Under your weighing: <b class="c-for">' + tally.for + ' towards release</b> · <b>' + tally.level + ' balanced</b> · <b class="c-against">' + tally.against + ' against</b></span>' +
      '<span class="sb-actions"><button class="chip" id="sb-reset">Reset all</button><button class="chip" id="sb-copy">Copy link to this weighing</button></span></div>';
  }
  function maskOf(set) { let m = 0; set.forEach((k) => (m |= 1 << k)); return m; }
  function writeHash() {
    if (!location.hash.startsWith("#sides")) return;
    const code = state.data.studies.map((s) => { const w = state.weigh[s.id]; return s.id + "." + maskOf(w.for) + "." + maskOf(w.against); }).join(",");
    history.replaceState(null, "", "#sides/" + code);
  }
  function readHash(code) {
    code.split(",").forEach((part) => {
      const [id, f, a] = part.split("."), s = study(id);
      if (!s || isNaN(+f) || isNaN(+a)) return;
      const pick = (n, side) => new Set(s.sides[side].map((_, k) => k).filter((k) => (n >> k) & 1));
      const w = state.weigh[id]; w.for = pick(+f, "for"); w.against = pick(+a, "against");
      const match = s.sides.readings.findIndex((r) => sameSet(w.for, r.counts.for) && sameSet(w.against, r.counts.against));
      w.preset = match >= 0 ? match : null;
      updateBalance(id, false);
    });
    renderScoreboard();
  }

  /* ---------- compare matrix ---------- */
  function renderMatrix() {
    const S = state.data.studies;
    let html = "<thead><tr><th class='lenshead'></th>" + S.map((s) =>
      '<th style="--c:' + s.color + '"><div class="colhead">' + safe(s.short) + "<small>" + safe(s.authors_short) + "</small></div></th>").join("") + "</tr></thead><tbody>";
    ["H", "O", "C", "E"].forEach((L) => {
      if (!state.lenses.has(L)) return;
      html += "<tr><th class='lenshead'><b>" + L + "</b>" + LENSES[L].name + "<span>" + LENSES[L].q + "</span></th>";
      S.forEach((s) => {
        const b = s[L];
        const hl = state.highlight && state.highlight.lens === L && state.highlight.studies.includes(s.id);
        const dim = state.highlight && !state.highlight.studies.includes(s.id);
        let inner = safe(b.summary);
        if (L === "E") inner = '<span class="verdict ' + s.verdict + '">' + safe(s.verdict_label) + "</span><br>" + inner;
        if (L === "O" && b.variables) inner += '<div class="vars">' + b.variables.slice(0, state.detail ? 99 : 3).map((v) => '<span class="var">' + safe(v) + "</span>").join("") + (!state.detail && b.variables.length > 3 ? '<span class="var">+' + (b.variables.length - 3) + "</span>" : "") + "</div>";
        if (state.detail) inner += "<ul>" + b.points.map((p) => "<li>" + safe(p) + "</li>").join("") + "</ul>";
        inner += '<div class="srcline">↗ ' + b.sources.length + " source location" + (b.sources.length > 1 ? "s" : "") + ": " + safe(b.sources[0].where.split("›")[0].split("(")[0].trim()) + (b.sources.length > 1 ? " …" : "") + "</div>";
        html += '<td tabindex="0" style="--c:' + s.color + '" class="' + (hl ? "hl" : "") + (dim ? " dim" : "") + '" data-study="' + s.id + '" data-lens="' + L + '">' + inner + "</td>";
      });
      html += "</tr>";
    });
    one("#hoce").innerHTML = html + "</tbody>";
    applyFind();
  }

  function applyFind() {
    const q = state.find.trim(), out = one("#find-count");
    const cells = all("#hoce td");
    cells.forEach((td) => td.classList.remove("nomatch"));
    if (!q) { out.textContent = ""; return; }
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    let hits = 0;
    cells.forEach((td) => {
      const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      let found = 0;
      nodes.forEach((n) => {
        if (n.parentElement.closest(".srcline")) return;
        const t = n.nodeValue; rx.lastIndex = 0;
        if (!rx.test(t)) return;
        const frag = document.createDocumentFragment(); let last = 0; rx.lastIndex = 0; let m;
        while ((m = rx.exec(t))) { frag.append(t.slice(last, m.index)); const mk = document.createElement("mark"); mk.textContent = m[0]; frag.append(mk); last = m.index + m[0].length; found++; }
        frag.append(t.slice(last)); n.replaceWith(frag);
      });
      hits += found;
      if (!found) td.classList.add("nomatch");
    });
    out.textContent = hits ? hits + " match" + (hits > 1 ? "es" : "") + " in " + cells.filter((c) => !c.classList.contains("nomatch")).length + " cells" : "No matches";
  }

  /* ---------- source panel ---------- */
  function showSource(id, L, push = true) {
    const s = study(id), b = s[L];
    if (push) { history.replaceState(null, "", "#compare/" + id + "/" + L); route(); return; }
    const d = one("#srcpanel");
    d.style.setProperty("--c", s.color);
    one("#panel-title").innerHTML = '<p class="eyebrow">' + L + " · " + LENSES[L].name + '</p><h3>' + safe(s.short) + '</h3><p class="muted small">' + safe(s.authors_short) + " · " + safe(s.access) + "</p>";
    let html = "<p><b>" + safe(b.summary) + "</b></p>";
    if (L === "E") html += '<p><span class="verdict ' + s.verdict + '">' + safe(s.verdict_label) + "</span></p>";
    if (b.variables) html += "<h4>Variables and measures</h4><div class='vars'>" + b.variables.map((v) => '<span class="var">' + safe(v) + "</span>").join("") + "</div>";
    html += "<h4>Extracted from the paper</h4><ul>" + b.points.map((p) => "<li>" + safe(p) + "</li>").join("") + "</ul>";
    html += "<h4>Where to find it</h4>" + b.sources.map((x) => '<div class="src"><span>' + safe(x.where) + '</span><a href="' + safe(x.url) + '" target="_blank" rel="noopener">Open ↗</a></div>').join("");
    if (L === "H" || L === "E") html += "<h4>Hi Knowledge coding</h4><ul>" + s.hik_coding.map((h) => '<li><span class="code">' + safe(h.code) + "</span> " + safe(h.verdict) + " — " + safe(h.note) + "</li>").join("") + "</ul>";
    const others = state.data.studies.filter((o) => o.id !== id);
    html += "<h4>Navigate</h4><div class='nav-lens'>" + ["H", "O", "C", "E"].filter((x) => x !== L).map((x) => '<button class="chip" data-goto="compare/' + id + "/" + x + '">' + x + " · " + LENSES[x].name + "</button>").join("") + "</div>";
    html += "<div class='nav-lens'>" + others.map((o) => '<button class="chip" style="border-color:' + o.color + '" data-goto="compare/' + o.id + "/" + L + '">Same lens: ' + safe(o.short) + "</button>").join("") + "</div>";
    html += '<p class="muted small mt">Full reference: ' + safe(s.citation) + ' <a href="https://doi.org/' + safe(s.doi) + '" target="_blank" rel="noopener">doi:' + safe(s.doi) + "</a></p>";
    one("#panel-body").innerHTML = html;
    d.dataset.open = "yes"; d.removeAttribute("inert");
    one("#veil").hidden = false;
    d.focus();
  }
  function hideSource(push = true) {
    const d = one("#srcpanel");
    if (d.dataset.open !== "yes") return;
    d.dataset.open = "no"; d.setAttribute("inert", "");
    one("#veil").hidden = true;
    if (push) { const t = (location.hash || "#compare").slice(1).split("/")[0]; history.replaceState(null, "", "#" + t); }
  }

  /* ---------- evidence ---------- */
  function renderEvidence() {
    const fmt = (v, u) => (u === "%" ? v + "%" : u.startsWith("×") ? v + "×" : v + " " + u);
    one("#evidence-chart").innerHTML = state.data.studies.map((s) => {
      const metrics = s.metrics.map((m) => {
        const max = Math.max(m.invader, m.reference) * 1.08;
        const lowerIsRelease = m.direction === "lower_supports";
        const fits = lowerIsRelease ? m.invader < m.reference : m.invader > m.reference;
        return '<div class="ev-metric"><div class="lab">' + safe(m.label) + "<small>Reference: " + safe(m.reference_label) + "</small></div>" +
          '<div><div class="bars">' +
          '<div class="bar inv" data-hint="' + safe("Invader: " + fmt(m.invader, m.unit)) + '"><span data-w="' + (m.invader / max * 100).toFixed(1) + '" style="width:0"></span><em>Invader · ' + safe(fmt(m.invader, m.unit)) + "</em></div>" +
          '<div class="bar ref" data-hint="' + safe("Reference: " + fmt(m.reference, m.unit)) + '"><span data-w="' + (m.reference / max * 100).toFixed(1) + '" style="width:0"></span><em>Reference · ' + safe(fmt(m.reference, m.unit)) + "</em></div>" +
          '</div><div class="read ' + (fits ? "s" : "c") + '">' + (fits ? "▲ Fits enemy release" : "▼ Against enemy release") + "</div></div></div>";
      }).join("");
      return '<article class="ev-study" style="--c:' + s.color + '"><header><div><b>' + safe(s.short) + '</b> <span class="muted small">' + safe(s.authors_short) + " · enemies: " + safe(s.enemy_type) + '</span></div><span class="verdict ' + s.verdict + '">' + safe(s.verdict_label) + "</span></header>" + metrics +
        '<p class="small muted" style="margin:10px 0 0">' + safe(s.E.summary) + ' <button class="linkbtn" data-goto="compare/' + s.id + '/E">Sources for these numbers</button></p></article>';
    }).join("") +
      '<p class="muted small">Each study defines its own reference, so bar lengths are only comparable within a row. Values are as reported in the papers (site means for the bivalves; ratios for milfoil, with the reference set to 1).</p>';

    const rows = [["Design", "type"], ["Setting", "realism"], ["Sites", "sites"], ["Sample", "n"], ["Statistics", "stats"], ["Sampled", "year"]];
    one("#design-table").innerHTML = "<thead><tr><th></th>" + state.data.studies.map((s) => '<th style="color:' + s.color + '">' + safe(s.short) + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map(([lab, k]) => "<tr><th>" + lab + "</th>" + state.data.studies.map((s) => "<td>" + safe(s.design[k]) + "</td>").join("") + "</tr>").join("") + "</tbody>";
  }
  function animateBars() {
    requestAnimationFrame(() => all("#evidence-chart .bar > span").forEach((b) => (b.style.width = b.dataset.w + "%")));
  }

  /* ---------- differences ---------- */
  const KINDS = ["meaning", "measurement", "context"];
  function renderDifferences() {
    const S = state.data.studies, Q = state.quiz;
    const chips = (d) => d.studies.map((id) => { const s = S.find((x) => x.id === id); return '<span class="mini" style="--c:' + s.color + '" data-goto="compare/' + s.id + "/" + d.lens + '"><i></i>' + safe(s.short.split(",")[0]) + "</span>"; }).join("");
    const list = Q.on ? state.data.differences : state.data.differences.filter((d) => state.kind === "all" || d.kind === state.kind);
    one("#diff-cards").innerHTML = list.map((d) => {
      const ans = Q.answers[d.id];
      if (Q.on && !ans) {
        return '<article class="diff quiz" data-diff="' + d.id + '"><div><span class="tag unknown">?</span></div><h4>' + safe(d.title) + '</h4>' +
          '<p class="quiz-q">Is this a difference in what the hypothesis means, in how it is measured, or in the setting?</p>' +
          '<div class="quiz-opts">' + KINDS.map((k) => '<button class="chip guess" data-diff="' + d.id + '" data-guess="' + k + '">' + k + "</button>").join("") + "</div>" +
          '<div class="foot"><span>' + chips(d) + "</span></div></article>";
      }
      const res = Q.on ? '<span class="quiz-res ' + (ans === d.kind ? "ok" : "no") + '">' + (ans === d.kind ? "✓ Right" : "✗ You said " + ans) + "</span>" : "";
      return '<article class="diff' + (Q.on ? " answered" : "") + '" data-diff="' + d.id + '"><div><span class="tag ' + d.kind + '">' + d.kind + "</span> " + res + "</div><h4>" + safe(d.title) + "</h4><p>" + safe(d.text) + '</p><div class="foot"><span>' +
        chips(d) + '</span><button class="linkbtn" data-highlight="' + d.id + '">Show in matrix (' + d.lens + ")</button></div></article>";
    }).join("");
    const sc = one("#quiz-score");
    if (Q.on) {
      const given = Object.keys(Q.answers), right = given.filter((id) => Q.answers[id] === state.data.differences.find((d) => d.id === id).kind).length;
      sc.hidden = false;
      sc.innerHTML = "Score <b>" + right + " / " + given.length + "</b> of " + state.data.differences.length + (given.length ? ' <button class="linkbtn" id="quiz-again">Start again</button>' : "");
    } else sc.hidden = true;
    all(".chip.kind").forEach((b) => (b.disabled = Q.on));
  }

  /* ---------- hi knowledge ---------- */
  function renderHik() {
    const h = state.hik;
    one("#hik-intro").innerHTML = "The Hi Knowledge sheet for enemy release (Jeschke &amp; Heger 2018; search up to Nov 2016) holds <b>" + h.rows_total + "</b> annotated rows from <b>" + h.papers_total + "</b> papers. Each row is one sub-hypothesis tested in one paper. Only <b>" + h.rows_freshwater + "</b> rows (" + h.papers_freshwater + " papers) are from freshwater, and every one of them is an infestation or performance comparison of parasites or invertebrate enemies; none measures damage. <a href='" + safe(h.source) + "'>Download the original sheet</a>.";
    const vb = (v) => { const t = Object.values(v).reduce((a, b) => a + b, 0); return '<div class="vbar">' + ["Supported", "Undecided", "Questioned"].map((k) => '<i style="width:' + ((v[k] || 0) / t * 100) + "%;background:var(--" + (k === "Supported" ? "support" : k === "Questioned" ? "contra" : "neutral") + ')" data-hint="' + k + ": " + (v[k] || 0) + '"></i>').join("") + "</div>"; };
    one("#hik-stats").innerHTML =
      '<div class="stat"><b>' + h.rows_freshwater + "</b><span>freshwater rows of " + h.rows_total + "</span></div>" +
      '<div class="stat"><b class="v-Supported">' + (h.verdicts_freshwater.Supported || 0) + "</b><span>supported (freshwater)</span>" + vb(h.verdicts_freshwater) + "</div>" +
      '<div class="stat"><b>' + Math.round(h.verdicts_total.Supported / h.rows_total * 100) + "%</b><span>supported, all habitats</span>" + vb(h.verdicts_total) + "</div>";
    const codes = [...new Set(h.freshwater.map((r) => r.code))].sort();
    one("#hik-code").innerHTML = '<option value="">All</option>' + codes.map((c) => '<option value="' + safe(c) + '">' + safe(c) + "</option>").join("");
    one("#hik-verdict").innerHTML = '<option value="">All</option>' + ["Supported", "Undecided", "Questioned"].map((c) => "<option>" + c + "</option>").join("");
    renderHikTable();
    one("#hik-ours").innerHTML = "<thead><tr><th>Study</th><th>Code</th><th>Compared</th><th>Indicator</th><th>Verdict</th><th>Note</th></tr></thead><tbody>" +
      state.data.studies.flatMap((s) => s.hik_coding.map((c) => { const p = parseCode(c.code); return '<tr><td style="color:' + s.color + ';font-weight:600">' + safe(s.authors_short) + '</td><td><span class="code">' + safe(c.code) + "</span></td><td>" + safe(labelOf("compared", p.compared)) + "</td><td>" + safe(labelOf("indicator", p.indicator)) + (p.enemies ? ", " + (p.enemies === "g" ? "generalists" : "specialists") : "") + '</td><td class="v-' + c.verdict + '">' + safe(c.verdict) + "</td><td>" + safe(c.note) + "</td></tr>"; })).join("") + "</tbody>";
  }
  function labelOf(kind, code) {
    const x = state.data.hypothesis.hierarchy[kind].find((e) => e.code === code);
    return x ? x.label : code || "–";
  }
  function renderHikTable() {
    const f = state.hikFilter;
    const rows = state.hik.freshwater.filter((r) => {
      if (f.code && r.code !== f.code) return false;
      if (f.verdict && r.verdict !== f.verdict) return false;
      if (f.cell) { const p = parseCode(r.code); if (p.compared + "-" + p.indicator !== f.cell) return false; }
      if (f.q) { const t = (r.authors + " " + r.title + " " + r.species).toLowerCase(); if (!t.includes(f.q.toLowerCase())) return false; }
      return true;
    });
    const cellNote = f.cell ? '<caption style="text-align:left;padding:6px 0">Filtered to map cell <span class="code">' + safe(f.cell) + '</span> <button class="linkbtn" id="cell-clear">remove</button></caption>' : "";
    one("#hik-table").innerHTML = cellNote + "<thead><tr><th>Authors</th><th>Year</th><th>Title</th><th>Code</th><th>Verdict</th><th>Species</th><th>Design</th></tr></thead><tbody>" +
      (rows.length ? rows.map((r) => "<tr><td>" + safe(r.authors) + "</td><td>" + safe(r.year) + "</td><td>" + safe(r.title) + '</td><td><span class="code" data-hint="' + safe(r.compared + " · " + r.indicator + " · " + r.enemies) + '">' + safe(r.code) + '</span></td><td class="v-' + safe(r.verdict) + '">' + safe(r.verdict) + "</td><td><i>" + safe(r.species) + "</i></td><td>" + safe(r.design) + ", " + safe(r.realism) + "</td></tr>").join("") : '<tr><td colspan="7" class="muted">No freshwater rows for this filter. The three studies in this app fill part of that gap.</td></tr>') + "</tbody>";
  }

  /* ---------- sources ---------- */
  function renderSources() {
    one("#refs").innerHTML = state.data.studies.map((s) =>
      '<li><span style="color:' + s.color + ';font-weight:600">●</span> ' + safe(s.citation) + ' <a href="https://doi.org/' + safe(s.doi) + '" target="_blank" rel="noopener">https://doi.org/' + safe(s.doi) + "</a>" + (s.alt_url ? ' · <a href="' + safe(s.alt_url) + '" target="_blank" rel="noopener">free copy</a>' : "") + ' <span class="muted small">(' + safe(s.access) + ")</span></li>").join("");
    one("#refs-other").innerHTML = [
      'Heger, T., Jeschke, J. M., Bernard-Verdier, M., Musseau, C. L. & Mietchen, D. (2024). Hypothesis Description: Enemy Release Hypothesis. Research Ideas and Outcomes 10: e107393. <a href="https://doi.org/10.3897/rio.10.e107393">doi:10.3897/rio.10.e107393</a>',
      'Heger, T. & Jeschke, J. M. (2018). Enemy release hypothesis. In: Jeschke, J. M. & Heger, T. (eds) Invasion Biology: Hypotheses and Evidence. CABI, Wallingford, pp. 92–102.',
      'Hi Knowledge enemy release sheet: <a href="' + safe(state.hik.source) + '">Hi-K_Enemy_release.xlsx</a>; network: <a href="https://hi-knowledge.org/">hi-knowledge.org</a>',
      'Enders, M. et al. (2020). A conceptual map of invasion biology: Integrating hypotheses into a consensus network. Global Ecology and Biogeography 29: 978–991. <a href="https://doi.org/10.1111/geb.13082">doi:10.1111/geb.13082</a>'
    ].map((x) => "<li>" + x + "</li>").join("");
  }

  /* ---------- events ---------- */
  function bind() {
    document.addEventListener("click", (e) => {
      const g = e.target.closest("[data-goto]");
      if (g) { e.preventDefault(); e.stopPropagation(); location.hash = g.dataset.goto; return; }
      const td = e.target.closest("#hoce td");
      if (td) { location.hash = "compare/" + td.dataset.study + "/" + td.dataset.lens; return; }
      const gs = e.target.closest(".guess");
      if (gs) { state.quiz.answers[gs.dataset.diff] = gs.dataset.guess; renderDifferences(); return; }
      if (e.target.id === "quiz-again") { state.quiz.answers = {}; renderDifferences(); return; }
      const wt = e.target.closest(".weight");
      if (wt) { toggleItem(wt.closest(".bal").id.slice(4), wt.dataset.side, +wt.dataset.k); return; }
      const ev = e.target.closest(".ev");
      if (ev) { toggleItem(ev.dataset.study, ev.dataset.side, +ev.dataset.k); return; }
      const rs = e.target.closest("[data-reset]");
      if (rs) { resetStudy(rs.dataset.reset); return; }
      if (e.target.closest("#sb-reset")) { state.data.studies.forEach((s) => resetStudy(s.id)); return; }
      if (e.target.closest("#sb-copy")) { copyLink(e.target.closest("#sb-copy")); return; }
      const jp = e.target.closest("[data-jump]");
      if (jp) { one("#bal-" + jp.dataset.jump).scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      if (e.target.closest("#start-weighing")) { e.preventDefault(); one("#scoreboard").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      const rd = e.target.closest(".chip.reading");
      if (rd) { setReading(rd.dataset.study, +rd.dataset.r); return; }
      const lens = e.target.closest(".chip.lens");
      if (lens) {
        const L = lens.dataset.lens;
        if (state.lenses.has(L) && state.lenses.size > 1) state.lenses.delete(L); else state.lenses.add(L);
        all(".chip.lens").forEach((b) => { const on = state.lenses.has(b.dataset.lens); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        renderMatrix(); return;
      }
      const kind = e.target.closest(".chip.kind");
      if (kind) {
        state.kind = kind.dataset.kind;
        all(".chip.kind").forEach((b) => { const on = b === kind; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        renderDifferences(); return;
      }
      const hb = e.target.closest("[data-highlight]");
      if (hb) {
        const d = state.data.differences.find((x) => x.id === hb.dataset.highlight);
        state.highlight = { lens: d.lens, studies: d.studies };
        state.lenses.add(d.lens);
        all(".chip.lens").forEach((b) => { const on = state.lenses.has(b.dataset.lens); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        renderMatrix(); location.hash = "compare";
        setTimeout(() => { state.highlight = null; renderMatrix(); }, 4000);
        return;
      }
      const cell = e.target.closest(".hcell");
      if (cell) { state.hikFilter = { code: "", verdict: "", q: "", cell: cell.dataset.cell }; syncHikControls(); renderHikTable(); location.hash = "hik"; return; }
      if (e.target.id === "cell-clear" || e.target.id === "hik-clear") { state.hikFilter = { code: "", verdict: "", q: "", cell: "" }; syncHikControls(); renderHikTable(); return; }
      if (e.target.id === "panel-close" || e.target.id === "veil") hideSource();
    });
    window.addEventListener("keyup", (ev) => { if (ev.key === "Escape") hideSource(); });
    document.addEventListener("keydown", (e) => {
      const typing = e.target.matches("input, select, textarea");
      if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-7]$/.test(e.key)) { location.hash = TABS[+e.key - 1]; return; }
      if ((e.key === "Enter" || e.key === " ") && (e.target.matches("#hoce td") || e.target.matches(".hcell"))) { e.preventDefault(); e.target.click(); }
    });
    one("#detail-toggle").addEventListener("change", (e) => { state.detail = e.target.checked; renderMatrix(); });
    one("#find").addEventListener("input", (e) => {
      state.find = e.target.value;
      if (state.find.trim() && !state.detail) { state.detail = true; one("#detail-toggle").checked = true; }
      renderMatrix();
    });
    one("#quiz-toggle").addEventListener("click", (e) => {
      state.quiz.on = !state.quiz.on;
      e.currentTarget.classList.toggle("on", state.quiz.on); e.currentTarget.setAttribute("aria-pressed", state.quiz.on);
      e.currentTarget.textContent = state.quiz.on ? "Show answers" : "Test yourself";
      renderDifferences();
    });
    const link = (e, add) => {
      const t = e.target.closest(".side li[data-k], .weight");
      if (!t) return;
      const bal = t.closest(".bal"), sel = '[data-side="' + t.dataset.side + '"][data-k="' + t.dataset.k + '"]';
      all(".side li" + sel + ", .weight" + sel, bal).forEach((x) => x.classList.toggle("hot", add));
    };
    document.addEventListener("mouseover", (e) => link(e, true));
    document.addEventListener("mouseout", (e) => link(e, false));
    one("#hik-code").addEventListener("change", (e) => { state.hikFilter.code = e.target.value; renderHikTable(); });
    one("#hik-verdict").addEventListener("change", (e) => { state.hikFilter.verdict = e.target.value; renderHikTable(); });
    one("#hik-search").addEventListener("input", (e) => { state.hikFilter.q = e.target.value; renderHikTable(); });

    const tip = one("#hint");
    document.addEventListener("mousemove", (e) => {
      const t = e.target.closest("[data-hint]");
      if (!t) { tip.hidden = true; return; }
      tip.textContent = t.dataset.hint; tip.hidden = false;
      tip.style.left = Math.min(e.clientX + 12, innerWidth - 290) + "px"; tip.style.top = e.clientY + 14 + "px";
    });
  }
  function copyLink(btn) {
    const done = () => { btn.textContent = "Link copied"; setTimeout(() => (btn.textContent = "Copy link to this weighing"), 1800); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(location.href).then(done, () => prompt("Copy this link:", location.href));
    else prompt("Copy this link:", location.href);
  }
  function syncHikControls() {
    one("#hik-code").value = state.hikFilter.code; one("#hik-verdict").value = state.hikFilter.verdict; one("#hik-search").value = state.hikFilter.q;
  }
})();
