/* ==========================================================
   SEMI standards viewer (E87, E84 ...).
   Reads content/standards/index.json for the list of standards,
   then content/standards/<id>.json for each one. Each standard
   lists its tabs in JSON ("tabs"), and each tab id maps to a
   renderer below. Content is edited in JSON, not here.
   Mounted by js/app.js into #semi-root.
   ========================================================== */
(function () {
  "use strict";

  const INDEX_SRC = "content/standards/index.json";
  let index = null;
  let indexErr = null;
  let indexPromise = null;
  const cache = {};
  let data = null; // currently shown standard

  const st = {
    std: null,
    tab: null,
    // E87 simulator state
    step: 0, port: "RTL", access: "MANUAL", sim: null, slots: null, group: "all",
    // E84 state
    sig: "all", seq: 0,
    // E30 message stream filter
    stream: "all",
    // quiz state (shared)
    qi: 0, qs: 0, qa: null, qdone: false
  };

  const T = {
    tabs: {
      overview: { en: "Overview", vi: "Tổng quan" },
      lifecycle: { en: "Carrier lifecycle", vi: "Vòng đời hộp" },
      ports: { en: "Load port states", vi: "Trạng thái port" },
      access: { en: "Access mode", vi: "Chế độ truy cập" },
      slots: { en: "Slot map", vi: "Slot map" },
      services: { en: "Services", vi: "Service" },
      signals: { en: "Signals", vi: "Tín hiệu" },
      sequence: { en: "Handoff sequence", vi: "Trình tự bàn giao" },
      timing: { en: "Timers", vi: "Thời gian" },
      pins: { en: "Connector pins", vi: "Chân đầu nối" },
      connection: { en: "Connection states", vi: "Trạng thái kết nối" },
      procedures: { en: "Procedures", vi: "Thủ tục" },
      formats: { en: "Message format", vi: "Định dạng message" },
      timers: { en: "Timers & settings", vi: "Bộ đếm & thông số" },
      communications: { en: "Communications", vi: "Liên lạc" },
      control: { en: "Control (ON/OFF-LINE)", vi: "Điều khiển (ON/OFF-LINE)" },
      processing: { en: "Processing states", vi: "Trạng thái xử lý" },
      capabilities: { en: "Capabilities", vi: "Khả năng GEM" },
      messages: { en: "Message streams", vi: "Bảng message" },
      quiz: { en: "Quiz", vi: "Quiz" }
    },
    states: { en: "States", vi: "Các trạng thái" },
    transTable: { en: "Transition table", vi: "Bảng chuyển trạng thái" },
    colFromState: { en: "From", vi: "Từ" },
    colTrigger: { en: "Trigger", vi: "Kích hoạt" },
    colToState: { en: "To", vi: "Đến" },
    colAction: { en: "Action", vi: "Hành động" },
    colCode: { en: "Code", vi: "Mã" },
    colMsg: { en: "Name", vi: "Tên" },
    colDir: { en: "Direction", vi: "Chiều" },
    dirNote: { en: "H = host, E = equipment. → means sent to, ← means received from, ↔ both ways.", vi: "H = host, E = thiết bị. → là gửi đến, ← là nhận từ, ↔ là hai chiều." },
    purposeLbl: { en: "Purpose", vi: "Mục đích" },
    messagesLbl: { en: "Messages", vi: "Message" },
    streamAll: { en: "All streams", vi: "Tất cả stream" },
    step: { en: "Step", vi: "Bước" },
    of: { en: "of", vi: "trên" },
    prev: { en: "← Previous", vi: "← Trước" },
    next: { en: "Next →", vi: "Tiếp →" },
    reset: { en: "Reset", vi: "Đặt lại" },
    portState: { en: "Port state", vi: "Trạng thái port" },
    carrierId: { en: "Carrier ID status", vi: "Trạng thái Carrier ID" },
    slotMap: { en: "Slot map status", vi: "Trạng thái slot map" },
    accessing: { en: "Accessing status", vi: "Trạng thái truy cập" },
    none: { en: "— not present", vi: "— chưa có" },
    glossary: { en: "Glossary: all states", vi: "Thuật ngữ: tất cả trạng thái" },
    related: { en: "Related standards", vi: "Tiêu chuẩn liên quan" },
    flashcards: { en: "Flashcards", vi: "Flashcard" },
    allows: { en: "Allowed", vi: "Được phép" },
    blocks: { en: "Not allowed", vi: "Không được phép" },
    transitions: { en: "Transitions", vi: "Các chuyển trạng thái" },
    selectNode: { en: "Click a state to read about it.", vi: "Nhấn một trạng thái để đọc mô tả." },
    opHand: { en: "Operator moves carrier by hand", vi: "Vận hành viên đưa hộp bằng tay" },
    opAmhs: { en: "AMHS moves carrier (automated)", vi: "AMHS đưa hộp (tự động)" },
    simOk: { en: "✔ Allowed in this access mode.", vi: "✔ Được phép ở chế độ truy cập này." },
    simAlarm: { en: "⚠ AccessModeViolation alarm: a manual transfer is not allowed in AUTO.", vi: "⚠ Cảnh báo AccessModeViolation: thao tác thủ công không được phép ở AUTO." },
    simBlock: { en: "⛔ Blocked: an automated (AMHS) transfer is not allowed in MANUAL.", vi: "⛔ Bị chặn: truyền tự động (AMHS) không được phép ở MANUAL." },
    simHint: { en: "Press a button to test the rule.", vi: "Nhấn một nút để thử quy tắc." },
    slotHint: { en: "Click a slot to change its value. This is a learning simulation, not a live tool.", vi: "Nhấn một khe để đổi giá trị. Đây là mô phỏng để học, không phải thiết bị thật." },
    correct: { en: "Correctly occupied", vi: "Đúng vị trí" },
    errors: { en: "Errors (must be resolved)", vi: "Lỗi (cần xử lý)" },
    all: { en: "All", vi: "Tất cả" },
    groups: {
      carrier: { en: "Carrier", vi: "Hộp" },
      port: { en: "Port", vi: "Port" },
      access: { en: "Access", vi: "Truy cập" }
    },
    sigGroups: {
      connection: { en: "Connection", vi: "Kết nối" },
      request: { en: "Request", vi: "Yêu cầu" },
      ack: { en: "Acknowledge", vi: "Xác nhận" },
      option: { en: "Option", vi: "Tùy chọn" },
      safety: { en: "Safety", vi: "An toàn" },
      interbay: { en: "Interbay only", vi: "Chỉ liên xưởng" }
    },
    active: { en: "Active", vi: "Chủ động" },
    passive: { en: "Passive", vi: "Bị động" },
    sideLabel: { active: { en: "Active", vi: "Chủ động" }, passive: { en: "Passive", vi: "Bị động" }, delay: { en: "Delay", vi: "Độ trễ" } },
    signalStates: { en: "Signal states after this step", vi: "Trạng thái tín hiệu sau bước này" },
    sigLegend: { en: "Lit = ON. Gold border = changed in this step. HO_AVBL and ES are ON during normal operation.", vi: "Sáng = ON. Viền vàng = đổi ở bước này. HO_AVBL và ES là ON khi hoạt động bình thường." },
    zones: { en: "Zones (time intervals)", vi: "Các vùng thời gian (zone)" },
    colSignal: { en: "Signal", vi: "Tín hiệu" },
    colGroup: { en: "Group", vi: "Nhóm" },
    colDesc: { en: "Description", vi: "Mô tả" },
    colSide: { en: "Side", vi: "Phía" },
    colFrom: { en: "From", vi: "Từ" },
    colTo: { en: "To", vi: "Đến" },
    colRange: { en: "Range (s)", vi: "Khoảng (s)" },
    colTyp: { en: "Typical (s)", vi: "Thông thường (s)" },
    colPassive: { en: "Passive side", vi: "Phía bị động" },
    colActive: { en: "Active side", vi: "Phía chủ động" },
    colNote: { en: "Note", vi: "Ghi chú" },
    quizDone: { en: "Quiz finished", vi: "Hoàn thành quiz" },
    retry: { en: "Try again", vi: "Làm lại" },
    correctMsg: { en: "Correct!", vi: "Chính xác!" },
    wrongMsg: { en: "Not quite.", vi: "Chưa đúng." },
    score: { en: "Score", vi: "Điểm" },
    loadErr: {
      en: "Could not load the standards content. Open the site through a local server (for example: python3 -m http.server) instead of opening the file directly.",
      vi: "Không tải được nội dung tiêu chuẩn. Hãy mở trang qua máy chủ cục bộ (ví dụ: python3 -m http.server) thay vì mở trực tiếp file."
    }
  };

  const lang = () => (window.SLL ? window.SLL.lang() : "vi");
  const L = (o) => {
    if (o === undefined || o === null) return "";
    if (typeof o !== "object") return String(o);
    return o[lang()] !== undefined ? o[lang()] : o.en;
  };
  const find = (arr, id) => (arr || []).find((x) => x.id === id);

  // ---------- loading ----------
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!indexPromise) {
      indexPromise = fetch(INDEX_SRC, { cache: "no-cache" })
        .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then((j) => { index = j; return j; })
        .catch((e) => { indexErr = e; });
    }
    return indexPromise;
  }

  function loadStd(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    const entry = index.standards.find((s) => s.id === id);
    return fetch("content/standards/" + entry.file, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((j) => { cache[id] = j; return j; });
  }

  function selectStd(id) {
    data = cache[id];
    if (st.std !== id) {
      st.std = id;
      st.tab = data.tabs[0];
      st.step = 0; st.seq = 0; st.sig = "all"; st.sim = null; st.slots = null; st.group = "all";
      st.qi = 0; st.qs = 0; st.qa = null; st.qdone = false;
    }
    if (!data.tabs.includes(st.tab)) st.tab = data.tabs[0];
  }

  // ---------- public API ----------
  window.SEMI = {
    mount(root) {
      if (!root) return;
      root.innerHTML = `<div class="card"><p>…</p></div>`;
      loadIndex()
        .then(() => {
          if (indexErr || !index) throw indexErr || new Error("index");
          const id = st.std || index.standards[0].id;
          return loadStd(id).then(() => selectStd(id));
        })
        .then(() => draw(root))
        .catch(() => { root.innerHTML = `<div class="card"><p>${L(T.loadErr)}</p></div>`; });
    }
  };

  // A child standard (parent set in index.json) belongs to its parent's family.
  const rootOf = (id) => {
    const e = index.standards.find((s) => s.id === id);
    return e && e.parent ? e.parent : id;
  };
  const navBtn = (s, on, child) =>
    `<button class="std-btn${child ? " child" : ""}${on ? " on" : ""}" data-act="std" data-s="${s.id}">${L(s.label)}</button>`;

  function draw(root) {
    // Side navigation: one group per standard family. Only the open family
    // (the one containing the current standard) shows its sub-standards.
    const top = rootOf(st.std);
    const nav = index.standards.filter((s) => !s.parent).map((fam) => {
      const kids = index.standards.filter((s) => s.parent === fam.id);
      const open = fam.id === top;
      const kidsHTML = open && kids.length
        ? `<div class="std-kids">${kids.map((k) => navBtn(k, k.id === st.std, true)).join("")}</div>`
        : "";
      return `<div class="std-group${open ? " open" : ""}">${navBtn(fam, fam.id === st.std, false)}${kidsHTML}</div>`;
    }).join("");
    const tabs = data.tabs.map((k) =>
      `<button class="${st.tab === k ? "active" : ""}" data-act="tab" data-tab="${k}">${L(T.tabs[k])}</button>`).join("");
    const body = RENDER[st.tab] ? RENDER[st.tab]() : "";

    root.innerHTML = `
      <div class="std-layout">
        <aside class="std-nav" aria-label="SEMI standards">${nav}</aside>
        <div class="std-main">
          <section class="semi-head">
            <span class="eyebrow">${data.code} · ${data.revision}</span>
            <h1>${L(data.name)}</h1>
            <p class="lead">${L(data.overview)}</p>
            <p class="breadcrumb">${L(data.verifyNote)}</p>
          </section>
          <div class="tabs semi-tabs">${tabs}</div>
          <div class="semi-body">${body}</div>
        </div>
      </div>`;

    root.onclick = (e) => {
      const el = e.target.closest("[data-act]");
      if (!el) return;
      if (el.dataset.act === "std") {
        const id = el.dataset.s;
        if (id === st.std) return;
        loadStd(id).then(() => { selectStd(id); draw(root); });
        return;
      }
      act(el);
      draw(root);
    };
  }

  // ---------- actions ----------
  function act(el) {
    const a = el.dataset.act;
    switch (a) {
      case "tab": st.tab = el.dataset.tab; break;
      case "stepPrev": st.step = Math.max(0, st.step - 1); break;
      case "stepNext": st.step = Math.min(data.lifecycle.length - 1, st.step + 1); break;
      case "stepGo": st.step = +el.dataset.i; break;
      case "port": st.port = el.dataset.id; break;
      case "access": st.access = el.dataset.m; st.sim = null; break;
      case "sim": {
        const who = el.dataset.who;
        const ok = (who === "hand" && st.access === "MANUAL") || (who === "amhs" && st.access === "AUTO");
        const alarm = who === "hand" && st.access === "AUTO";
        st.sim = { ok, alarm, who };
        break;
      }
      case "slot": {
        const cur = st.slots[+el.dataset.i];
        const order = data.slotMapValues.map((v) => v.code);
        st.slots[+el.dataset.i] = order[(order.indexOf(cur) + 1) % order.length];
        break;
      }
      case "slotReset": st.slots = defaultSlots(); break;
      case "group": st.group = el.dataset.g; break;
      case "sig": st.sig = el.dataset.f; break;
      case "stream": st.stream = el.dataset.s; break;
      case "seqPrev": st.seq = Math.max(0, st.seq - 1); break;
      case "seqNext": st.seq = Math.min(data.sequence.steps.length - 1, st.seq + 1); break;
      case "seqGo": st.seq = +el.dataset.i; break;
      case "qans": {
        if (st.qa !== null) break;
        const q = data.quiz[st.qi];
        st.qa = +el.dataset.i;
        if (st.qa === q.answer) st.qs++;
        break;
      }
      case "qnext":
        if (st.qi + 1 >= data.quiz.length) st.qdone = true;
        else { st.qi++; st.qa = null; }
        break;
      case "qrestart": st.qi = 0; st.qs = 0; st.qa = null; st.qdone = false; break;
    }
  }

  // ---------- shared visuals ----------
  const ARROW = `<defs><marker id="semiArr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#fbbf24"/></marker></defs>`;

  function systemSVG() {
    const vi = lang() === "vi";
    const box = (x, title, sub) => `
      <rect x="${x}" y="18" width="150" height="66" rx="12" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
      <text x="${x + 75}" y="46" text-anchor="middle" fill="#e6edf7" font-size="14" font-weight="700">${title}</text>
      <text x="${x + 75}" y="66" text-anchor="middle" fill="#8aa0bf" font-size="11">${sub}</text>`;
    return `
      <svg viewBox="0 0 800 110" role="img" aria-label="E87 system overview">${ARROW}
        ${box(10, "Host (MES)", vi ? "Lập kế hoạch lot" : "Plans lots")}
        ${box(210, vi ? "Thiết bị" : "Equipment", vi ? "Tool xử lý" : "Process tool")}
        ${box(410, "Load Port", vi ? "Điểm gắn hộp" : "Docking point")}
        ${box(610, "FOUP", vi ? "25 wafer · CarrierID" : "25 wafers · CarrierID")}
        <line x1="160" y1="51" x2="208" y2="51" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="360" y1="51" x2="408" y2="51" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="560" y1="51" x2="608" y2="51" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <text x="184" y="40" text-anchor="middle" fill="#8aa0bf" font-size="10">SECS-II</text>
        <text x="384" y="40" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "dịch vụ" : "services"}</text>
        <text x="584" y="40" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "vật lý" : "physical"}</text>
        <text x="400" y="104" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "Host ra lệnh bằng service · thiết bị báo cáo bằng trạng thái và sự kiện" : "Host sends services · equipment reports states and events"}</text>
      </svg>`;
  }

  function pioSVG() {
    const vi = lang() === "vi";
    const box = (x, t, s) => `
      <rect x="${x}" y="40" width="200" height="70" rx="12" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
      <text x="${x + 100}" y="68" text-anchor="middle" fill="#e6edf7" font-size="14" font-weight="700">${t}</text>
      <text x="${x + 100}" y="90" text-anchor="middle" fill="#8aa0bf" font-size="11">${s}</text>`;
    return `
      <svg viewBox="0 0 800 150" role="img" aria-label="PI/O overview">${ARROW}
        ${box(10, vi ? "Chủ động (AMHS)" : "Active (AMHS)", vi ? "Xe đưa hộp" : "Vehicle moves carrier")}
        ${box(590, vi ? "Bị động (load port)" : "Passive (load port)", vi ? "Nhận hoặc trao hộp" : "Receives or gives carrier")}
        <line x1="212" y1="62" x2="588" y2="62" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="588" y1="98" x2="212" y2="98" stroke="#22d3ee" stroke-width="2" marker-end="url(#semiArr)"/>
        <text x="400" y="54" text-anchor="middle" fill="#e6edf7" font-size="12">A→P: VALID, CS_0/1, TR_REQ, BUSY, COMPT, CONT</text>
        <text x="400" y="122" text-anchor="middle" fill="#e6edf7" font-size="12">P→A: L_REQ, U_REQ, READY, HO_AVBL, ES</text>
        <text x="400" y="144" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "Chỉ bàn giao hộp tự động · host không tham gia" : "Automated carrier handoff only · host is not involved"}</text>
      </svg>`;
  }

  const glossaryGroups = () => [["carrierId", data.states.carrierId], ["slotMap", data.states.slotMap], ["accessing", data.states.accessing], ["association", data.states.association], ["reservation", data.states.reservation]];

  // ---------- Overview (both standards) ----------
  function overviewHTML() {
    const family = data.id.split("-")[0];
    const diagram = data.id === "e84" ? pioSVG() : family === "e30" ? gemSVG() : family === "e37" ? hsmsSVG() : systemSVG();
    const analogy = `<div class="card callout"><span class="tag">${lang() === "vi" ? "Ví dụ dễ hiểu" : "Easy analogy"}</span><p>${L(data.analogy)}</p></div>`;
    const lessons = data.lessons.map((ls) => `
      <article class="card lesson"><h2>${L(ls.title)}</h2><div class="lesson-body">${L(ls.body)}</div></article>`).join("");
    const gloss = data.states ? `<h2 class="section-title">${L(T.glossary)}</h2>` + glossaryGroups().map(([key, arr]) => `
      <div class="gloss-group"><h3>${key}</h3>
        <div class="grid">${arr.map((s) => `
          <div class="card mini"><span class="badge">${s.id}</span><h3>${L(s.name)}</h3><p>${L(s.desc)}</p></div>`).join("")}
        </div></div>`).join("") : "";
    const cards = `<div class="grid">${(data.flashcards || []).map((f) => `
      <div class="card mini"><h3>${L(f.term)}</h3><p>${L(f.def)}</p></div>`).join("")}</div>`;
    const related = `<div class="grid">${data.related.map((r) => `<div class="card mini"><h3>${L(r.name)}</h3><p>${L(r.desc)}</p></div>`).join("")}</div>`;
    return `
      <div class="card semi-visual">${diagram}</div>
      ${analogy}
      ${lessons}
      ${gloss}
      <h2 class="section-title">${L(T.flashcards)}</h2>
      ${cards}
      <h2 class="section-title">${L(T.related)}</h2>
      ${related}`;
  }

  // ---------- E87: lifecycle ----------
  const CHIP = (v) => {
    if (!v) return "dim";
    if (v === "OK" || v === "COMPLETE") return "ok";
    if (v === "WAITING" || v === "IN_ACCESS") return "warn";
    if (v === "FAILED" || v === "STOPPED") return "bad";
    return "";
  };

  function lifecycleHTML() {
    const steps = data.lifecycle;
    const s = steps[st.step];
    const pills = steps.map((x, i) => `
      <button class="${i === st.step ? "on" : i < st.step ? "past" : ""}" data-act="stepGo" data-i="${i}">${i + 1}. ${L(x.title)}</button>`).join("");
    const port = find(data.portStates.nodes, s.state.port);
    const pick = (group, id) => {
      const obj = find(data.states[group], id);
      return obj ? { label: L(obj.name), cls: CHIP(id) } : { label: L(T.none), cls: "dim" };
    };
    const rows = [
      [T.portState, port ? { label: L(port.name), cls: "" } : { label: L(T.none), cls: "dim" }],
      [T.carrierId, pick("carrierId", s.state.carrierId)],
      [T.slotMap, pick("slotMap", s.state.slotMap)],
      [T.accessing, pick("accessing", s.state.accessing)]
    ];
    return `
      <div class="semi-lab">
        <div class="pill-row">${pills}</div>
        <div class="card lab-card">
          <span class="tag">${L(T.step)} ${st.step + 1} ${L(T.of)} ${steps.length}</span>
          <h2>${L(s.title)}</h2>
          <p class="lead">${L(s.note)}</p>
          <div class="chips">
            ${rows.map(([k, v]) => `
              <div class="chip-row"><span class="chip-key">${L(k)}</span><span class="chip ${v.cls}">${v.label}</span></div>`).join("")}
          </div>
          <div class="controls">
            <button class="btn ghost" data-act="stepPrev" ${st.step === 0 ? "disabled" : ""}>${L(T.prev)}</button>
            <button class="btn" data-act="stepNext" ${st.step === steps.length - 1 ? "disabled" : ""}>${L(T.next)}</button>
          </div>
        </div>
      </div>`;
  }

  // ---------- E87: load port states ----------
  function portSVG() {
    const W = 190, H = 56;
    const nodes = data.portStates.nodes;
    const edges = data.portStates.edges;
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const c = (n) => ({ x: n.x + W / 2, y: n.y + H / 2 });
    let lines = "";
    edges.forEach((e) => {
      const a = c(byId[e.from]), b = c(byId[e.to]);
      const rev = edges.some((x) => x.from === e.to && x.to === e.from);
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const ox = rev ? (-dy / len) * 14 : 0, oy = rev ? (dx / len) * 14 : 0;
      lines += `<line x1="${a.x + ox}" y1="${a.y + oy}" x2="${b.x + ox}" y2="${b.y + oy}" stroke="#fbbf24" stroke-width="1.8" marker-end="url(#semiArr)"/>`;
    });
    const boxes = nodes.map((n) => {
      const on = n.id === st.port;
      return `
        <g class="hit" data-act="port" data-id="${n.id}" style="cursor:pointer">
          <rect x="${n.x}" y="${n.y}" width="${W}" height="${H}" rx="12" fill="${on ? "rgba(34,211,238,.18)" : "#16243d"}" stroke="${on ? "#fbbf24" : "#22d3ee"}" stroke-width="${on ? 2.5 : 1.3}"/>
          <text x="${n.x + W / 2}" y="${n.y + H / 2 + 4}" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="700">${L(n.name)}</text>
        </g>`;
    }).join("");
    return `<svg viewBox="0 0 820 300" role="img" aria-label="Load port transfer states">${ARROW}${lines}${boxes}</svg>`;
  }

  function byName(id) {
    const n = find(data.portStates.nodes, id);
    return n ? L(n.name) : id;
  }

  function portsHTML() {
    const node = find(data.portStates.nodes, st.port) || data.portStates.nodes[0];
    const related = data.portStates.edges.filter((e) => e.from === node.id || e.to === node.id)
      .map((e) => `<li><b>${byName(e.from)} → ${byName(e.to)}</b>: ${L(e.label)}</li>`).join("");
    return `
      <div class="semi-lab">
        <div class="card stage-card">${portSVG()}</div>
        <div class="card lab-card">
          <span class="tag">${L(T.portState)}</span>
          <h2>${L(node.name)}</h2>
          <p class="lead">${L(node.desc)}</p>
          <h3>${L(T.transitions)}</h3>
          <ul class="plain">${related}</ul>
          <p class="breadcrumb">${L(data.portStates.note)}</p>
        </div>
      </div>
      <p class="breadcrumb">${L(T.selectNode)}</p>`;
  }

  // ---------- E87: access mode ----------
  function accessHTML() {
    const mode = find(data.accessModes, st.access);
    const sim = st.sim;
    let result = `<p class="breadcrumb">${L(T.simHint)}</p>`;
    if (sim) {
      const cls = sim.ok ? "ok" : "bad";
      const text = sim.ok ? L(T.simOk) : sim.alarm ? L(T.simAlarm) : L(T.simBlock);
      result = `<p class="sim-result ${cls}">${text}</p>`;
    }
    const list = (arr) => `<ul class="plain">${(L(arr) || []).map((x) => `<li>${x}</li>`).join("")}</ul>`;
    return `
      <div class="semi-lab">
        <div class="card lab-card">
          <span class="tag">${L(T.tabs.access)}</span>
          <div class="pill-row">
            ${data.accessModes.map((m) => `<button class="${m.id === st.access ? "on" : ""}" data-act="access" data-m="${m.id}">${m.id}</button>`).join("")}
          </div>
          <h3>${L(mode.name)}</h3>
          <div class="two-col">
            <div><h4>✔ ${L(T.allows)}</h4>${list(mode.allows)}</div>
            <div><h4>✘ ${L(T.blocks)}</h4>${list(mode.blocks)}</div>
          </div>
        </div>
        <div class="card lab-card">
          <span class="tag">${lang() === "vi" ? "Thử ngay" : "Try it"}</span>
          <div class="controls">
            <button class="btn" data-act="sim" data-who="hand">${L(T.opHand)}</button>
            <button class="btn amber" data-act="sim" data-who="amhs">${L(T.opAmhs)}</button>
          </div>
          ${result}
        </div>
      </div>`;
  }

  // ---------- E87: slot map ----------
  function defaultSlots() {
    return Array(25).fill(3); // all CORRECTLY OCCUPIED
  }

  function slotsHTML() {
    if (!st.slots) st.slots = defaultSlots();
    const vals = data.slotMapValues;
    const valOf = (code) => vals.find((v) => v.code === code) || vals[0];
    const rows = [];
    for (let i = 25; i >= 1; i--) {
      const v = valOf(st.slots[i - 1]);
      rows.push(`<button class="slot-row" data-act="slot" data-i="${i - 1}" style="background:${v.color}">
        <span class="slot-n">${i}</span><span class="slot-name">${L(v.name)}</span></button>`);
    }
    const counts = st.slots.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {});
    const errCount = st.slots.filter((c) => c === 4 || c === 5).length;
    const legend = vals.map((v) => `<li><span class="swatch" style="background:${v.color}"></span><b>${L(v.name)}</b> — ${L(v.desc)}</li>`).join("");
    return `
      <div class="semi-lab">
        <div class="card lab-card">
          <span class="tag">${L(T.tabs.slots)} · FOUP (25)</span>
          <div class="foup">${rows.join("")}</div>
          <p class="breadcrumb">${L(T.slotHint)}</p>
          <div class="controls"><button class="btn ghost" data-act="slotReset">${L(T.reset)}</button></div>
        </div>
        <div class="card lab-card">
          <div class="stat-row">
            <div><div class="stat-label">${L(T.correct)}</div><div class="stat-value">${counts[3] || 0}</div></div>
            <div><div class="stat-label">${L(T.errors)}</div><div class="stat-value ${errCount ? "bad" : ""}">${errCount}</div></div>
          </div>
          <ul class="plain legend">${legend}</ul>
        </div>
      </div>`;
  }

  // ---------- E87: services ----------
  function servicesHTML() {
    const groups = ["all", "carrier", "port", "access"];
    const label = (g) => (g === "all" ? L(T.all) : L(T.groups[g]));
    const filters = groups.map((g) => `<button class="${st.group === g ? "on" : ""}" data-act="group" data-g="${g}">${label(g)}</button>`).join("");
    const list = data.services.filter((s) => st.group === "all" || s.group === st.group).map((s) => `
      <div class="card mini">
        <div class="svc-head"><span class="svc-name">${s.name}</span><span class="badge">${s.type}</span><span class="badge">${L(T.groups[s.group])}</span></div>
        <p>${L(s.purpose)}</p>
      </div>`).join("");
    return `<div class="pill-row">${filters}</div><div class="grid">${list}</div>`;
  }

  // ---------- E84: signals ----------
  function signalsHTML() {
    const f = st.sig;
    const btn = (k, label) => `<button class="${f === k ? "on" : ""}" data-act="sig" data-f="${k}">${label}</button>`;
    const filters = btn("all", L(T.all)) + btn("A→P", "A→P") + btn("P→A", "P→A");
    const rows = data.signals.filter((s) => f === "all" || s.dir === f).map((s) => `
      <tr><td class="mono sig-name">${s.name}</td><td>${s.dir}</td><td>${L(T.sigGroups[s.group])}</td><td>${L(s.desc)}</td></tr>`).join("");
    return `
      <div class="pill-row">${filters}</div>
      <div class="card lab-card table-wrap">
        <table class="sem-table">
          <thead><tr><th>${L(T.colSignal)}</th><th>P/A</th><th>${L(T.colGroup)}</th><th>${L(T.colDesc)}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="breadcrumb">${lang() === "vi" ? "A→P: do chủ động gửi. P→A: do bị động gửi." : "A→P: sent by active. P→A: sent by passive."}</p>`;
  }

  // ---------- E84: sequence ----------
  const seqSignals = () => data.signals.filter((s) => s.group !== "interbay").map((s) => s.name);
  const ALWAYS_ON = ["HO_AVBL", "ES"];

  function zoneCard(z) {
    return `<div class="card mini">
      <span class="badge">${z.span}</span>
      <h3>${L(z.name)}</h3>
      <p><b>${lang() === "vi" ? "Bắt đầu" : "Start"}:</b> ${typeof z.start === "string" ? z.start : L(z.start)}</p>
      <p><b>${lang() === "vi" ? "Kết thúc" : "End"}:</b> ${typeof z.end === "string" ? z.end : L(z.end)}</p>
      <p>${L(z.desc)}</p></div>`;
  }

  function sequenceHTML() {
    const seq = data.sequence;
    const steps = seq.steps;
    const i = st.seq;
    const cur = steps[i];
    const names = seqSignals();
    const state = {};
    names.forEach((n) => { state[n] = ALWAYS_ON.includes(n) ? "ON" : "OFF"; });
    steps.slice(0, i + 1).forEach((s) => Object.assign(state, s.set));
    const changed = Object.keys(cur.set);
    const grid = names.map((n) => `
      <div class="sig-cell ${state[n] === "ON" ? "on" : ""} ${changed.includes(n) ? "changed" : ""}">
        <span>${n}</span><b>${state[n]}</b></div>`).join("");
    const pills = steps.map((s, k) => `<button class="${k === i ? "on" : k < i ? "past" : ""}" data-act="seqGo" data-i="${k}">${k + 1}</button>`).join("");
    return `
      <div class="semi-lab">
        <div class="card lab-card">
          <span class="tag">${L(seq.title)}</span>
          <div class="pill-row">${pills}</div>
          <span class="tag">${L(T.step)} ${i + 1} ${L(T.of)} ${steps.length} · ${cur.who === "A" ? L(T.active) : L(T.passive)}</span>
          <h2>${L(cur.title)}</h2>
          <p class="lead">${L(cur.note)}</p>
          <div class="controls">
            <button class="btn ghost" data-act="seqPrev" ${i === 0 ? "disabled" : ""}>${L(T.prev)}</button>
            <button class="btn" data-act="seqNext" ${i === steps.length - 1 ? "disabled" : ""}>${L(T.next)}</button>
          </div>
        </div>
        <div class="card lab-card">
          <h3>${L(T.signalStates)}</h3>
          <div class="sig-grid">${grid}</div>
          <p class="breadcrumb">${L(T.sigLegend)}</p>
        </div>
      </div>
      <h2 class="section-title">${L(T.zones)}</h2>
      <div class="grid">${data.zones.map(zoneCard).join("")}</div>`;
  }

  // ---------- E84: timers ----------
  function timingHTML() {
    const rows = data.timers.map((t) => `
      <tr><td class="mono sig-name">${t.name}</td><td>${L(T.sideLabel[t.side])}</td><td>${t.from}</td><td>${t.to}</td><td>${t.range}</td><td>${t.typ}</td><td>${L(t.desc)}</td></tr>`).join("");
    return `
      <div class="card lab-card table-wrap">
        <table class="sem-table">
          <thead><tr><th>Timer</th><th>${L(T.colSide)}</th><th>${L(T.colFrom)}</th><th>${L(T.colTo)}</th><th>${L(T.colRange)}</th><th>${L(T.colTyp)}</th><th>${L(T.colDesc)}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="breadcrumb">${lang() === "vi" ? "Giá trị do người dùng cài đặt. Các giá trị 'thông thường' chỉ mang tính tham khảo." : "All values are user-programmable. 'Typical' values are for reference only."}</p>`;
  }

  // ---------- E84: pins ----------
  function pinsHTML() {
    const rows = data.pins.map((p) => `
      <tr><td>${p.pin}</td><td>${p.passive}</td><td>${p.active}</td><td>${L(p.note) || ""}</td></tr>`).join("");
    return `
      <div class="card lab-card table-wrap">
        <table class="sem-table">
          <thead><tr><th>Pin</th><th>${L(T.colPassive)}</th><th>${L(T.colActive)}</th><th>${L(T.colNote)}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  // ---------- quiz (both) ----------
  function quizHTML() {
    const N = data.quiz.length;
    if (st.qdone) {
      return `<div class="card lab-card" style="text-align:center">
        <span class="tag">${L(T.quizDone)}</span>
        <div class="big-score">${st.qs} / ${N}</div>
        <button class="btn" data-act="qrestart">${L(T.retry)}</button></div>`;
    }
    const q = data.quiz[st.qi];
    const answered = st.qa !== null;
    const opts = L(q.options);
    const fb = answered
      ? (st.qa === q.answer ? `<p class="feedback ok">✔ ${L(T.correctMsg)} ${L(q.exp)}</p>` : `<p class="feedback bad">✘ ${L(T.wrongMsg)} ${L(q.exp)}</p>`)
      : "";
    return `<div class="card lab-card">
      <span class="tag">${st.qi + 1} / ${N} · ${L(T.score)}: ${st.qs}</span>
      <h2>${L(q.q)}</h2>
      ${opts.map((o, i) => {
        let c = "";
        if (answered) { if (i === q.answer) c = "right"; else if (i === st.qa) c = "wrong"; }
        return `<button class="opt ${c}" data-act="qans" data-i="${i}" ${answered ? "disabled" : ""}>${o}</button>`;
      }).join("")}
      ${fb}
      <div class="controls">${answered ? `<button class="btn" data-act="qnext">${st.qi + 1 < N ? L(T.next) : L(T.quizDone)}</button>` : ""}</div>
    </div>`;
  }

  // ---------- E30: GEM overview diagram ----------
  function gemSVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 170" role="img" aria-label="GEM overview">${ARROW}
        <rect x="10" y="40" width="200" height="90" rx="12" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
        <text x="110" y="72" text-anchor="middle" fill="#e6edf7" font-size="14" font-weight="700">Host (MES)</text>
        <text x="110" y="92" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "Chương trình quản lý nhà máy" : "Factory control program"}</text>
        <rect x="290" y="16" width="500" height="138" rx="14" fill="none" stroke="#fbbf24" stroke-dasharray="5 4"/>
        <text x="540" y="36" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="700">${vi ? "Thiết bị · lớp GEM" : "Equipment · GEM layer"}</text>
        <rect x="310" y="50" width="130" height="92" rx="10" fill="#0f1b30" stroke="#8aa0bf"/>
        <text x="375" y="78" text-anchor="middle" fill="#e6edf7" font-size="11" font-weight="700">${vi ? "Trạng thái" : "States"}</text>
        <text x="375" y="96" text-anchor="middle" fill="#8aa0bf" font-size="10">COMM · CONTROL</text>
        <text x="375" y="110" text-anchor="middle" fill="#8aa0bf" font-size="10">PROCESSING</text>
        <rect x="455" y="50" width="130" height="92" rx="10" fill="#0f1b30" stroke="#8aa0bf"/>
        <text x="520" y="78" text-anchor="middle" fill="#e6edf7" font-size="11" font-weight="700">${vi ? "Sự kiện" : "Events"}</text>
        <text x="520" y="96" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "CE · báo cáo" : "CE · reports"}</text>
        <text x="520" y="110" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "Cảnh báo S5" : "Alarms S5"}</text>
        <rect x="600" y="50" width="180" height="92" rx="10" fill="#0f1b30" stroke="#8aa0bf"/>
        <text x="690" y="78" text-anchor="middle" fill="#e6edf7" font-size="11" font-weight="700">${vi ? "Lệnh & dữ liệu" : "Commands & data"}</text>
        <text x="690" y="96" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "Lệnh từ xa · hằng số" : "Remote cmds · constants"}</text>
        <text x="690" y="110" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "Chương trình xử lý" : "Process programs"}</text>
        <line x1="212" y1="78" x2="288" y2="78" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="288" y1="104" x2="212" y2="104" stroke="#22d3ee" stroke-width="2" marker-end="url(#semiArr)"/>
        <text x="250" y="70" text-anchor="middle" fill="#8aa0bf" font-size="10">SECS-II</text>
        <text x="250" y="124" text-anchor="middle" fill="#8aa0bf" font-size="10">${vi ? "sự kiện" : "events"}</text>
        <text x="400" y="166" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "GEM định nghĩa hành vi trên đường truyền, không phụ thuộc phương thức truyền (E4 hoặc E37)" : "GEM defines behavior on the link, independent of transport (E4 or E37)"}</text>
      </svg>`;
  }

  // ---------- E30: state models (communications, control, processing) ----------
  function stateModelHTML(id) {
    const m = (data.stateModels || []).find((x) => x.id === id);
    if (!m) return "";
    const flow = m.flow ? `<div class="pill-row flow">${m.flow.map((s, i) => `${i ? '<span class="arrow">→</span>' : ""}<span class="badge">${s}</span>`).join("")}</div>` : "";
    const states = m.states.map((s) => `
      <div class="card mini"><span class="badge">${s.id}</span><h3>${L(s.name)}</h3><p>${L(s.desc)}</p></div>`).join("");
    const rows = m.transitions.map((t) => `
      <tr><td>${t.n}</td><td>${L(t.from)}</td><td>${L(t.trigger)}</td><td>${L(t.to)}</td><td>${L(t.action)}</td></tr>`).join("");
    return `
      <div class="card lab-card"><span class="tag">${L(m.name)}</span><p class="lead">${L(m.desc)}</p>${flow}</div>
      <h2 class="section-title">${L(T.states)}</h2>
      <div class="grid">${states}</div>
      <h2 class="section-title">${L(T.transTable)}</h2>
      <div class="table-wrap"><table class="sem-table">
        <thead><tr><th>#</th><th>${L(T.colFromState)}</th><th>${L(T.colTrigger)}</th><th>${L(T.colToState)}</th><th>${L(T.colAction)}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`;
  }

  // ---------- E30: GEM capabilities ----------
  function capabilitiesHTML() {
    const cards = data.capabilities.map((c) => `
      <article class="card lesson">
        <h2>${L(c.name)}</h2>
        <p>${L(c.purpose)}</p>
        <p class="mono">${c.messages.join(" · ")}</p>
      </article>`).join("");
    return `<div class="grid">${cards}</div>`;
  }

  // ---------- E30: SECS-II message streams ----------
  function messagesHTML() {
    const streams = data.streams || [];
    const keys = ["all", ...streams.map((s) => String(s.stream))];
    const pills = keys.map((k) => `<button class="${st.stream === k ? "on" : ""}" data-act="stream" data-s="${k}">${k === "all" ? L(T.streamAll) : "S" + k}</button>`).join("");
    const list = streams.filter((s) => st.stream === "all" || String(s.stream) === st.stream).map((s) => `
      <div class="card mini">
        <h3>S${s.stream} · ${L(s.name)}</h3>
        <div class="table-wrap"><table class="sem-table">
          <thead><tr><th>${L(T.colCode)}</th><th>${L(T.colMsg)}</th><th>${L(T.colDir)}</th></tr></thead>
          <tbody>${s.messages.map((m) => `<tr><td class="mono">${m.code}</td><td>${m.name}</td><td>${m.dir}</td></tr>`).join("")}</tbody>
        </table></div>
      </div>`).join("");
    return `<div class="pill-row">${pills}</div><p class="lead">${L(T.dirNote)}</p><div class="grid">${list}</div>`;
  }

  // ---------- E37: HSMS overview diagram ----------
  function hsmsSVG() {
    const vi = lang() === "vi";
    const box = (x, t, s) => `
      <rect x="${x}" y="30" width="200" height="90" rx="12" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
      <text x="${x + 100}" y="62" text-anchor="middle" fill="#e6edf7" font-size="14" font-weight="700">${t}</text>
      <text x="${x + 100}" y="84" text-anchor="middle" fill="#8aa0bf" font-size="11">${s}</text>
      <text x="${x + 100}" y="104" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "Cổng 5000 (mặc định)" : "Port 5000 (default)"}</text>`;
    return `
      <svg viewBox="0 0 800 150" role="img" aria-label="HSMS overview">${ARROW}
        ${box(10, vi ? "Host (ACTIVE)" : "Host (ACTIVE)", vi ? "Gọi tới thiết bị" : "Dials the equipment")}
        ${box(590, vi ? "Thiết bị (PASSIVE)" : "Equipment (PASSIVE)", vi ? "Lắng nghe trên cổng" : "Listens on a port")}
        <line x1="212" y1="62" x2="588" y2="62" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="588" y1="88" x2="212" y2="88" stroke="#22d3ee" stroke-width="2" marker-end="url(#semiArr)"/>
        <text x="400" y="54" text-anchor="middle" fill="#e6edf7" font-size="12">Select · ${vi ? "dữ liệu" : "data"} · Linktest</text>
        <text x="400" y="110" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "Header 10 byte bọc mỗi message SECS-II" : "A 10-byte header wraps each SECS-II message"}</text>
        <text x="400" y="140" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "TCP/IP thay cho cáp nối tiếp SECS-I" : "TCP/IP replaces the serial SECS-I cable"}</text>
      </svg>`;
  }

  // ---------- E37 (and any table-based standard): reference tables by tab ----------
  function tablesHTML(tab) {
    return (data.tables || []).filter((t) => t.tab === tab).map((t) => `
      <h2 class="section-title">${L(t.title)}</h2>
      <div class="table-wrap"><table class="sem-table">
        <thead><tr>${t.head.map((h) => `<th>${L(h)}</th>`).join("")}</tr></thead>
        <tbody>${t.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i === 0 ? "mono" : ""}">${L(c)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`).join("");
  }

  const RENDER = {
    overview: overviewHTML,
    connection: () => stateModelHTML("connection"),
    procedures: capabilitiesHTML,
    formats: () => tablesHTML("formats"),
    timers: () => tablesHTML("timers"),
    lifecycle: lifecycleHTML,
    ports: portsHTML,
    access: accessHTML,
    slots: slotsHTML,
    services: servicesHTML,
    signals: signalsHTML,
    sequence: sequenceHTML,
    timing: timingHTML,
    pins: pinsHTML,
    communications: () => stateModelHTML("communications"),
    control: () => stateModelHTML("control"),
    processing: () => stateModelHTML("processing"),
    capabilities: capabilitiesHTML,
    messages: messagesHTML,
    quiz: quizHTML
  };
})();
