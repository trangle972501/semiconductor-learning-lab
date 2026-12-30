/* ==========================================================
   Semiconductor Learning Lab — app logic
   Hash routing (#/home, #/fundamentals, ...), EN/VI switch,
   progress stored in localStorage, interactive labs.
   Depends on js/data.js (UI, SECTIONS, LESSONS, ...).
   ========================================================== */
(function () {
  "use strict";

  const LS_LANG = "sll-lang";
  const LS_PROG = "sll-progress";
  const view = document.getElementById("view");
  const nav = document.getElementById("nav");

  // ---------- state ----------
  let lang = localStorage.getItem(LS_LANG) || "vi";
  let progress = loadProgress();
  const S = {
    tab: "wafer",
    waferKey: null,
    equipKey: null,
    proc: 0,
    qi: 0, qs: 0, qa: null, quizDone: false,
    ci: 0, flipped: false
  };
  const PATH = [
    { id: "fundamentals", desc: { en: "Semiconductor, wafer, process", vi: "Bán dẫn, wafer, quy trình" } },
    { id: "equipment",    desc: { en: "Load port, FOUP, EFEM, robot", vi: "Load port, FOUP, EFEM, robot" } },
    { id: "standards",    desc: { en: "SEMI E87 and carrier management", vi: "SEMI E87 và quản lý hộp chứa" } },
    { id: "interactive",  desc: { en: "Maps, simulator, quiz, cards", vi: "Sơ đồ, mô phỏng, quiz, flashcard" } }
  ];

  // ---------- helpers ----------
  function loadProgress() {
    const base = { read: {}, quizBest: 0, cards: {} };
    try { return Object.assign(base, JSON.parse(localStorage.getItem(LS_PROG)) || {}); }
    catch (e) { return base; }
  }
  function saveProgress() {
    try { localStorage.setItem(LS_PROG, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }
  const L = (obj) => (obj && obj[lang] !== undefined ? obj[lang] : (obj && obj.en)) || "";
  const U = (key) => (UI[key] ? UI[key][lang] : key);
  const totalLessons = () => Object.values(LESSONS).reduce((a, b) => a + b.length, 0);
  const currentRoute = () => (location.hash.replace(/^#\/?/, "") || "home");

  // ---------- chrome (brand, nav, footer, language) ----------
  function updateChrome() {
    document.documentElement.lang = lang;
    document.getElementById("brandText").textContent = L(UI.brand);
    document.getElementById("footer").textContent = L(UI.footer);
    const r = currentRoute();
    nav.innerHTML = SECTIONS.map((s) =>
      `<a href="#/${s.id}" class="${s.id === r ? "active" : ""}">${s.icon} ${L(s.title)}</a>`
    ).join("");
    document.querySelectorAll(".lang button").forEach((b) =>
      b.classList.toggle("active", b.dataset.lang === lang));
  }

  function setLang(l) {
    lang = l;
    localStorage.setItem(LS_LANG, l);
    rerender(true);
  }

  // ---------- render ----------
  function render(opts) {
    opts = opts || {};
    const r = currentRoute();
    const sec = SECTIONS.find((s) => s.id === r);
    updateChrome();
    if (!sec) {
      view.innerHTML = `<div class="card"><h2>${U("notFound")}</h2><a href="#/home">← Home</a></div>`;
      return;
    }
    document.title = L(sec.title) + " · Semiconductor Learning Lab";
    const views = {
      home: viewHome,
      fundamentals: () => viewLessons("fundamentals"),
      equipment: () => viewLessons("equipment"),
      standards: () => `<div id="semi-root"></div>`,
      interactive: viewInteractive
    };
    view.innerHTML = views[r]();
    if (r === "standards" && window.SEMI) window.SEMI.mount(document.getElementById("semi-root"));
    if (opts.route) {
      view.classList.remove("fade-in");
      void view.offsetWidth; // restart the entrance animation
      view.classList.add("fade-in");
      window.scrollTo(0, 0);
    }
  }

  // Re-render but keep scroll position (used for in-page actions).
  function rerender(full) {
    const y = window.scrollY;
    render({ route: !!full });
    window.scrollTo(0, y);
  }

  // ---------- Home ----------
  function heroArt() {
    const p = 16, s = 13, R = 112;
    let dies = "";
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
      const x0 = i * p - s / 2, y0 = j * p - s / 2;
      const ok = [[x0, y0], [x0 + s, y0], [x0, y0 + s], [x0 + s, y0 + s]]
        .every(([x, y]) => Math.hypot(x, y) <= R - 6);
      if (ok) dies += `<rect x="${x0}" y="${y0}" width="${s}" height="${s}" rx="1.5" fill="rgba(34,211,238,.16)" stroke="rgba(34,211,238,.5)" stroke-width=".5"/>`;
    }
    return `<svg viewBox="0 0 340 340" aria-hidden="true">
      <g class="spin"><circle cx="170" cy="170" r="165" fill="none" stroke="#22d3ee" stroke-width="1" stroke-dasharray="3 8" opacity=".55"/></g>
      <g class="spin rev"><circle cx="170" cy="170" r="150" fill="none" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="26 12" opacity=".6"/></g>
      <circle cx="170" cy="170" r="${R}" fill="#0f1b30" stroke="#22d3ee" stroke-width="1.5"/>
      <g transform="translate(170 170)">${dies}</g>
      <path d="M -7 ${170 + R - 1} L 0 ${170 + R - 11} L 7 ${170 + R - 1} Z" fill="#fbbf24" transform="translate(0 0)"/>
    </svg>`;
  }

  function viewHome() {
    const read = Object.keys(progress.read).filter((k) => progress.read[k]).length;
    const total = totalLessons();
    const pct = Math.round((read / total) * 100);
    const cardsSeen = Object.keys(progress.cards).length;
    return `
      <section class="hero">
        <div>
          <span class="eyebrow">${U("heroTag")}</span>
          <h1>${U("heroTitle")}</h1>
          <p class="lead">${U("heroText")}</p>
          <div class="actions">
            <a class="btn" href="#/fundamentals">${U("start")}</a>
            <a class="btn ghost" href="#/interactive">${U("openLab")}</a>
          </div>
        </div>
        <div class="hero-art">${heroArt()}</div>
      </section>

      <span class="eyebrow">${U("path")}</span>
      <div class="path" style="margin-bottom:28px">
        ${PATH.map((p) => {
          const sec = SECTIONS.find((s) => s.id === p.id);
          return `<a href="#/${p.id}">${sec.icon} ${L(sec.title)}<span>${L(p.desc)}</span></a>`;
        }).join("")}
      </div>

      <span class="eyebrow">${lang === "vi" ? "Sơ đồ tương tác" : "Interactive diagram"}</span>
      <div class="card" style="padding:0;overflow:hidden;margin-bottom:28px">
        <iframe src="aoi/diagram.html" title="${lang === "vi" ? "Kiến trúc thiết bị AOI (tương tác)" : "AOI equipment architecture (interactive)"}" loading="lazy" style="display:block;width:100%;height:1000px;border:0"></iframe>
      </div>

      <span class="eyebrow">${U("progress")}</span>
      <div class="dash">
        <div class="card">
          <div class="stat-label">${U("lessons")}</div>
          <div class="stat-value">${read}<span style="color:var(--muted);font-size:18px"> / ${total}</span></div>
          <div class="bar"><span style="width:${pct}%"></span></div>
        </div>
        <div class="card">
          <div class="stat-label">${U("quizBest")}</div>
          <div class="stat-value">${progress.quizBest}<span style="color:var(--muted);font-size:18px"> / ${QUIZ.length}</span></div>
          <div class="bar"><span style="width:${(progress.quizBest / QUIZ.length) * 100}%"></span></div>
        </div>
        <div class="card">
          <div class="stat-label">${U("cards")}</div>
          <div class="stat-value">${cardsSeen}<span style="color:var(--muted);font-size:18px"> / ${FLASHCARDS.length}</span></div>
          <div class="bar"><span style="width:${(cardsSeen / FLASHCARDS.length) * 100}%"></span></div>
        </div>
      </div>`;
  }

  // ---------- Lesson pages ----------
  function viewLessons(key) {
    const sec = SECTIONS.find((s) => s.id === key);
    const items = LESSONS[key].map((ls, i) => {
      const done = !!progress.read[ls.id];
      return `
        <article class="card lesson ${done ? "done" : ""}" id="${ls.id}">
          <div class="lesson-head">
            <div>
              <span class="eyebrow">${String(i + 1).padStart(2, "0")} · ${L(sec.title)}</span>
              <h2>${L(ls.title)}</h2>
            </div>
            ${done ? `<span class="badge ok">${U("readDone")}</span>` : ""}
          </div>
          <div class="lesson-body">${L(ls.body)}</div>
          <div class="foot">
            <button class="btn ${done ? "ghost" : ""}" data-action="read" data-id="${ls.id}">
              ${done ? U("readDone") : U("readMark")}
            </button>
          </div>
        </article>`;
    }).join("");
    return `
      <div class="section-head">
        <span class="breadcrumb">~/${key}</span>
        <h1>${L(sec.title)}</h1>
      </div>
      ${items}
      <div style="margin-top:8px"><a class="btn ghost" href="#/interactive">${U("openLab")} →</a></div>`;
  }

  // ---------- Interactive lab ----------
  function viewInteractive() {
    const sec = SECTIONS.find((s) => s.id === "interactive");
    const tabs = [["wafer", "tabWafer"], ["equip", "tabEquip"], ["proc", "tabProc"], ["quiz", "tabQuiz"], ["cards", "tabCards"]];
    let body = "";
    if (S.tab === "wafer") body = labWafer();
    else if (S.tab === "equip") body = labEquip();
    else if (S.tab === "proc") body = labProcess();
    else if (S.tab === "quiz") body = labQuiz();
    else body = labCards();
    return `
      <div class="section-head">
        <span class="breadcrumb">~/interactive</span>
        <h1>${L(sec.title)}</h1>
        <p class="lead">${U("clickHint")}</p>
      </div>
      <div class="tabs">
        ${tabs.map(([k, u]) => `<button data-action="tab" data-tab="${k}" class="${S.tab === k ? "active" : ""}">${U(u)}</button>`).join("")}
      </div>
      ${body}`;
  }

  function infoHTML(kind, key) {
    const map = kind === "wafer" ? WAFER_INFO : EQUIP_INFO;
    const tag = kind === "wafer" ? U("tabWafer") : U("tabEquip");
    if (!key || !map[key]) {
      return `<span class="tag">${tag}</span><h3>${U("clickHint")}</h3>`;
    }
    return `<span class="tag">${tag}</span><h3>${L(map[key].name)}</h3><p>${L(map[key].desc)}</p>`;
  }

  // Wafer map (300 mm) — dies, scribe lanes, edge exclusion, notch
  function waferSVG() {
    const R = 160, pitch = 24, s = 20;
    let dies = "", scribes = "";
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
      const x0 = i * pitch - s / 2, y0 = j * pitch - s / 2;
      const ok = [[x0, y0], [x0 + s, y0], [x0, y0 + s], [x0 + s, y0 + s]]
        .every(([x, y]) => Math.hypot(x, y) <= R - 10);
      if (ok) dies += `<rect class="die hit" data-kind="wafer" data-key="die" x="${x0}" y="${y0}" width="${s}" height="${s}" rx="2"/>`;
    }
    for (let k = -8; k <= 7; k++) {
      const p = (k + 0.5) * pitch;
      scribes += `<line class="scribe hit" data-kind="wafer" data-key="scribe" x1="${p}" y1="${-R}" x2="${p}" y2="${R}"/>`;
      scribes += `<line class="scribe hit" data-kind="wafer" data-key="scribe" x1="${-R}" y1="${p}" x2="${R}" y2="${p}"/>`;
    }
    return `
      <svg viewBox="0 0 400 400" role="img" aria-label="300 mm wafer map">
        <defs><clipPath id="wclip"><circle r="${R}"/></clipPath></defs>
        <g transform="translate(200 200)">
          <circle r="${R + 8}" fill="none" stroke="rgba(34,211,238,.15)" stroke-width="1" stroke-dasharray="2 6"/>
          <circle r="${R}" fill="#0f1b30" stroke="#22d3ee" stroke-width="1.5"/>
          <g clip-path="url(#wclip)">${scribes}</g>
          ${dies}
          <circle class="edge hit" data-kind="wafer" data-key="edge" r="${R - 4}" fill="none" stroke="rgba(251,191,36,.55)" stroke-width="7" stroke-dasharray="4 5"/>
          <g class="hit" data-kind="wafer" data-key="notch">
            <circle cx="0" cy="${R - 4}" r="14" fill="transparent"/>
            <path class="shape" d="M -8 ${R - 1} L 0 ${R - 13} L 8 ${R - 1} Z" fill="#fbbf24"/>
          </g>
          <text class="label" x="0" y="${-R - 14}" text-anchor="middle" fill="#8aa0bf">Ø 300 mm</text>
        </g>
      </svg>`;
  }
  function labWafer() {
    return `<div class="lab">
      <div class="stage">${waferSVG()}</div>
      <div class="card info" id="info">${infoHTML("wafer", S.waferKey)}</div>
    </div>`;
  }

  // Equipment map — load port → EFEM → load lock → chamber
  function labEquip() {
    const box = (key, x, y, w, h, label) => `
      <g class="hit" data-kind="equip" data-key="${key}">
        <rect class="shape" x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
        <text class="label" x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" fill="#e6edf7" font-size="13">${label}</text>
      </g>`;
    const svg = `
      <svg viewBox="0 0 720 260" role="img" aria-label="Semiconductor tool layout">
        <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="#fbbf24"/></marker></defs>
        <line x1="142" y1="130" x2="166" y2="130" stroke="#fbbf24" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="282" y1="130" x2="316" y2="130" stroke="#fbbf24" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="472" y1="130" x2="506" y2="130" stroke="#fbbf24" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="592" y1="130" x2="626" y2="130" stroke="#fbbf24" stroke-width="2" marker-end="url(#arr)"/>
        ${box("foup", 20, 85, 120, 90, "FOUP")}
        ${box("loadport", 170, 75, 110, 110, "Load Port")}
        <g class="hit" data-kind="equip" data-key="efem">
          <rect class="shape" x="320" y="30" width="150" height="200" rx="14" fill="rgba(34,211,238,.05)" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="5 4"/>
          <text class="label" x="395" y="54" text-anchor="middle" fill="#8aa0bf" font-size="12">EFEM</text>
        </g>
        <g class="hit" data-kind="equip" data-key="robot">
          <circle cx="395" cy="140" r="38" fill="transparent"/>
          <circle class="shape" cx="395" cy="140" r="24" fill="#22304d" stroke="#fbbf24" stroke-width="1.5"/>
          <line x1="395" y1="140" x2="395" y2="104" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
          <text class="label" x="395" y="186" text-anchor="middle" fill="#e6edf7" font-size="12">Robot</text>
        </g>
        ${box("loadlock", 510, 85, 80, 90, "Load Lock")}
        ${box("chamber", 630, 60, 75, 140, "Chamber")}
      </svg>`;
    const info = S.equipKey ? infoHTML("equip", S.equipKey) : infoHTML("equip", null);
    return `<div class="lab">
      <div class="stage">${svg}</div>
      <div class="card info" id="info">${info}</div>
    </div>`;
  }

  // Process simulator — cross-section of a trench fill
  function procSVG(s) {
    let out = `<rect x="40" y="190" width="320" height="50" rx="4" fill="#4b5d78"/>`; // Si substrate
    if (s.oxide) {
      if (s.etched) {
        out += `<rect class="pop" x="40" y="160" width="140" height="30" fill="#8fb8e8"/>`;
        out += `<rect class="pop" x="240" y="160" width="120" height="30" fill="#8fb8e8"/>`;
      } else {
        out += `<rect class="pop" x="40" y="160" width="320" height="30" fill="#8fb8e8"/>`;
      }
    }
    if (s.metal) out += `<rect class="pop" x="180" y="160" width="60" height="30" fill="#d97706"/>`;
    if (s.resist) {
      if (s.patterned) {
        out += `<rect class="pop" x="40" y="140" width="140" height="20" fill="#fbbf24"/>`;
        out += `<rect class="pop" x="240" y="140" width="120" height="20" fill="#fbbf24"/>`;
      } else {
        out += `<rect class="pop" x="40" y="140" width="320" height="20" fill="#fbbf24"/>`;
      }
    }
    if (!s.flat) out += `<rect class="pop" x="40" y="140" width="320" height="20" fill="#d97706"/>`;
    return `<svg class="proc-svg" viewBox="0 0 400 260" role="img" aria-label="Cross-section">${out}</svg>`;
  }

  function labProcess() {
    const N = PROCESS_STEPS.length;
    const st = PROCESS_STEPS[S.proc];
    const pills = PROCESS_STEPS.map((p, i) => {
      const cls = i === S.proc ? "on" : i < S.proc ? "past" : "";
      return `<button class="${cls}" data-action="procgo" data-i="${i}" style="font-family:var(--mono);font-size:12px;padding:4px 9px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer">${i + 1}. ${L(p.name)}</button>`;
    }).join("");
    const legend = [["#4b5d78", "Si"], ["#8fb8e8", "SiO₂"], ["#fbbf24", "Photoresist"], ["#d97706", "Cu / metal"]]
      .map(([c, t]) => `<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)"><i style="width:10px;height:10px;border-radius:3px;background:${c};display:inline-block"></i>${t}</span>`)
      .join(" ");
    return `<div class="lab">
      <div class="stage">
        <div class="proc-steps" style="gap:6px">${pills}</div>
        ${procSVG(st.state)}
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px">${legend}</div>
        <div class="controls">
          <button class="btn ghost" data-action="procprev" ${S.proc === 0 ? "disabled" : ""}>${U("prev")}</button>
          <button class="btn" data-action="procnext" ${S.proc === N - 1 ? "disabled" : ""}>${U("next")}</button>
          <button class="btn ghost" data-action="procreset">${U("reset")}</button>
        </div>
      </div>
      <div class="card info">
        <span class="tag">${U("step")} ${S.proc + 1} ${U("stepOf")} ${N}</span>
        <h3>${L(st.name)}</h3>
        <p>${L(st.desc)}</p>
      </div>
    </div>`;
  }

  // Quiz
  function labQuiz() {
    const N = QUIZ.length;
    if (S.quizDone) {
      const pct = Math.round((S.qs / N) * 100);
      return `<div class="lab">
        <div class="stage" style="text-align:center;padding:40px 20px">
          <span class="eyebrow">${U("quizDone")}</span>
          <div class="big-score">${S.qs} / ${N}</div>
          <p class="lead" style="margin:10px auto 22px">${pct}%</p>
          <button class="btn" data-action="qrestart">${U("retry")}</button>
        </div>
        <div class="card info"><span class="tag">${U("score")}</span><h3>${U("quizBest")}: ${progress.quizBest} / ${N}</h3></div>
      </div>`;
    }
    const q = QUIZ[S.qi];
    const opts = L(q.options);
    const answered = S.qa !== null;
    const correct = answered && S.qa === q.answer;
    const fb = answered ? (correct ? `<span class="feedback ok">✔ ${U("correct")}</span>` : `<span class="feedback bad">✘ ${U("wrong")}</span>`) : "";
    return `<div class="lab">
      <div class="stage" style="padding:22px">
        <div class="progress-line">${S.qi + 1} / ${N} · ${U("score")}: ${S.qs}</div>
        <div class="q-title">${L(q.q)}</div>
        ${opts.map((o, i) => {
          let c = "";
          if (answered) { if (i === q.answer) c = "right"; else if (i === S.qa) c = "wrong"; }
          return `<button class="opt ${c}" data-action="qans" data-i="${i}" ${answered ? "disabled" : ""}>${o}</button>`;
        }).join("")}
        <div style="min-height:28px">${fb}</div>
        <div class="controls">
          ${answered ? `<button class="btn" data-action="qnext">${S.qi + 1 < N ? U("next") : U("quizDone")}</button>` : ""}
        </div>
      </div>
      <div class="card info">
        <span class="tag">${U("tabQuiz")}</span>
        <h3>${U("score")}: ${S.qs} / ${N}</h3>
        <p>${answered ? L(q.exp) : ""}</p>
      </div>
    </div>`;
  }

  // Flashcards
  function labCards() {
    const N = FLASHCARDS.length;
    const c = FLASHCARDS[S.ci];
    const seen = Object.keys(progress.cards).length;
    return `<div class="lab">
      <div class="stage">
        <div class="progress-line">${U("cardOf")} ${S.ci + 1} / ${N}</div>
        <div class="flip-wrap" data-action="flip">
          <div class="flip ${S.flipped ? "is-flipped" : ""}" id="flip">
            <div class="face">
              <span class="small">TERM</span>
              <div class="term">${L(c.term)}</div>
              <p style="color:var(--muted);font-size:13px;margin-top:14px">${U("flipHint")}</p>
            </div>
            <div class="face back">
              <span class="small">DEFINITION</span>
              <div class="def">${L(c.def)}</div>
            </div>
          </div>
        </div>
        <div class="controls">
          <button class="btn ghost" data-action="cprev">${U("prev")}</button>
          <button class="btn" data-action="cnext">${U("next")}</button>
        </div>
      </div>
      <div class="card info">
        <span class="tag">${U("cards")}</span>
        <h3>${seen} / ${N}</h3>
        <p>${U("cards")}</p>
      </div>
    </div>`;
  }

  // ---------- selection (wafer / equipment parts) ----------
  function select(kind, key) {
    if (kind === "wafer") S.waferKey = key;
    else S.equipKey = key;
    document.querySelectorAll(`.hit[data-kind="${kind}"]`).forEach((el) =>
      el.classList.toggle("sel", el.dataset.key === key));
    const info = document.getElementById("info");
    if (info) info.innerHTML = infoHTML(kind, key);
  }

  // ---------- event handling ----------
  view.addEventListener("click", (e) => {
    const act = e.target.closest("[data-action]");
    if (act) { handleAction(act.dataset.action, act); return; }
    const hit = e.target.closest(".hit[data-kind]");
    if (hit) select(hit.dataset.kind, hit.dataset.key);
  });

  view.addEventListener("mouseover", (e) => {
    const hit = e.target.closest(".hit[data-kind]");
    if (hit && hit.dataset.key !== (hit.dataset.kind === "wafer" ? S.waferKey : S.equipKey)) {
      select(hit.dataset.kind, hit.dataset.key);
    }
  });

  function handleAction(action, el) {
    const N_PROC = PROCESS_STEPS.length, N_Q = QUIZ.length, N_C = FLASHCARDS.length;
    switch (action) {
      case "read": {
        const id = el.dataset.id;
        progress.read[id] = !progress.read[id];
        if (!progress.read[id]) delete progress.read[id];
        saveProgress();
        rerender(false);
        break;
      }
      case "tab":
        S.tab = el.dataset.tab; rerender(false); break;
      case "procgo":
        S.proc = +el.dataset.i; rerender(false); break;
      case "procprev":
        S.proc = Math.max(0, S.proc - 1); rerender(false); break;
      case "procnext":
        S.proc = Math.min(N_PROC - 1, S.proc + 1); rerender(false); break;
      case "procreset":
        S.proc = 0; rerender(false); break;
      case "qans": {
        if (S.qa !== null) return;
        const q = QUIZ[S.qi];
        S.qa = +el.dataset.i;
        if (S.qa === q.answer) S.qs++;
        rerender(false);
        break;
      }
      case "qnext":
        if (S.qi + 1 >= N_Q) {
          S.quizDone = true;
          progress.quizBest = Math.max(progress.quizBest, S.qs);
          saveProgress();
        } else {
          S.qi++; S.qa = null;
        }
        rerender(false);
        break;
      case "qrestart":
        S.qi = 0; S.qs = 0; S.qa = null; S.quizDone = false; rerender(false); break;
      case "flip": {
        S.flipped = !S.flipped;
        const f = document.getElementById("flip");
        if (f) f.classList.toggle("is-flipped", S.flipped);
        if (S.flipped) { progress.cards[S.ci] = true; saveProgress(); }
        break;
      }
      case "cprev":
        S.ci = (S.ci - 1 + N_C) % N_C; S.flipped = false; rerender(false); break;
      case "cnext":
        S.ci = (S.ci + 1) % N_C; S.flipped = false; rerender(false); break;
    }
  }

  // Language switch
  document.querySelector(".lang").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-lang]");
    if (b) setLang(b.dataset.lang);
  });

  window.addEventListener("hashchange", () => render({ route: true }));

  // Shared with js/semi.js so the standards viewer follows the EN/VI switch.
  window.SLL = { lang: () => lang };

  // Load editable content (JSON) into the globals used by the views.
  function loadContent() {
    const get = (path) => fetch(path, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(path + " (HTTP " + r.status + ")");
      return r.json();
    });
    return Promise.all([get("content/fundamentals.json"), get("content/equipment.json")])
      .then(([f, e]) => {
        LESSONS.fundamentals = f.lessons;
        LESSONS.equipment = e.lessons;
        Object.assign(WAFER_INFO, f.waferParts);
        Object.assign(EQUIP_INFO, e.parts);
        QUIZ.push(...f.quiz);
        FLASHCARDS.push(...f.flashcards);
        PROCESS_STEPS.push(...f.processSteps);
      });
  }

  // Boot
  document.documentElement.lang = lang;
  loadContent().then(
    () => render({ route: true }),
    (err) => {
      view.innerHTML = `<div class="card"><p>${L({
        en: "Could not load course content. Open the site through a local server (for example: python3 -m http.server) instead of opening the file directly.",
        vi: "Không tải được nội dung khóa học. Hãy mở trang qua máy chủ cục bộ (ví dụ: python3 -m http.server) thay vì mở trực tiếp file."
      })}</p><p class="breadcrumb">${err.message}</p></div>`;
    }
  );
})();
