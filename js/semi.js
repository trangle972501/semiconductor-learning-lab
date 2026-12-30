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
      oss: { en: "Services", vi: "Dịch vụ" },
      mapping: { en: "Stream mapping", vi: "Ánh xạ stream" },
      dictionary: { en: "Parameter dictionary", vi: "Từ điển tham số" },
      svctables: { en: "Service parameters", vi: "Tham số từng dịch vụ" },
      scenarios: { en: "Applications", vi: "Ứng dụng" },
      compliance: { en: "Compliance", vi: "Yêu cầu tuân thủ" },
      dataitems: { en: "Data items & format", vi: "Data item & định dạng" },
      transport: { en: "Header & transport", vi: "Header & truyền tải" },
      items: { en: "Item formats", vi: "Định dạng item" },
      streams: { en: "Stream map", vi: "Bản đồ stream" },
      msgdetail: { en: "Key messages", vi: "Message chính" },
      conversations: { en: "Conversations", vi: "Hội thoại" },
      procedures: { en: "Procedures", vi: "Thủ tục" },
      formats: { en: "Message format", vi: "Định dạng message" },
      timers: { en: "Timers & settings", vi: "Bộ đếm & thông số" },
      communications: { en: "Communications", vi: "Liên lạc" },
      control: { en: "Control (ON/OFF-LINE)", vi: "Điều khiển (ON/OFF-LINE)" },
      processing: { en: "Processing states", vi: "Trạng thái xử lý" },
      capabilities: { en: "Capabilities", vi: "Khả năng GEM" },
      messages: { en: "Message streams", vi: "Bảng message" },
      hier: { en: "Recipe hierarchy", vi: "Phân cấp công thức" },
      flow: { en: "Message flow", vi: "Luồng message" },
      pjstates: { en: "State model", vi: "Mô hình trạng thái" },
      transitions: { en: "Transitions", vi: "Chuyển trạng thái" },
      attributes: { en: "Attributes", vi: "Thuộc tính" },
      subdiag: { en: "Substrate diagram", vi: "Sơ đồ substrate" },
      objstates: { en: "Object states", vi: "Trạng thái đối tượng" },
      locations: { en: "Location models", vi: "Mô hình vị trí" },
      locattrs: { en: "Location attributes", vi: "Thuộc tính vị trí" },
      svcs: { en: "Services", vi: "Dịch vụ" },
      svcparams: { en: "Service parameters", vi: "Tham số dịch vụ" },
      variables: { en: "Key variables", vi: "Biến chính" },
      varmap: { en: "Variable data items", vi: "Data item biến" },
      objmodel: { en: "Object model", vi: "Mô hình đối tượng" },
      statediag: { en: "State diagram", vi: "Sơ đồ trạng thái" },
      ctrlstates: { en: "States and transitions", vi: "Trạng thái và chuyển" },
      queue: { en: "Queue", vi: "Hàng đợi" },
      wellknown: { en: "Well-known names", vi: "Tên chuẩn" },
      eptdiag: { en: "State diagram", vi: "Sơ đồ trạng thái" },
      eptmod: { en: "Module states", vi: "Trạng thái module" },
      eptequip: { en: "Equipment states", vi: "Trạng thái thiết bị" },
      tracker: { en: "Tracker object", vi: "Đối tượng tracker" },
      tasktypes: { en: "Task types", vi: "Loại task" },
      events: { en: "Events", vi: "Sự kiện" },
      status: { en: "Status variables", vi: "Biến trạng thái" },
      macro: { en: "Macro level", vi: "Mức macro" },
      jobstate: { en: "Transfer job", vi: "Transfer job" },
      atomic: { en: "Atomic transfer", vi: "Atomic transfer" },
      extended: { en: "Pause / stop / abort", vi: "Pause / stop / abort" },
      micro: { en: "Micro level", vi: "Mức micro" },
      svcmap: { en: "Services → SECS-II", vi: "Dịch vụ → SECS-II" },
      paramsmap: { en: "Parameters → data items", vi: "Tham số → data item" },
      cevents: { en: "Collection events", vi: "Collection event" },
      scope: { en: "Scope", vi: "Phạm vi" },
      design: { en: "Design & element types", vi: "Thiết kế & loại element" },
      conformance: { en: "Conformance", vi: "Tuân thủ" },
      tags: { en: "Tag library", vi: "Tag library" },
      example: { en: "Example graph", vi: "Đồ thị ví dụ" },
      schema: { en: "Schema", vi: "Schema" },
      concepts: { en: "Concepts", vi: "Khái niệm" },
      exm: { en: "Core vocabulary", vi: "Thuật ngữ cốt lõi" },
      behav: { en: "Behavior", vi: "Hành vi" },
      xstate: { en: "State model", vi: "Mô hình trạng thái" },
      xobj: { en: "Object attributes", vi: "Thuộc tính đối tượng" },
      xmsg: { en: "Messages", vi: "Thông điệp" },
      xdetail: { en: "Parameters", vi: "Tham số" },
      xfund: { en: "Compliance levels", vi: "Mức tuân thủ" },
      e41msg: { en: "Message mapping", vi: "Ánh xạ thông điệp" },
      e41data: { en: "Data items", vi: "Data item" },
      e41impl: { en: "Object access", vi: "Truy cập đối tượng" },
      rtypes: { en: "Recipe types", vi: "Các loại recipe" },
      identify: { en: "Identifiers", vi: "Định danh" },
      advanced: { en: "Advanced capabilities", vi: "Khả năng nâng cao" },
      rns: { en: "Namespace", vi: "Namespace" },
      drns: { en: "Distributed namespace", vi: "Namespace phân tán" },
      exec: { en: "Recipe executor", vi: "Recipe executor" },
      fsm: { en: "Recipe state model", vi: "Mô hình trạng thái recipe" },
      ops: { en: "Operations", vi: "Thao tác" },
      nsops: { en: "Namespace operations", vi: "Thao tác namespace" },
      exops: { en: "Executor operations", vi: "Thao tác executor" },
      rmsvc: { en: "Message services", vi: "Dịch vụ thông điệp" },
      rmcomp: { en: "Compliance areas", vi: "Lĩnh vực tuân thủ" },
      e42map: { en: "Message mapping", vi: "Ánh xạ thông điệp" },
      e42data: { en: "Data items", vi: "Data item" },
      e42rules: { en: "Mapping rules", vi: "Quy tắc ánh xạ" },
      material: { en: "Material state", vi: "Trạng thái vật liệu" },
      svcgroups: { en: "Service groups", vi: "Nhóm dịch vụ" },
      handoff: { en: "Handoff", vi: "Bàn giao" },
      support: { en: "Exceptions, recipes, events", vi: "Ngoại lệ, recipe, sự kiện" },
      gem: { en: "GEM & scenario", vi: "GEM & kịch bản" },
      sessions: { en: "Sessions", vi: "Session" },
      cfg: { en: "Configuration", vi: "Cấu hình" },
      exvals: { en: "Example values", vi: "Giá trị ví dụ" },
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

  // Search text in the side nav; kept across redraws so the box keeps its value.
  let navQ = "";
  const normQ = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  // Contents of the side nav list. With a query: flat list of every match
  // (families and sub-standards). Without: one group per family, and only the
  // open family (the one containing the current standard) shows its sub-standards.
  function navListHTML() {
    const q = normQ(navQ).trim();
    if (q) {
      const hits = index.standards.filter((s) =>
        normQ(`${s.id} ${s.label.en} ${s.label.vi}`).includes(q));
      return hits.length
        ? hits.map((s) => navBtn(s, s.id === st.std, !!s.parent)).join("")
        : `<p class="std-empty">${e32t("No standard matches.", "Không có tiêu chuẩn phù hợp.")}</p>`;
    }
    const top = rootOf(st.std);
    return index.standards.filter((s) => !s.parent).map((fam) => {
      const kids = index.standards.filter((s) => s.parent === fam.id);
      const open = fam.id === top;
      const kidsHTML = open && kids.length
        ? `<div class="std-kids">${kids.map((k) => navBtn(k, k.id === st.std, true)).join("")}</div>`
        : "";
      return `<div class="std-group${open ? " open" : ""}">${navBtn(fam, fam.id === st.std, false)}${kidsHTML}</div>`;
    }).join("");
  }

  function draw(root) {
    const nav = navListHTML();
    const tabs = data.tabs.map((k) =>
      `<button class="${st.tab === k ? "active" : ""}" data-act="tab" data-tab="${k}">${L(T.tabs[k])}</button>`).join("");
    const body = RENDER[st.tab] ? RENDER[st.tab]() : "";

    root.innerHTML = `
      <div class="std-layout">
        <aside class="std-nav" aria-label="SEMI standards">
          <input class="std-search" type="search" value="${escAttr(navQ)}"
            placeholder="${e32t("Search SEMI (e.g. E30, GEM)", "Tìm SEMI (ví dụ E30, GEM)")}"
            aria-label="${e32t("Search standards", "Tìm tiêu chuẩn")}">
          <div class="std-list">${nav}</div>
        </aside>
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

    // Typing filters only the list, so the search box keeps focus.
    root.oninput = (e) => {
      if (!e.target.classList.contains("std-search")) return;
      navQ = e.target.value;
      const list = root.querySelector(".std-list");
      if (list) { list.innerHTML = navListHTML(); list.scrollTop = 0; }
    };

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
    const diagram = data.id === "e84" ? pioSVG() : data.id === "e40" ? e40OverviewSVG() : data.id === "e40-1" ? e401SVG() : data.id === "e90" ? e90OverviewSVG() : data.id === "e90-1" ? e901SVG() : data.id === "e94" ? e94ObjSVG() : data.id === "e94-1" ? e941SVG() : data.id === "e116" ? e116OverviewSVG() : data.id === "e116-1" ? e1161SVG() : family === "e30" ? gemSVG() : family === "e32" ? e32OverviewSVG() : family === "e36" ? e36OverviewSVG() : data.id === "e38" ? e38OverviewSVG() : data.id === "e41" || data.id === "e41-1" ? e41OverviewSVG() : data.id === "e42" || data.id === "e42-1" ? e42OverviewSVG() : family === "e37" ? hsmsSVG() : family === "e39" ? ossSVG() : systemSVG();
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

  // ---------- E30: state-diagram figures (generic renderer driven by stateModels data) ----------
  const figBlock = (n, en, vi, svg, note) => `
      <h2 class="section-title">${lang() === "vi" ? `Hình ${n} · ${vi}` : `Figure ${n} · ${en}`}</h2>
      <div class="card lab-card">${svg}<p style="font-size:.85em;opacity:.8;margin:8px 0 0">${note}</p></div>`;
  const getModel = (id) => (data.stateModels || []).find((m) => m.id === id);
  // rectangle point along a ray from its centre (cx, cy, half-w, half-h)
  const smRectPt = (c, dx, dy) => {
    const tx = dx ? c[2] / Math.abs(dx) : Infinity;
    const ty = dy ? c[3] / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    return [c[0] + dx * t, c[1] + dy * t];
  };
  // layout: { W, H, nodes: { name: [x, y, w, h, displayLines?] }, groups: [name], decor: [{x,y,w,h,label}], aliases: {} }
  function smGraph(layout, model) {
    const nodes = layout.nodes;
    const aliases = layout.aliases || {};
    const idOf = (name) => (nodes[name] ? name : aliases[name] && nodes[aliases[name]] ? aliases[name] : null);
    const pairs = new Map();
    ((model && model.transitions) || []).forEach((t) => {
      const a = idOf(t.from.en);
      const c = idOf(t.to.en);
      if (!a || !c || a === c) return;
      const key = `${a}>>${c}`;
      if (!pairs.has(key)) pairs.set(key, { a, c, ns: [] });
      pairs.get(key).ns.push(t.n);
    });
    const ctr = (id) => { const [x, y, w, h] = nodes[id]; return [x + w / 2, y + h / 2, w / 2, h / 2]; };
    let edges = "";
    pairs.forEach(({ a, c, ns }) => {
      const A = ctr(a);
      const B = ctr(c);
      const dx = B[0] - A[0];
      const dy = B[1] - A[1];
      const len = Math.hypot(dx, dy) || 1;
      const off = a < c ? 6 : -6; // separate the two directions of a pair
      const nx = (-dy / len) * off;
      const ny = (dx / len) * off;
      const p1 = smRectPt(A, dx, dy);
      const p2 = smRectPt(B, -dx, -dy);
      const s = [p1[0] + nx, p1[1] + ny];
      const e = [p2[0] + nx, p2[1] + ny];
      const ov = (layout.lbl || {})[`${a}>>${c}`];
      const mx = ov ? ov[0] : (s[0] + e[0]) / 2;
      const my = ov ? ov[1] : (s[1] + e[1]) / 2;
      const label = ns.join(", ");
      const w = Math.max(20, label.length * 6.4 + 10);
      edges += `<path d="M${s[0].toFixed(1)} ${s[1].toFixed(1)} L${e[0].toFixed(1)} ${e[1].toFixed(1)}" fill="none" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
        <rect x="${(mx - w / 2).toFixed(1)}" y="${(my - 9).toFixed(1)}" width="${w.toFixed(1)}" height="18" rx="9" fill="#0b1424" stroke="#fbbf24" stroke-width="1"/>
        <text x="${mx.toFixed(1)}" y="${(my + 4).toFixed(1)}" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="600">${label}</text>`;
    });
    const decor = (layout.decor || []).map((g) => `
        <rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="12" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>
        <text x="${g.x + 10}" y="${g.y + 16}" fill="#8aa0bf" font-size="11">${g.label}</text>`).join("");
    const boxes = Object.entries(nodes).map(([id, v]) => {
      const [x, y, w, h, disp] = v;
      const isGroup = (layout.groups || []).includes(id);
      const lines = (disp || id).split("|");
      const shape = isGroup
        ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>`
        : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#16243d" stroke="#22d3ee" stroke-width="1.4"/>`;
      const cy = isGroup ? y + 16 : y + h / 2 + 4 - (lines.length - 1) * 7;
      const cx = isGroup ? x + 10 : x + w / 2;
      const anchor = isGroup ? "start" : "middle";
      const txt = lines.map((ln, i) => `<text x="${cx}" y="${cy + i * 14}" text-anchor="${anchor}" fill="${isGroup ? "#8aa0bf" : "#e6edf7"}" font-size="${isGroup ? 11 : 11.5}">${ln}</text>`).join("");
      return shape + txt;
    }).join("");
    return `<svg viewBox="0 0 ${layout.W} ${layout.H}" role="img" aria-label="${layout.aria}">${ARROW}${decor}${edges}${boxes}</svg>`;
  }

  const COMM_LAYOUT = {
    W: 640, H: 480, aria: "Communications state model",
    nodes: {
      "DISABLED": [230, 20, 180, 44],
      "NOT COMMUNICATING": [230, 128, 180, 34],
      "WAIT CR FROM HOST": [90, 250, 140, 40, "WAIT CR|FROM HOST"],
      "WAIT DELAY": [330, 220, 120, 36],
      "WAIT CRA": [330, 300, 120, 36],
      "COMMUNICATING": [230, 428, 180, 40],
    },
    decor: [
      { x: 40, y: 100, w: 560, h: 300, label: "ENABLED" },
      { x: 60, y: 180, w: 200, h: 200, label: "HOST-INITIATED CONNECT" },
      { x: 300, y: 180, w: 260, h: 200, label: "EQUIPMENT-INITIATED CONNECT" },
    ],
    aliases: { "ENABLED": "NOT COMMUNICATING" },
    groups: [],
  };
  const CONTROL_LAYOUT = {
    W: 400, H: 470, aria: "CONTROL state model",
    nodes: {
      "EQUIPMENT OFF-LINE": [40, 70, 120, 56, "EQUIPMENT|OFF-LINE"],
      "ATTEMPT ON-LINE": [250, 60, 110, 76, "ATTEMPT|ON-LINE"],
      "HOST OFF-LINE": [130, 170, 130, 50, "HOST|OFF-LINE"],
      "LOCAL": [50, 310, 120, 56],
      "REMOTE": [230, 310, 120, 56],
    },
    decor: [
      { x: 20, y: 30, w: 360, h: 200, label: "OFF-LINE" },
      { x: 20, y: 270, w: 360, h: 180, label: "ON-LINE" },
    ],
    aliases: {
      "ON-LINE": "LOCAL",
      "EQUIPMENT OFF-LINE or HOST OFF-LINE (by configuration)": "HOST OFF-LINE",
    },
    groups: [],
  };
  const PROCESS_LAYOUT = {
    W: 480, H: 420, aria: "Processing state model",
    nodes: {
      "INIT": [170, 10, 140, 36],
      "IDLE": [170, 80, 140, 36],
      "PROCESSING ACTIVE": [20, 130, 440, 270],
      "PROCESS": [40, 150, 300, 230],
      "SETUP": [70, 185, 140, 34],
      "READY": [70, 245, 140, 34],
      "EXECUTING": [70, 305, 140, 34],
      "PAUSE": [350, 260, 96, 40],
    },
    groups: ["PROCESSING ACTIVE", "PROCESS"],
    aliases: { "Previous PROCESS substate": "PROCESS" },
  };
  const ISEM_MSEM_LAYOUT = {
    W: 760, H: 600, aria: "Generic ISEM and MSEM processing state model",
    nodes: {
      "INIT": [20, 20, 110, 34],
      "IDLE": [20, 100, 110, 34],
      "IDLE with ALARMS": [180, 100, 150, 34, "IDLE with|ALARMS"],
      "SETTING UP": [20, 180, 110, 34],
      "READY": [20, 260, 110, 34],
      "LOAD": [180, 260, 110, 34],
      "WORKING": [340, 260, 120, 34],
      "UNLOAD": [340, 340, 120, 34],
      "STOPPING": [180, 430, 120, 34],
      "ABORTING": [500, 430, 120, 34],
      "ABORTED": [500, 510, 120, 34],
      "PROCESS": [480, 20, 260, 150],
      "PAUSE": [480, 200, 260, 250],
      "PAUSING": [500, 230, 110, 32],
      "PAUSED": [620, 230, 100, 32],
      "ALARM PAUSED": [500, 290, 220, 32],
      "CHECKING": [500, 350, 220, 32],
    },
    groups: ["PROCESS", "PAUSE"],
    aliases: {
      "PROCESS (previous substate)": "PROCESS",
      "Previous PROCESS substate": "PROCESS",
      "PROCESS PAUSE": "PAUSE",
      "PROCESS PAUSED": "PAUSED",
      "IDLE w/ALARMS": "IDLE with ALARMS",
      "IDLE w/ALARMS ": "IDLE with ALARMS",
    },
  };

  // ---------- E32: material movement (MMM) figures ----------
  const e32t = (en, vi) => (lang() === "vi" ? vi : en);
  const JOB_LAYOUT = {
    W: 360, H: 550, aria: "Transfer job state diagram for a single port",
    nodes: {
      "TRANSFER JOB ACTIVE": [40, 130, 280, 330],
      "TRANSFER JOB CREATED": [100, 10, 160, 34],
      "TRANSFER JOB QUEUED": [100, 70, 160, 34],
      "SELECT ATOMIC TRANSFER": [90, 200, 180, 34],
      "ATOMIC TRANSFER ACTIVE": [90, 260, 180, 34],
      "RESTORE": [90, 320, 180, 34],
      "AWAIT JOB COMPLETION": [90, 375, 180, 34],
      "TRANSFER JOB COMPLETE": [100, 500, 160, 34],
    },
    decor: [{ x: 60, y: 170, w: 240, h: 260, label: "PORT A" }],
    groups: ["TRANSFER JOB ACTIVE"],
    aliases: { "(Transfer Job Created)": "TRANSFER JOB CREATED" },
  };
  const ATOMIC_LAYOUT = {
    W: 360, H: 540, aria: "Atomic transfer state diagram",
    nodes: {
      "TRANSFER ACTIVE": [60, 130, 240, 280],
      "HANDOFF": [85, 210, 190, 170],
      "ATOMIC TRANSFER CREATED": [100, 10, 160, 34],
      "ATOMIC TRANSFER QUEUED": [100, 70, 160, 34],
      "SETUP": [110, 160, 140, 30],
      "AWAITING TRANSFER PARTNER": [105, 242, 150, 44, "AWAITING|TRANSFER PARTNER"],
      "TRANSFERRING": [105, 310, 150, 34],
      "ATOMIC TRANSFER COMPLETE": [90, 440, 180, 44, "ATOMIC TRANSFER|COMPLETE"],
      "TRANSFER JOB COMPLETE": [100, 500, 160, 34],
    },
    groups: ["TRANSFER ACTIVE", "HANDOFF"],
    aliases: { "(Atomic Transfer Created)": "ATOMIC TRANSFER CREATED" },
  };
  const EXTJOB_LAYOUT = {
    W: 760, H: 580, aria: "Extended transfer job state model",
    nodes: {
      "TRANSFER JOB ACTIVE": [20, 120, 740, 390],
      "PAUSE": [590, 160, 150, 230],
      "ABORT": [400, 160, 160, 130],
      "STOP": [400, 310, 160, 170],
      "TRANSFER JOB CREATED": [40, 20, 150, 34],
      "TRANSFER JOB QUEUED": [40, 70, 150, 34],
      "TRANSFER JOB CANCELLED": [260, 70, 160, 34],
      "SELECT ATOMIC TRANSFER": [60, 200, 140, 34],
      "ATOMIC TRANSFER ACTIVE": [60, 255, 140, 34],
      "RESTORE": [60, 310, 140, 34],
      "AWAIT JOB COMPLETION": [60, 365, 140, 34],
      "NOT ABORTING": [415, 195, 130, 34],
      "ABORTING": [415, 250, 130, 34],
      "NOT STOPPING": [415, 350, 130, 34],
      "STOPPING": [415, 405, 130, 34],
      "NOT PAUSED": [605, 195, 120, 34],
      "PAUSING": [605, 250, 120, 34],
      "PAUSED": [605, 305, 120, 34],
      "TRANSFER JOB COMPLETE": [280, 530, 170, 34],
    },
    decor: [
      { x: 40, y: 160, w: 180, h: 300, label: "PORT A" },
      { x: 230, y: 160, w: 150, h: 300, label: "PORT B (as PORT A)" },
    ],
    groups: ["TRANSFER JOB ACTIVE", "PAUSE", "ABORT", "STOP"],
    aliases: { "(Transfer Job Created)": "TRANSFER JOB CREATED" },
  };
  const EXTATOMIC_LAYOUT = {
    W: 680, H: 560, aria: "Extended atomic transfer state diagram",
    nodes: {
      "TRANSFER ACTIVE": [25, 70, 610, 360],
      "HANDOFF": [180, 190, 170, 200],
      "PAUSE": [470, 100, 150, 160],
      "ABORT": [470, 280, 150, 110],
      "ATOMIC TRANSFER QUEUED": [40, 20, 180, 34],
      "SETUP": [50, 110, 110, 30],
      "WAIT": [50, 300, 110, 30],
      "AWAITING TRANSFER PARTNER": [200, 235, 150, 44, "AWAITING|TRANSFER PARTNER"],
      "TRANSFERRING": [200, 310, 150, 34],
      "NOT PAUSED": [485, 130, 120, 30],
      "PAUSING": [485, 175, 120, 30],
      "PAUSED": [485, 215, 120, 30],
      "NOT ABORTING": [485, 305, 120, 30],
      "ABORTING": [485, 350, 120, 30],
      "ATOMIC TRANSFER COMPLETE": [200, 460, 150, 40, "ATOMIC TRANSFER|COMPLETE"],
      "TRANSFER JOB COMPLETE": [210, 515, 130, 30],
    },
    groups: ["TRANSFER ACTIVE", "HANDOFF", "PAUSE", "ABORT"],
  };
  // Sequence (lifeline) diagram used for Figures 4 and 11
  function seqSVG(L) {
    const top = 64;
    const gap = 30;
    const pos = Object.fromEntries(L.parts.map((p) => [p.id, p.x]));
    const H = top + L.steps.length * gap + 30;
    let s = "";
    L.parts.forEach((p) => {
      s += `<text x="${p.x}" y="24" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="600">${p.label}</text>
        <line x1="${p.x}" y1="32" x2="${p.x}" y2="${H - 10}" stroke="#8aa0bf" stroke-dasharray="4 4"/>`;
    });
    L.steps.forEach((st, i) => {
      const y = top + i * gap;
      if (st.note) {
        s += `<text x="${pos[st.at] + 10}" y="${y + 4}" fill="#8aa0bf" font-size="11" font-style="italic">${st.note}</text>`;
        return;
      }
      const x1 = pos[st.f];
      const x2 = pos[st.t];
      const micro = st.kind === "micro";
      s += `<path d="M${x1} ${y} L${x2} ${y}" stroke="#fbbf24" stroke-width="${micro ? 2.2 : 1.5}" marker-end="url(#semiArr)"/>
        <text x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle" fill="${micro ? "#22d3ee" : "#e6edf7"}" font-size="11" font-weight="${micro ? 700 : 400}">${st.label}</text>`;
    });
    return `<svg viewBox="0 0 ${L.W} ${H}" role="img" aria-label="${L.aria}">${ARROW}${s}</svg>`;
  }
  const MACRO_SEQ = {
    W: 520, aria: "Macro level message flow",
    parts: [{ id: "P", label: "TRANSFER PARTNER", x: 110 }, { id: "H", label: "HOST", x: 410 }],
    steps: [
      { f: "H", t: "P", label: "XFR JOB CREATE" },
      { f: "P", t: "H", label: "XFR JOB ACK" },
      { f: "P", t: "H", label: "XFR JOB STARTED" },
      { note: "Equipment performs transfer job", at: "P" },
      { f: "P", t: "H", label: "XFR JOB CMPLT" },
    ],
  };
  const MICRO_SEQ = {
    W: 680, aria: "Micro level message flow",
    parts: [{ id: "P", label: "PRIMARY PARTNER", x: 110 }, { id: "H", label: "HOST", x: 340 }, { id: "S", label: "SECONDARY PARTNER", x: 570 }],
    steps: [
      { f: "H", t: "P", label: "XFR JOB CREATE" },
      { f: "H", t: "S", label: "XFR JOB CREATE" },
      { f: "P", t: "H", label: "XFR JOB ACK" },
      { f: "S", t: "H", label: "XFR JOB ACK" },
      { f: "P", t: "H", label: "XFR JOB STARTED" },
      { f: "S", t: "H", label: "XFR JOB STARTED" },
      { f: "P", t: "H", label: "COMMITTED TO XFR" },
      { f: "P", t: "S", label: "HOREADY", kind: "micro" },
      { f: "S", t: "H", label: "COMMITTED TO XFR" },
      { f: "S", t: "P", label: "HOREADY", kind: "micro" },
      { f: "P", t: "H", label: "ATOMIC XFR STARTED" },
      { f: "S", t: "H", label: "ATOMIC XFR STARTED" },
      { f: "P", t: "S", label: "HOCOMMAND", kind: "micro" },
      { f: "S", t: "P", label: "HOCMD COMPLETE", kind: "micro" },
      { f: "P", t: "S", label: "HOVERIFY", kind: "micro" },
      { f: "S", t: "P", label: "HOVERIFY RSP", kind: "micro" },
      { f: "P", t: "H", label: "ATOMIC XFR CMPLT" },
      { f: "S", t: "H", label: "ATOMIC XFR CMPLT" },
      { f: "P", t: "H", label: "XFR JOB CMPLT" },
      { f: "S", t: "H", label: "XFR JOB CMPLT" },
    ],
  };
  const e32OverviewSVG = () => `
    <svg viewBox="0 0 640 260" role="img" aria-label="Material movement scope">${ARROW}
      <text x="12" y="22" fill="#e6edf7" font-size="13" font-weight="600">${e32t("Figure 1 · Material movement scope", "Hình 1 · Phạm vi vận chuyển vật liệu")}</text>
      <rect x="240" y="40" width="160" height="50" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="320" y="62" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("HOST", "HOST")}</text>
      <text x="320" y="78" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("coordinates transfer jobs", "điều phối transfer job")}</text>
      <rect x="30" y="170" width="180" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="120" y="194" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Process equipment", "Thiết bị xử lý")}</text>
      <text x="120" y="212" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("sends / receives", "gửi / nhận")}</text>
      <rect x="430" y="170" width="180" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="520" y="194" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Transfer agent", "Tác nhân vận chuyển")}</text>
      <text x="520" y="212" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("carries material", "mang vật liệu")}</text>
      <path d="M270 92 L140 168" fill="none" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <path d="M370 92 L500 168" fill="none" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <text x="170" y="134" fill="#fbbf24" font-size="11">${e32t("macro", "macro")}</text>
      <text x="446" y="134" fill="#fbbf24" font-size="11">${e32t("macro", "macro")}</text>
      <path d="M212 200 L426 200" fill="none" stroke="#22d3ee" stroke-width="2" marker-end="url(#semiArr)"/>
      <path d="M426 222 L212 222" fill="none" stroke="#22d3ee" stroke-width="2" marker-end="url(#semiArr)"/>
      <text x="320" y="190" text-anchor="middle" fill="#22d3ee" font-size="11" font-weight="700">${e32t("micro", "micro")}</text>
      <text x="320" y="246" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("Summary drawing (not the standard's own figure).", "Hình tóm tắt (không phải hình gốc của tiêu chuẩn).")}</text>
    </svg>`;

  // ---------- E36: equipment information tagging figures ----------
  const e36OverviewSVG = () => `
    <svg viewBox="0 0 740 120" role="img" aria-label="E36 markup flow">${ARROW}
      <rect x="10" y="30" width="160" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="90" y="56" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Information", "Thông tin")}</text>
      <text x="90" y="74" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("manual, procedure, recipe", "sổ tay, quy trình, recipe")}</text>
      <rect x="200" y="30" width="160" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="280" y="56" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Tags and metadata", "Thẻ và metadata")}</text>
      <text x="280" y="74" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("E36 + Tag Library (E36.1)", "E36 + Tag Library (E36.1)")}</text>
      <rect x="390" y="30" width="160" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="470" y="56" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Valid XML / SGML", "XML / SGML hợp lệ")}</text>
      <text x="470" y="74" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("well-formed, DTD-checked", "well-formed, kiểm tra DTD")}</text>
      <rect x="570" y="30" width="160" height="60" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="650" y="56" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("Use", "Sử dụng")}</text>
      <text x="650" y="74" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("exchange, print, search", "trao đổi, in, tìm kiếm")}</text>
      <path d="M170 60 L200 60" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <path d="M360 60 L390 60" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <path d="M550 60 L570 60" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <text x="370" y="112" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("Summary drawing (not a figure of the standard).", "Hình tóm tắt (không phải hình gốc của tiêu chuẩn).")}</text>
    </svg>`;
  const E36_CLASSES = [
    ["Configuration", "one unique piece of equipment", "một thiết bị duy nhất"],
    ["Manual", "a document in a manual set", "một tài liệu trong bộ sổ tay"],
    ["Recipe", "process, test or qualification set-up", "thiết lập quy trình, kiểm thử, đánh giá"],
    ["Procedure", "a sequence of operations", "một chuỗi thao tác"],
    ["Component", "a physical or logical part", "một bộ phận vật lý hoặc logic"],
    ["Narrative", "free text and graphics", "văn bản và hình tự do"],
    ["ErrorCode", "equipment error description", "mô tả lỗi thiết bị"],
    ["Media", "a linked file with caption", "tệp liên kết kèm chú thích"],
    ["SafetyItem", "safety information", "thông tin an toàn"],
    ["Company", "legal entity that makes the equipment", "pháp nhân sản xuất thiết bị"],
    ["Publisher", "business unit that owns the content", "đơn vị kinh doanh sở hữu nội dung"],
  ];
  const e36SchemaSVG = () => {
    let s = `<rect x="20" y="108" width="160" height="44" rx="8" fill="#16243d" stroke="#fbbf24" stroke-width="1.5"/>
      <text x="100" y="128" text-anchor="middle" fill="#e6edf7" font-size="13" font-weight="700">E36Item</text>
      <text x="100" y="144" text-anchor="middle" fill="#8aa0bf" font-size="10">${e32t("root class", "lớp gốc")}</text>`;
    E36_CLASSES.forEach((c, i) => {
      const y = 8 + i * 24;
      const cy = y + 10;
      s += `<path d="M180 130 C205 130 205 ${cy} 230 ${cy}" fill="none" stroke="#8aa0bf" stroke-width="1.2"/>
        <rect x="230" y="${y}" width="150" height="20" rx="5" fill="#16243d" stroke="#22d3ee"/>
        <text x="305" y="${cy + 4}" text-anchor="middle" fill="#e6edf7" font-size="11" font-weight="600">${c[0]}</text>
        <text x="396" y="${cy + 4}" fill="#8aa0bf" font-size="11">${e32t(c[1], c[2])}</text>`;
    });
    return `<svg viewBox="0 0 740 275" role="img" aria-label="E36Item class hierarchy">${ARROW}${s}
      <text x="20" y="270" fill="#8aa0bf" font-size="11">${e32t("Summary drawing of the R2-1 schema: every tag inherits from E36Item.", "Hình tóm tắt schema R2-1: mọi thẻ kế thừa từ E36Item.")}</text></svg>`;
  };
  const E36_EXAMPLE = [
    ["Component", "D7C2E128-A1F2-4FAC", ["dc:title = \"Cables\"", "partName = \"Pump control\""]],
    ["Component", "C89722A8-2B03-4DDF", ["dc:title = \"Cables\"", "partName = \"Power Cable\""]],
    ["Procedure", "CA46B949-B999-40B3", ["dc:title = \"How To Use This Manual\"", "procedureType = \"OperationProcedure\""]],
    ["Recipe", "F9A6EB40-2DE4-4AF5", ["dc:title = \"Some Operation\"", "recipeType = \"ProcessRecipe\""]],
    ["SafetyItem", "0566910F-2C23-443F", ["dc:title = \"Hazardous Material Detection\"", "releaseDate = \"4/29/2003\""]],
  ];
  const e36ExampleSVG = () => {
    let s = "";
    E36_EXAMPLE.forEach((r, i) => {
      const y0 = 40 + i * 58;
      const cy = y0 + 23;
      s += `<rect x="10" y="${y0}" width="190" height="46" rx="8" fill="#16243d" stroke="#22d3ee"/>
        <text x="105" y="${y0 + 19}" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="600">e36base:${r[0]}</text>
        <text x="105" y="${y0 + 35}" text-anchor="middle" fill="#8aa0bf" font-size="10">${r[1]}…</text>
        <rect x="330" y="${y0 + 2}" width="380" height="20" rx="4" fill="none" stroke="#8aa0bf"/>
        <text x="340" y="${y0 + 16}" fill="#e6edf7" font-size="11">${r[2][0]}</text>
        <rect x="330" y="${y0 + 24}" width="380" height="20" rx="4" fill="none" stroke="#8aa0bf"/>
        <text x="340" y="${y0 + 38}" fill="#e6edf7" font-size="11">${r[2][1]}</text>
        <path d="M200 ${cy - 8} L330 ${y0 + 12}" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>
        <path d="M200 ${cy + 8} L330 ${y0 + 34}" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>`;
    });
    return `<svg viewBox="0 0 740 335" role="img" aria-label="Identity and metadata example graph">${ARROW}
      <text x="10" y="24" fill="#8aa0bf" font-size="11">${e32t("Subject (record)", "Chủ thể (bản ghi)")}</text>
      <text x="330" y="24" fill="#8aa0bf" font-size="11">${e32t("Literal values (predicate = value)", "Giá trị chữ (vị từ = giá trị)")}</text>
      ${s}
      <text x="10" y="330" fill="#8aa0bf" font-size="11">${e32t("Summary drawing of Figure R1-1 (validation result) with the five sample records.", "Hình tóm tắt của Figure R1-1 (kết quả kiểm tra) với năm bản ghi mẫu.")}</text></svg>`;
  };

  // ---------- E38: cluster tool communications figures ----------
  const e38Box = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#16243d" stroke="#22d3ee"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" fill="#e6edf7" font-size="12">${t}</text>`;
  const e38Ell = (cx, cy, rx, ry, t) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#16243d" stroke="#fbbf24"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#e6edf7" font-size="12">${t}</text>`;
  const e38Arr = (x1, y1, x2, y2, lbl, lx, ly) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/><text x="${lx}" y="${ly}" fill="#8aa0bf" font-size="10.5">${e32t(...lbl)}</text>`;
  const e38OverviewSVG = () => `
    <svg viewBox="0 0 720 130" role="img" aria-label="Cluster tool overview">${ARROW}
      ${e38Box(10, 30, 150, 56, e32t("Factory", "Nhà máy"))}
      ${e38Box(195, 30, 160, 56, e32t("Cassette module", "Cassette module"))}
      ${e38Box(390, 30, 160, 56, e32t("Transport module", "Transport module"))}
      ${e38Box(560, 30, 150, 56, e32t("Process modules", "Process module"))}
      <path d="M160 58 L195 58" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <path d="M355 58 L390 58" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <path d="M550 58 L560 58" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <text x="360" y="120" text-anchor="middle" fill="#8aa0bf" font-size="11">${e32t("Summary drawing (not a figure of the standard). The cluster controller supervises all modules over the services.", "Hình tóm tắt (không phải hình gốc của tiêu chuẩn). Cluster controller giám sát mọi module qua các dịch vụ.")}</text>
    </svg>`;
  const e38FigureSVG = () => `
    <svg viewBox="0 0 720 420" role="img" aria-label="Cluster tool module illustration">${ARROW}
      ${e38Ell(360, 50, 80, 28, "Material")}
      ${e38Box(50, 110, 160, 50, "Material Movement")}
      ${e38Box(510, 110, 160, 50, "Material Processing")}
      ${e38Ell(360, 200, 85, 30, "Module Resources")}
      ${e38Box(40, 300, 160, 44, "Exception Handling")}
      ${e38Box(520, 300, 160, 44, "Recipe Management")}
      ${e38Box(190, 362, 160, 40, "Event Reporting")}
      ${e38Box(370, 362, 160, 40, "Object Services")}
      ${e38Arr(130, 110, 290, 70, ["specifies movement of", "xác định chuyển động của"], 120, 90)}
      ${e38Arr(590, 110, 430, 70, ["specifies processing of", "xác định xử lý của"], 470, 90)}
      ${e38Arr(180, 160, 285, 192, ["specifies movement by", "xác định chuyển động bởi"], 110, 180)}
      ${e38Arr(540, 160, 435, 192, ["specifies processing by", "xác định xử lý bởi"], 470, 180)}
      ${e38Arr(120, 300, 280, 222, ["uses for exception report/recovery", "dùng cho báo cáo/khôi phục ngoại lệ"], 40, 270)}
      ${e38Arr(600, 300, 470, 225, ["uses for process definition", "dùng để định nghĩa xử lý"], 540, 262)}
      ${e38Arr(600, 160, 600, 300, ["refers to process specification", "tham chiếu đặc tả xử lý"], 606, 236)}
      ${e38Arr(270, 362, 320, 230, ["provides reporting on", "cung cấp báo cáo về"], 215, 330)}
      ${e38Arr(450, 362, 400, 230, ["provides access to", "cung cấp truy cập tới"], 430, 330)}
    </svg>`;
  const e38ModuleSVG = () => `
    <svg viewBox="0 0 720 370" role="img" aria-label="Cluster tool module information model">${ARROW}
      ${e38Box(280, 8, 160, 40, "Cluster Controller")}
      ${e38Box(20, 90, 130, 36, "Cluster Tool")}
      ${e38Box(230, 90, 130, 36, "Module")}
      ${e38Box(460, 90, 130, 36, "Module Resource")}
      ${e38Box(600, 90, 110, 36, "Material Location")}
      ${e38Box(600, 170, 110, 36, "Material")}
      ${e38Box(20, 220, 130, 36, "Transport Module")}
      ${e38Box(230, 220, 130, 36, "Interface Flange")}
      ${e38Box(430, 220, 130, 36, "Attached Module")}
      ${e38Box(340, 320, 120, 36, "Process Module")}
      ${e38Box(500, 320, 120, 36, "Cassette Module")}
      ${e38Arr(280, 28, 150, 90, ["controlled by", "được điều khiển bởi"], 190, 52)}
      ${e38Arr(360, 48, 525, 90, ["supervises", "giám sát"], 470, 60)}
      <path d="M150 108 L230 108" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="158" y="100" fill="#8aa0bf" font-size="10.5">${e32t("contains 3+", "chứa 3+")}</text>
      <path d="M360 108 L460 108" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="364" y="124" fill="#8aa0bf" font-size="10.5">${e32t("contains and coordinates 1+", "chứa và điều phối 1+")}</text>
      <path d="M590 108 L600 108" stroke="#8aa0bf" stroke-width="1.2"/>
      <path d="M655 126 L655 170" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="662" y="152" fill="#8aa0bf" font-size="10.5">${e32t("occupied by", "bị chiếm bởi")}</text>
      <path d="M270 126 L90 220" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="140" y="180" fill="#8aa0bf" font-size="10.5">${e32t("may be a", "có thể là")}</text>
      <path d="M150 238 L230 238" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="152" y="232" fill="#8aa0bf" font-size="10.5">${e32t("contains 2+", "chứa 2+")}</text>
      <path d="M360 238 L430 238" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="364" y="232" fill="#8aa0bf" font-size="10.5">${e32t("attaches 1+", "gắn 1+")}</text>
      <path d="M480 256 L400 320" stroke="#8aa0bf" stroke-width="1.2"/>
      <path d="M495 256 L560 320" stroke="#8aa0bf" stroke-width="1.2"/>
      <text x="420" y="300" fill="#8aa0bf" font-size="10.5">${e32t("may be a", "có thể là")}</text>
      <text x="20" y="366" fill="#8aa0bf" font-size="11">${e32t("Summary drawing of Figure 5 (labels simplified; multiplicities as in the standard).", "Hình tóm tắt của Hình 5 (nhãn rút gọn; số lượng theo tiêu chuẩn).")}</text>
    </svg>`;
  const E38_MAT_LAYOUT = {
    W: 760, H: 380, aria: "Cluster material state model",
    nodes: {
      "EXECUTING": [20, 40, 210, 240],
      "ARRIVED INPUT CM": [60, 84, 150, 36],
      "TRANSFERRING BETWEEN MODULES": [60, 160, 150, 44, "TRANSFERRING|BETWEEN MODULES"],
      "ARRIVED OUTPUT CM": [60, 232, 150, 36],
      "IN PM": [280, 40, 200, 240],
      "ARRIVED INPUT PORT": [305, 84, 150, 36, "ARRIVED INPUT|PORT"],
      "PROCESSING": [305, 160, 150, 36],
      "READY OUTPUT PORT": [305, 232, 150, 36, "READY OUTPUT|PORT"],
      "PROCESS": [500, 40, 240, 240],
      "UNPROCESSED": [525, 84, 190, 34],
      "IN PROCESS": [525, 160, 190, 34],
      "PROCESSED": [525, 232, 190, 34],
      "READY FOR PROCESSING IN CLUSTER": [20, 320, 190, 44, "READY FOR|PROCESSING IN CLUSTER"],
      "PROCESSING IN CLUSTER COMPLETE": [300, 320, 200, 44, "PROCESSING IN|CLUSTER COMPLETE"],
      "PROCESSING IN CLUSTER PARTIAL": [530, 320, 200, 44, "PROCESSING IN|CLUSTER PARTIAL"],
    },
    groups: ["EXECUTING", "IN PM", "PROCESS"],
    aliases: {
      "Ready for processing in cluster": "READY FOR PROCESSING IN CLUSTER",
      "Arrived input CM": "ARRIVED INPUT CM",
      "Transferring between modules": "TRANSFERRING BETWEEN MODULES",
      "In PM: arrived input port": "ARRIVED INPUT PORT",
      "In PM: processing": "PROCESSING",
      "In PM: ready output port": "READY OUTPUT PORT",
      "Unprocessed": "UNPROCESSED",
      "In process": "IN PROCESS",
      "Processed": "PROCESSED",
      "Arrived output CM": "ARRIVED OUTPUT CM",
      "Processing in cluster complete": "PROCESSING IN CLUSTER COMPLETE",
    },
  };
  const e38SessionSVG = () => `
    <svg viewBox="0 0 720 300" role="img" aria-label="Required HSMS sessions">${ARROW}
      ${e38Box(280, 10, 160, 40, "Cluster Controller")}
      ${e38Box(40, 120, 160, 40, "Cassette Module")}
      ${e38Box(520, 120, 160, 40, "Process Module")}
      ${e38Box(280, 230, 160, 40, "Transport Module")}
      ${e38Arr(300, 50, 120, 120, ["object, material, exception, event", "object, vật liệu, ngoại lệ, sự kiện"], 110, 80)}
      ${e38Arr(420, 50, 600, 120, ["object, processing, recipe, material, exception, event", "object, xử lý, recipe, vật liệu, ngoại lệ, sự kiện"], 480, 80)}
      ${e38Arr(360, 50, 360, 230, ["object, material, exception, event", "object, vật liệu, ngoại lệ, sự kiện"], 370, 150)}
      ${e38Arr(200, 140, 280, 240, ["object, material", "object, vật liệu"], 205, 205)}
      ${e38Arr(520, 140, 440, 240, ["object, material", "object, vật liệu"], 470, 205)}
      <text x="20" y="292" fill="#8aa0bf" font-size="11">${e32t("Summary drawing of Table 1. The arrow points from client to server; the client opens the connection.", "Hình tóm tắt của Bảng 1. Mũi tên trỏ từ client tới server; client mở kết nối.")}</text>
    </svg>`;

  // ---------- E41: exception management figures ----------
  const e41OverviewSVG = () => `
    <svg viewBox="0 0 720 210" role="img" aria-label="Exception management overview">${ARROW}
      ${e38Box(30, 70, 200, 64, "EXCEPTION AGENT")}
      ${e38Box(490, 70, 200, 64, "DECISION AUTHORITY")}
      <path d="M230 92 L490 92" stroke="#fbbf24" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="84" text-anchor="middle" fill="#e6edf7" font-size="11">${e32t("EX POST, EX CLEARED (reports)", "EX POST, EX CLEARED (báo cáo)")}</text>
      <path d="M490 122 L230 122" stroke="#22d3ee" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="150" text-anchor="middle" fill="#e6edf7" font-size="11">${e32t("EX RECOVER, EX RECOVERY ABORT (requests)", "EX RECOVER, EX RECOVERY ABORT (yêu cầu)")}</text>
      <text x="30" y="200" fill="#8aa0bf" font-size="11">${e32t("Summary of the four message groups. Error conditions can use recovery; alarms only report.", "Tóm tắt bốn nhóm thông điệp. Error condition có thể khôi phục; alarm chỉ báo cáo.")}</text>
    </svg>`;
  const E41_SEQ_REPORT = {
    W: 640, aria: "Exception reporting message flow",
    parts: [{ id: "A", label: "EXCEPTION AGENT", x: 120 }, { id: "D", label: "DECISION AUTHORITY", x: 440 }],
    steps: [
      { note: e32t("Abnormal situation detected", "Phát hiện bất thường"), at: "A" },
      { f: "A", t: "D", label: "EX POST" },
      { note: e32t("Situation resolved", "Bất thường đã hết"), at: "A" },
      { f: "A", t: "D", label: "EX CLEARED" },
    ],
  };
  const E41_SEQ_RECOVERY = {
    W: 640, aria: "Recovery action message flow",
    parts: [{ id: "A", label: "EXCEPTION AGENT", x: 120 }, { id: "D", label: "DECISION AUTHORITY", x: 440 }],
    steps: [
      { f: "A", t: "D", label: "EX POST" },
      { note: e32t("Choose a supplied action", "Chọn một hành động"), at: "D" },
      { f: "D", t: "A", label: "EX RECOVER" },
      { f: "A", t: "D", label: "EX RECOVER ACK" },
      { note: e32t("Action runs to completion", "Hành động chạy đến khi xong"), at: "A" },
      { f: "A", t: "D", label: "EX CLEARED" },
      { f: "A", t: "D", label: "EX RECOVERY COMPLETE" },
    ],
  };
  const E41_STATE_LAYOUT = {
    W: 760, H: 340, aria: "Exception condition state model",
    nodes: {
      "CLEARED": [40, 157, 130, 36],
      "SET": [220, 60, 260, 230],
      "NOT POSTED": [250, 90, 130, 40],
      "POSTED": [250, 200, 130, 40],
      "NOTRECOVERING": [580, 70, 150, 36],
      "RECOVERING": [525, 160, 120, 36],
      "ABORTING-RECOVERY": [580, 250, 150, 36],
    },
    groups: ["SET"],
    lbl: {
      "CLEARED>>SET": [195, 160],
      "SET>>CLEARED": [195, 196],
      "NOT POSTED>>POSTED": [345, 165],
      "POSTED>>NOT POSTED": [282, 165],
      "NOTRECOVERING>>RECOVERING": [648, 122],
      "RECOVERING>>NOTRECOVERING": [608, 150],
    },
    decor: [
      { x: 10, y: 10, w: 740, h: 320, label: "EXSTATE" },
      { x: 30, y: 40, w: 470, h: 280, label: "REPORTING" },
      { x: 515, y: 40, w: 225, h: 280, label: "RECOVERY" },
    ],
  };
  const e41FigSeq = (L) => seqSVG(L);
  // ---------- E41: end ----------

  // ---------- E42: recipe management figures ----------
  const e42OverviewSVG = () => `
    <svg viewBox="0 0 720 230" role="img" aria-label="Recipe management overview">${ARROW}
      ${e38Box(265, 10, 190, 50, "NAMESPACE MANAGER")}
      ${e38Box(20, 130, 200, 56, "RECIPE NAMESPACE")}
      ${e38Box(500, 130, 200, 56, "RECIPE EXECUTOR")}
      <path d="M300 60 L150 130" stroke="#8aa0bf" stroke-dasharray="4 4" fill="none"/>
      <path d="M420 60 L560 130" stroke="#8aa0bf" stroke-dasharray="4 4" fill="none"/>
      <path d="M220 150 L500 150" stroke="#fbbf24" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="143" text-anchor="middle" fill="#e6edf7" font-size="11">download</text>
      <path d="M500 172 L220 172" stroke="#22d3ee" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="192" text-anchor="middle" fill="#e6edf7" font-size="11">upload</text>
      <text x="20" y="222" fill="#8aa0bf" font-size="11">${e32t("Managed recipes sit in the namespace under the manager; execution recipes sit in the executor.", "Managed recipe nằm trong namespace dưới manager; execution recipe nằm trong executor.")}</text>
    </svg>`;

  const e42Area = (x, y, w, h, title, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#16243d" stroke="#22d3ee"/>
      <text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="600">${title}</text>
      ${lines.map((ln, i) => `<text x="${x + w / 2}" y="${y + 50 + i * 16}" text-anchor="middle" fill="#8aa0bf" font-size="11">${ln}</text>`).join("")}`;

  const e42FigRecipeTypes = () => `
    <svg viewBox="0 0 720 240" role="img" aria-label="Recipe types">${ARROW}
      <rect x="150" y="10" width="420" height="60" rx="10" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>
      <text x="168" y="28" fill="#8aa0bf" font-size="11">${e32t("RECIPE (supertype, not implemented)", "RECIPE (siêu kiểu, không triển khai)")}</text>
      <text x="360" y="54" text-anchor="middle" fill="#e6edf7" font-size="12">${e32t("body + common attributes", "phần thân + thuộc tính chung")}</text>
      <path d="M250 70 L155 130 M470 70 L565 130" stroke="#8aa0bf" fill="none"/>
      ${e38Box(40, 130, 230, 60, "MANAGED RECIPE")}
      ${e38Box(450, 130, 230, 60, "EXECUTION RECIPE")}
      <path d="M270 152 L450 152" stroke="#fbbf24" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="146" text-anchor="middle" fill="#e6edf7" font-size="11">download</text>
      <path d="M450 176 L270 176" stroke="#22d3ee" stroke-width="1.5" marker-end="url(#semiArr)"/>
      <text x="360" y="198" text-anchor="middle" fill="#e6edf7" font-size="11">upload</text>
      <text x="20" y="230" fill="#8aa0bf" font-size="11">${e32t("Managed: in a namespace (attributes, body, agent-specific datasets). Execution: in the executor (no agent-specific dataset).", "Managed: trong namespace (thuộc tính, phần thân, tập dữ liệu riêng cho agent). Execution: trong executor (không có tập dữ liệu riêng cho agent).")}</text>
    </svg>`;

  const e42FigClassTree = () => `
    <svg viewBox="0 0 560 330" role="img" aria-label="Recipe classes for a furnace">${ARROW}
      ${e38Box(40, 20, 170, 40, "PROCESS")}
      ${e38Box(40, 95, 170, 40, "FURNACE")}
      ${e38Box(40, 170, 170, 40, "DIFFUSION")}
      ${e38Box(40, 245, 170, 40, "NORMAL CYCLE")}
      ${e38Box(300, 245, 230, 40, "DryOx;4 (recipe)")}
      ${e38Box(330, 20, 170, 40, "SERVICE")}
      ${e38Box(330, 95, 170, 40, "CALIBRATION")}
      ${e38Box(330, 170, 170, 40, "CLEANING")}
      <path d="M125 60 L125 95 M125 135 L125 170 M125 210 L125 245 M210 265 L300 265 M415 60 L415 95 M415 135 L415 170" stroke="#8aa0bf" fill="none"/>
      <text x="20" y="312" fill="#8aa0bf" font-size="11">${e32t("Identifier of DryOx;4: /PROCESS/FURNACE/DIFFUSION/NORMAL CYCLE/DryOx;4", "Định danh của DryOx;4: /PROCESS/FURNACE/DIFFUSION/NORMAL CYCLE/DryOx;4")}</text>
      <text x="20" y="328" fill="#8aa0bf" font-size="11">${e32t("PROCESS and SERVICE are primary classes. CALIBRATION and CLEANING are typical SERVICE subclasses (illustrative).", "PROCESS và SERVICE là lớp chính. CALIBRATION và CLEANING là các lớp con SERVICE điển hình (minh họa).")}</text>
    </svg>`;

  const e42FigNamespace = () => `
    <svg viewBox="0 0 720 330" role="img" aria-label="Recipe namespace model">${ARROW}
      ${e38Box(250, 10, 220, 50, "RECIPE NAMESPACE MANAGER")}
      <rect x="30" y="110" width="660" height="200" rx="12" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>
      <text x="46" y="130" fill="#8aa0bf" font-size="11">${e32t("RECIPE NAMESPACE (passive)", "RECIPE NAMESPACE (thụ động)")}</text>
      ${e38Box(60, 160, 230, 80, "RECIPE NAMESPACE SEGMENT")}
      ${e38Box(430, 160, 230, 80, "RECIPE (managed)")}
      <path d="M360 60 L360 110" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>
      <text x="372" y="90" fill="#e6edf7" font-size="11">${e32t("manages", "quản lý")}</text>
      <path d="M300 60 L175 160" stroke="#8aa0bf" stroke-dasharray="4 4" fill="none"/>
      <text x="200" y="122" fill="#8aa0bf" font-size="11">${e32t("supervises", "giám sát")}</text>
      <path d="M290 200 L430 200" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>
      <text x="360" y="192" text-anchor="middle" fill="#e6edf7" font-size="11">0..*</text>
      <text x="20" y="326" fill="#8aa0bf" font-size="11">${e32t("Identifiers are unique inside the namespace. The manager keeps integrity; the segment does the storage.", "Định danh là duy nhất bên trong namespace. Manager giữ tính toàn vẹn; segment thực hiện lưu trữ.")}</text>
    </svg>`;

  const e42FigSupervisor = () => `
    <svg viewBox="0 0 720 280" role="img" aria-label="Namespace provided by supervisor">${ARROW}
      ${e38Box(230, 10, 260, 60, "SUPERVISOR (centralized namespace)")}
      ${e38Box(20, 150, 170, 60, "DISKLESS MODULE 1")}
      ${e38Box(190, 150, 170, 60, "DISKLESS MODULE 2")}
      ${e38Box(360, 150, 170, 60, "DISKLESS MODULE 3")}
      ${e38Box(530, 150, 170, 60, "DISKLESS MODULE 4")}
      <path d="M360 70 L105 150 M360 70 L275 150 M360 70 L445 150 M360 70 L615 150" stroke="#8aa0bf" fill="none"/>
      <text x="20" y="252" fill="#8aa0bf" font-size="11">${e32t("Each module uses the supervisor's namespace; its recipe executor still runs the recipes.", "Mỗi module dùng namespace của supervisor; recipe executor của nó vẫn chạy recipe.")}</text>
    </svg>`;

  const e42FigDRNS = () => `
    <svg viewBox="0 0 720 320" role="img" aria-label="Distributed recipe namespace model">${ARROW}
      ${e38Box(240, 10, 240, 56, "DRNS MANAGER")}
      ${e38Box(20, 120, 200, 56, "DRNS (namespace)")}
      ${e38Box(500, 120, 200, 56, "DRNS RECORDER")}
      ${e38Box(40, 230, 150, 60, "DRNS SEGMENT")}
      ${e38Box(235, 230, 150, 60, "DRNS SEGMENT")}
      ${e38Box(430, 230, 250, 60, "DRNS SEGMENT (master)")}
      <path d="M280 66 L120 120 M440 66 L600 120 M320 66 L115 230 M320 66 L310 230 M320 66 L555 230" stroke="#8aa0bf" fill="none"/>
      <text x="20" y="314" fill="#8aa0bf" font-size="11">${e32t("Segments attach to the manager. The recorder backs up the segment list and change requests in progress.", "Segment gắn vào manager. Recorder sao lưu danh sách segment và yêu cầu thay đổi đang xử lý.")}</text>
    </svg>`;

  const e42FigExecStorage = () => `
    <svg viewBox="0 0 720 280" role="img" aria-label="Object model for recipe executor">${ARROW}
      <rect x="20" y="15" width="680" height="250" rx="12" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>
      <text x="36" y="36" fill="#8aa0bf" font-size="11">RECIPE EXECUTOR</text>
      ${e42Area(50, 70, 190, 160, "VERIFICATION AREA", [e32t("Unverified downloads", "Bản download chưa verify"), e32t("Discard or move", "Hủy hoặc chuyển"), e32t("after the check", "sau khi kiểm tra")])}
      ${e42Area(265, 70, 190, 160, "RECIPE EXECUTION", [e32t("Selected executable", "Bản thực thi đã chọn"), e32t("copy, fully protected", "được bảo vệ hoàn toàn"), e32t("for this cycle", "cho chu kỳ này")])}
      ${e42Area(480, 70, 190, 160, "EXECUTION RECIPE", [e32t("Optional extra storage", "Lưu trữ thêm tùy chọn"), e32t("for recipes not selected", "cho recipe chưa chọn"), e32t("protected unless allowed", "được bảo vệ trừ khi cho phép")])}
      <path d="M240 150 L265 150" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>
      <text x="252" y="142" text-anchor="middle" fill="#e6edf7" font-size="10">${e32t("select", "select")}</text>
      <path d="M480 190 L455 190" stroke="#fbbf24" stroke-width="1.4" marker-end="url(#semiArr)"/>
      <text x="467" y="182" text-anchor="middle" fill="#e6edf7" font-size="10">${e32t("select", "select")}</text>
    </svg>`;

  const e42FigFSM = () => {
    const rows = [
      ["VERIFICATION", "UNVERIFIED", "VERIFIED", "verify / update"],
      ["APPROVAL", "UNAPPROVED", "APPROVED", "approve / unprotect"],
      ["PROTECTION", "UNPROTECTED", "PROTECTED", "protect / unprotect"],
      ["LINKAGE", "UNLINKED", "LINKED", "link / unlink"],
      ["CERTIFICATION", "UNCERTIFIED", "CERTIFIED", "certify / de-certify"],
    ];
    const body = rows.map((r, i) => {
      const y0 = 60 + i * 52;
      return `<text x="40" y="${y0 + 20}" fill="#e6edf7" font-size="11" font-weight="600">${r[0]}</text>
        <rect x="200" y="${y0}" width="170" height="30" rx="8" fill="#16243d" stroke="#22d3ee"/>
        <text x="285" y="${y0 + 19}" text-anchor="middle" fill="#e6edf7" font-size="11">${r[1]}</text>
        <rect x="450" y="${y0}" width="170" height="30" rx="8" fill="#16243d" stroke="#22d3ee"/>
        <text x="535" y="${y0 + 19}" text-anchor="middle" fill="#e6edf7" font-size="11">${r[2]}</text>
        <path d="M370 ${y0 + 12} L450 ${y0 + 12}" stroke="#fbbf24" stroke-width="1.3" marker-end="url(#semiArr)"/>
        <path d="M450 ${y0 + 24} L370 ${y0 + 24}" stroke="#22d3ee" stroke-width="1.3" marker-end="url(#semiArr)"/>
        <text x="410" y="${y0 + 42}" text-anchor="middle" fill="#8aa0bf" font-size="10">${r[3]}</text>`;
    }).join("");
    return `
    <svg viewBox="0 0 720 350" role="img" aria-label="Recipe available state model">${ARROW}
      <rect x="20" y="15" width="680" height="315" rx="12" fill="none" stroke="#8aa0bf" stroke-dasharray="5 4"/>
      <text x="36" y="36" fill="#8aa0bf" font-size="11">${e32t("RECIPE AVAILABLE (AND-substates, all active at once)", "RECIPE AVAILABLE (các trạng thái con AND, hoạt động cùng lúc)")}</text>
      ${body}
      <text x="30" y="344" fill="#8aa0bf" font-size="11">${e32t("Creating a recipe starts every row in its first state. Yellow arrows go forward; blue arrows go back.", "Tạo recipe đưa mọi hàng về trạng thái đầu. Mũi tên vàng là chiều thuận; mũi tên xanh là chiều ngược.")}</text>
    </svg>`;
  };

  const E42_VERIFY_SEQ = {
    W: 720, aria: "Verify recipe scenario",
    parts: [{ id: "U", label: "SERVICE USER", x: 110 }, { id: "M", label: "NAMESPACE MANAGER", x: 360 }, { id: "E", label: "RECIPE EXECUTOR", x: 610 }],
    steps: [
      { f: "U", t: "M", label: "RMNAction (verify)" },
      { f: "M", t: "U", label: "intent to comply" },
      { f: "M", t: "E", label: "verify request" },
      { f: "E", t: "M", label: "result, refs, params" },
      { f: "M", t: "U", label: "RMNComplete" },
    ],
  };
  const E42_SELECT_SEQ = {
    W: 660, aria: "RMESelect with RMEComplete notification",
    parts: [{ id: "U", label: "SERVICE USER", x: 150 }, { id: "E", label: "RECIPE EXECUTOR", x: 500 }],
    steps: [
      { f: "U", t: "E", label: "RMESelect" },
      { f: "E", t: "U", label: "intent to perform" },
      { note: e32t("Validate the set; move to execution area", "Xác nhận cả tập; chuyển vào vùng thực thi"), at: "E" },
      { f: "E", t: "U", label: "RMEComplete" },
    ],
  };
  // ---------- E42: end ----------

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

  // ---------- E39: object tree with an object specifier ----------
  function ossSVG() {
    const vi = lang() === "vi";
    const node = (x, y, t, s) => `
      <rect x="${x}" y="${y}" width="170" height="54" rx="10" fill="#16243d" stroke="#22d3ee" stroke-width="1.5"/>
      <text x="${x + 85}" y="${y + 24}" text-anchor="middle" fill="#e6edf7" font-size="13" font-weight="700">${t}</text>
      <text x="${x + 85}" y="${y + 42}" text-anchor="middle" fill="#8aa0bf" font-size="10">${s}</text>`;
    return `
      <svg viewBox="0 0 800 190" role="img" aria-label="OSS object tree">${ARROW}
        ${node(20, 60, vi ? "Đối tượng sở hữu" : "Owner object", "Factory:F1")}
        ${node(300, 20, vi ? "Đối tượng con A" : "Owned object A", "Line:L2")}
        ${node(300, 110, vi ? "Đối tượng con B" : "Owned object B", "Line:L3")}
        ${node(580, 20, vi ? "Thành phần" : "Component", "Tool:T3")}
        <line x1="190" y1="80" x2="298" y2="50" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="190" y1="90" x2="298" y2="130" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <line x1="470" y1="45" x2="578" y2="45" stroke="#fbbf24" stroke-width="2" marker-end="url(#semiArr)"/>
        <text x="400" y="182" text-anchor="middle" fill="#e6edf7" font-size="12">${vi ? "Đường dẫn (object specifier): Factory:F1>Line:L2>Tool:T3>" : "Object specifier: Factory:F1>Line:L2>Tool:T3>"}</text>
        <text x="400" y="170" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "Mỗi đối tượng do đối tượng đứng trước sở hữu" : "Each object is owned by the one before it"}</text>
      </svg>`;
  }

  // ---------- E40: shared SVG helpers ----------
  const e40Box = (x, y, w, h, label, sub, hi) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hi ? "#1e3a5f" : "#16243d"}" stroke="${hi ? "#fbbf24" : "#22d3ee"}" stroke-width="1.4"/>
      <text x="${x + w / 2}" y="${sub ? y + h / 2 - 2 : y + h / 2 + 4}" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="700">${label}</text>
      ${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 12}" text-anchor="middle" fill="#8aa0bf" font-size="10">${sub}</text>` : ""}`;
  const e40Grp = (x, y, w, h, label) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="rgba(34,211,238,0.05)" stroke="#22d3ee" stroke-dasharray="5 4" stroke-width="1.2"/>
      <text x="${x + 10}" y="${y + 16}" fill="#8aa0bf" font-size="11" font-weight="700">${label}</text>`;
  const e40Path = (d) => `<path d="${d}" fill="none" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>`;
  const e40Num = (x, y, n) => `<text x="${x}" y="${y}" fill="#fbbf24" font-size="12" font-weight="700">${n}</text>`;
  const e40Seg = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#22d3ee" stroke-width="1.4"/>`;

  // Figure 1: cluster tool hierarchical recipe relationships (E40 §7.5)
  function e40HierSVG() {
    const vi = lang() === "vi";
    const rows = [
      { c: ["Sequence", "Erma"], s: null },
      { c: ["Sequence Step (SS)", "AB"], s: ["SS:AA", "SS:AC"] },
      { c: ["Process Recipe (PR)", "BB"], s: ["PR:BA", "PR:BC"] },
      { c: ["Process Step (PS)", "CB"], s: ["PS:CA", "PS:CC"] },
      { c: ["Process Parameter (PP)", "DB"], s: ["PP:DA", "PP:DC"] }
    ];
    const Y = (i) => 14 + i * 70;
    let out = "";
    rows.forEach((r, i) => {
      const y = Y(i);
      if (i > 0) {
        out += e40Seg(400, y - 26, 400, y) + e40Seg(205, y - 13, 595, y - 13) + e40Seg(205, y - 13, 205, y) + e40Seg(595, y - 13, 595, y);
      }
      out += e40Box(320, y, 160, 44, r.c[0], r.c[1], true);
      if (r.s) {
        const [l, rr] = r.s.map((t) => t.split(":"));
        out += e40Box(150, y, 110, 44, l[0], l[1]) + e40Box(540, y, 110, 44, rr[0], rr[1]);
      }
    });
    const legend = vi
      ? "Chuỗi ví dụ: Erma > AB > BB > CB > DB (mỗi cấp chứa các cấp con bên dưới)"
      : "Example chain: Erma > AB > BB > CB > DB (each level contains the levels below)";
    return `
      <svg viewBox="0 0 800 380" role="img" aria-label="E40 cluster tool recipe hierarchy">${ARROW}
        ${out}
        <text x="400" y="362" text-anchor="middle" fill="#8aa0bf" font-size="12">${legend}</text>
      </svg>`;
  }

  // Figure 4: process job state model (E40 §8.3). Transition numbers follow Table 1.
  function e40StateSVG() {
    return `
      <svg viewBox="0 0 820 540" role="img" aria-label="E40 process job state model">${ARROW}
        <rect x="10" y="10" width="800" height="520" rx="14" fill="none" stroke="#8aa0bf" stroke-width="1.2"/>
        <text x="800" y="30" text-anchor="end" fill="#8aa0bf" font-size="11" font-weight="700">PROCESS JOB</text>
        ${e40Grp(170, 40, 560, 270, "ACTIVE")}
        ${e40Grp(190, 66, 260, 204, "EXECUTING")}
        ${e40Grp(480, 116, 170, 124, "PAUSE")}
        ${e40Grp(190, 355, 530, 110, "POST ACTIVE")}
        <circle cx="95" cy="44" r="6" fill="#e6edf7"/>
        ${e40Box(40, 100, 110, 40, "QUEUED/POOLED")}
        ${e40Box(200, 100, 160, 36, "SETTING UP")}
        ${e40Box(200, 165, 160, 36, "WAITING FOR START")}
        ${e40Box(200, 225, 160, 36, "PROCESSING")}
        ${e40Box(495, 142, 130, 32, "PAUSING")}
        ${e40Box(495, 190, 130, 32, "PAUSED")}
        <circle cx="420" cy="206" r="12" fill="#16243d" stroke="#fbbf24" stroke-width="1.4"/>
        <text x="420" y="210" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">H</text>
        ${e40Box(500, 60, 150, 36, "STOPPING")}
        ${e40Box(500, 255, 150, 36, "ABORTING")}
        ${e40Box(200, 390, 160, 40, "PROCESS COMPLETE")}
        ${e40Box(540, 375, 150, 38, "ABORTED")}
        ${e40Box(540, 420, 150, 38, "STOPPED")}
        <circle cx="400" cy="503" r="10" fill="none" stroke="#e6edf7" stroke-width="1.5"/>
        <circle cx="400" cy="503" r="5" fill="#e6edf7"/>
        ${e40Path("M95 50 V100")}${e40Num(104, 78, "1")}
        ${e40Path("M150 118 H200")}${e40Num(166, 112, "2")}
        ${e40Path("M280 136 V165")}${e40Num(288, 152, "3")}
        ${e40Path("M200 130 H182 V243 H200")}${e40Num(160, 190, "4")}
        ${e40Path("M280 201 V225")}${e40Num(288, 215, "5")}
        ${e40Path("M280 261 V390")}${e40Num(288, 330, "6")}
        ${e40Path("M400 465 V494")}${e40Num(408, 486, "7")}
        ${e40Path("M450 158 H495")}${e40Num(458, 152, "8")}
        ${e40Path("M560 174 V190")}${e40Num(568, 184, "9")}
        ${e40Path("M495 206 H432")}${e40Num(452, 200, "10")}
        ${e40Path("M408 206 H362")}
        ${e40Path("M450 78 H500")}${e40Num(458, 72, "11")}
        ${e40Path("M560 116 V96")}${e40Num(568, 110, "12")}
        ${e40Path("M450 265 H500")}${e40Num(458, 259, "13")}
        ${e40Path("M650 72 H700 V273 H650")}${e40Num(706, 170, "14")}
        ${e40Path("M560 240 V255")}${e40Num(568, 250, "15")}
        ${e40Path("M615 291 V375")}${e40Num(624, 336, "16")}
        ${e40Path("M650 88 H722 V439 H690")}${e40Num(730, 300, "17")}
        ${e40Path("M95 140 V503 H391")}${e40Num(104, 320, "18")}
      </svg>`;
  }

  // Figure 2 (normal message flow) and Figure 3 (manual start), E40 §8.2
  function e40FlowSVG() {
    const vi = lang() === "vi";
    const life = (x, title, h) => `
      <line x1="${x}" y1="34" x2="${x}" y2="${h}" stroke="#22d3ee" stroke-dasharray="4 4" stroke-width="1.2"/>
      <text x="${x}" y="22" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="700">${title}</text>`;
    const msg = (x1, x2, y, label) => `
      <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#fbbf24" stroke-width="1.6" marker-end="url(#semiArr)"/>
      <text x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle" fill="#e6edf7" font-size="12">${label}</text>`;
    const ph = (y, lines) => `<text fill="#8aa0bf" font-size="11">${lines.map((t, i) => `<tspan x="12" y="${y + i * 13}">${t}</tspan>`).join("")}</text>`;
    const agent = vi ? "PROCESSING AGENT" : "PROCESSING AGENT";
    const sup = "SUPERVISOR";
    const fig2 = `
      <svg viewBox="0 0 800 330" role="img" aria-label="E40 process job message flow">${ARROW}
        ${life(200, agent, 320)}${life(600, sup, 320)}
        ${msg(600, 200, 70, "PR JOB CREATE")}
        ${msg(200, 600, 110, "PR JOB CREATE ACK")}
        ${msg(200, 600, 160, "PR JOB SETUP")}
        ${msg(200, 600, 205, "PR JOB PROCESSING")}
        ${msg(200, 600, 250, "PR JOB PROC COMPLETE")}
        ${msg(200, 600, 295, "PR JOB COMPLETE")}
        ${ph(112, [vi ? "xếp hàng (queued)" : "queued"])}
        ${ph(176, [vi ? "tiền xử lý," : "pre-conditioning,", vi ? "vật liệu đến" : "material arrival"])}
        ${ph(236, [vi ? "đang xử lý" : "processing", vi ? "vật liệu" : "the material"])}
        ${ph(286, [vi ? "vật liệu rời đi," : "material departure,", vi ? "hậu xử lý" : "post-conditioning"])}
      </svg>`;
    const fig3 = `
      <svg viewBox="0 0 800 300" role="img" aria-label="E40 manual start message flow">${ARROW}
        ${life(200, agent, 280)}${life(600, sup, 280)}
        ${msg(200, 600, 70, "PR JOB SETUP")}
        ${msg(200, 600, 110, "PR JOB WAITING START")}
        ${msg(600, 200, 150, "PR JOB START PROC")}
        ${msg(200, 600, 190, "PR JOB START ACK")}
        ${msg(200, 600, 235, "PR JOB PROCESSING")}
        ${ph(66, [vi ? "tiền xử lý," : "pre-conditioning,", vi ? "vật liệu đến" : "material arrival"])}
        ${ph(146, [vi ? "chờ lệnh" : "waiting for", vi ? "khởi động" : "start command"])}
        ${ph(186, [vi ? "bắt đầu" : "initiate", vi ? "xử lý" : "processing"])}
        ${ph(232, [vi ? "xử lý vật liệu" : "processing material"])}
      </svg>`;
    return `
      <h2 class="section-title">${vi ? "Hình 2 · Luồng message chuẩn" : "Figure 2 · Normal message flow"}</h2>
      <div class="card lab-card">${fig2}</div>
      <h2 class="section-title">${vi ? "Hình 3 · Khởi động thủ công" : "Figure 3 · Manual start flow"}</h2>
      <div class="card lab-card">${fig3}</div>`;
  }

  // E40 overview: supervisor -> process job -> processing agent
  function e40OverviewSVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 150" role="img" aria-label="E40 overview">${ARROW}
        ${e40Box(10, 40, 200, 70, "Supervisor", vi ? "Tạo và điều khiển job" : "Creates and controls jobs")}
        ${e40Box(300, 40, 200, 70, "PROCESS JOB", vi ? "Đối tượng động" : "Dynamic object", true)}
        ${e40Box(590, 40, 200, 70, "Processing agent", vi ? "Chạy xử lý vật liệu" : "Runs material processing")}
        ${e40Path("M212 62 H298")}${e40Path("M502 62 H588")}
        <text x="255" y="54" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "tạo · lệnh" : "create · command"}</text>
        <text x="545" y="54" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "tạo · lệnh" : "create · command"}</text>
        ${e40Path("M298 92 H212")}${e40Path("M588 92 H502")}
        <text x="255" y="112" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "mốc · sự kiện" : "milestones · events"}</text>
        <text x="545" y="112" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "mốc · sự kiện" : "milestones · events"}</text>
        <text x="400" y="140" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "Một job = một vật liệu + một công thức + chế độ khởi động" : "One job = one material + one recipe + one start mode"}</text>
      </svg>`;
  }

  // E40.1 overview: which SECS-II streams carry the services
  function e401SVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 210" role="img" aria-label="E40.1 SECS-II mapping overview">${ARROW}
        ${e40Box(10, 60, 180, 80, "Host", vi ? "Supervisor (SECS-II)" : "Supervisor (SECS-II)")}
        ${e40Box(610, 60, 180, 80, vi ? "Thiết bị" : "Equipment", vi ? "Processing agent" : "Processing agent")}
        ${e40Path("M192 100 H608")}
        <text x="400" y="92" text-anchor="middle" fill="#e6edf7" font-size="12">Stream 16 · SECS-II</text>
        <text x="400" y="164" text-anchor="middle" fill="#8aa0bf" font-size="12">S16F3/F4 ${vi ? "tạo job" : "create job"} · S16F5/F6 ${vi ? "lệnh job" : "job command"} · S16F29/F30 ${vi ? "thứ tự vật liệu" : "material order"}</text>
        <text x="400" y="184" text-anchor="middle" fill="#8aa0bf" font-size="12">S16F7/F8 ${vi ? "cảnh báo" : "alert"} · S16F9/F10 ${vi ? "sự kiện" : "event"} · S6F11/F12 ${vi ? "(kiểu E30)" : "(E30 style)"}</text>
        <text x="400" y="204" text-anchor="middle" fill="#8aa0bf" font-size="12">S16F11–F26 ${vi ? "dịch vụ mở rộng (tạo nhiều job, gỡ hàng đợi, đổi tham số...)" : "extended services (multi-create, dequeue, recipe variables...)"}</text>
      </svg>`;
  }

  // ---------- E90: substrate state model (Figure 3) ----------
  // Three concurrent parts inside SUBSTRATE: transport, processing, reading status.
  function e90SubSVG() {
    const node = (x, y, w, h, label, hi) => e40Box(x, y, w, h, label, "", hi);
    return `
      <svg viewBox="0 0 820 490" role="img" aria-label="E90 substrate object state model">${ARROW}
        <rect x="10" y="40" width="800" height="440" rx="12" fill="none" stroke="#8aa0bf" stroke-width="1.2"/>
        <rect x="10" y="12" width="170" height="28" rx="4" fill="#16243d" stroke="#8aa0bf"/>
        <text x="95" y="31" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="700">SUBSTRATE</text>
        <line x1="265" y1="46" x2="265" y2="474" stroke="#8aa0bf" stroke-dasharray="4 3"/>
        <line x1="565" y1="46" x2="565" y2="474" stroke="#8aa0bf" stroke-dasharray="4 3"/>
        <text x="30" y="66" fill="#8aa0bf" font-size="11" font-weight="700">SUBSTRATE TRANSPORT</text>
        <text x="280" y="66" fill="#8aa0bf" font-size="11" font-weight="700">SUBSTRATE PROCESSING</text>
        <text x="580" y="66" fill="#8aa0bf" font-size="11" font-weight="700">SUBSTRATE READING STATUS</text>
        <circle cx="140" cy="84" r="5" fill="#e6edf7"/>
        <circle cx="300" cy="84" r="5" fill="#e6edf7"/>
        <circle cx="600" cy="88" r="5" fill="#e6edf7"/>
        ${node(75, 110, 130, 34, "AT SOURCE")}
        ${node(75, 212, 130, 34, "AT WORK")}
        ${node(75, 314, 130, 34, "AT DESTINATION")}
        ${e40Path("M140 90 V110")}
        ${e40Path("M95 144 V212")}${e40Num(86, 182, "2")}
        ${e40Path("M125 212 V144")}${e40Num(132, 182, "3")}
        ${e40Path("M205 226 C 240 216, 240 240, 205 236")}${e40Num(232, 231, "4")}
        ${e40Path("M95 246 V314")}${e40Num(86, 284, "5")}
        ${e40Path("M125 314 V246")}${e40Num(132, 284, "6")}
        ${e40Path("M140 348 V453")}${e40Num(148, 404, "7")}
        ${e40Path("M75 327 C 40 320, 40 140, 75 135")}${e40Num(36, 232, "8")}
        <circle cx="140" cy="462" r="9" fill="none" stroke="#e6edf7" stroke-width="1.5"/>
        <circle cx="140" cy="462" r="4" fill="#e6edf7"/>
        ${node(340, 110, 150, 34, "NEEDS PROCESSING")}
        ${node(340, 212, 150, 34, "IN PROCESS")}
        ${e40Path("M300 90 V127 H340")}${e40Num(308, 104, "10")}
        ${e40Path("M375 144 V212")}${e40Num(381, 182, "11")}
        ${e40Path("M455 212 V144")}${e40Num(461, 182, "13")}
        ${e40Path("M415 246 V290")}${e40Num(423, 272, "12")}
        ${e40Path("M490 127 H530 V290")}${e40Num(538, 205, "14")}
        <rect x="285" y="290" width="260" height="150" rx="12" fill="rgba(34,211,238,0.05)" stroke="#22d3ee" stroke-dasharray="5 4"/>
        <text x="295" y="306" fill="#8aa0bf" font-size="11" font-weight="700">PROCESSING COMPLETE</text>
        ${node(300, 320, 110, 26, "PROCESSED")}
        ${node(430, 320, 110, 26, "ABORTED")}
        ${node(300, 354, 110, 26, "REJECTED")}
        ${node(430, 354, 110, 26, "LOST")}
        ${node(300, 388, 110, 26, "STOPPED")}
        ${node(430, 388, 110, 26, "SKIPPED")}
        <circle cx="420" cy="371" r="7" fill="#16243d" stroke="#fbbf24" stroke-width="1.2"/>
        <text x="420" y="375" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="700">C</text>
        ${e40Path("M420 440 V462 H151")}${e40Num(300, 456, "9")}
        ${node(600, 100, 130, 34, "NOT CONFIRMED")}
        ${node(600, 220, 130, 34, "WAITING FOR HOST")}
        ${node(575, 330, 90, 34, "CONFIRMED")}
        ${e40Box(680, 330, 120, 34, "CONFIRMATION", "FAILED")}
        ${e40Path("M600 90 V117")}${e40Num(586, 108, "16")}
        ${e40Path("M600 117 H572 V347 H575")}${e40Num(578, 230, "17")}
        ${e40Path("M640 134 V220")}${e40Num(646, 180, "18")}
        ${e40Path("M720 134 V220")}${e40Num(726, 180, "19")}
        ${e40Path("M640 254 V330")}${e40Num(646, 296, "20")}
        ${e40Path("M750 254 H740 V330")}${e40Num(746, 296, "21")}
      </svg>`;
  }

  function e90OverviewSVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 160" role="img" aria-label="E90 overview">${ARROW}
        ${e40Box(10, 45, 200, 70, vi ? "Hệ thống nhà máy" : "Factory system", vi ? "Sở hữu thông tin substrate" : "Owns substrate information")}
        ${e40Box(300, 45, 200, 70, vi ? "Thiết bị" : "Equipment", vi ? "Giữ và theo dõi substrate" : "Holds and tracks substrates", true)}
        ${e40Box(590, 45, 200, 70, vi ? "Vị trí" : "Locations", vi ? "Vị trí substrate và batch" : "Substrate and batch locations")}
        ${e40Path("M212 70 H298")}${e40Path("M502 70 H588")}
        <text x="255" y="62" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "dịch vụ · GetAttr" : "services · GetAttr"}</text>
        <text x="545" y="62" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "trạng thái" : "state"}</text>
        <text x="400" y="145" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "Mỗi chuyển trạng thái được báo bằng sự kiện thu thập (E30)" : "Each state transition is reported as a collection event (E30)"}</text>
      </svg>`;
  }

  function e901SVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 200" role="img" aria-label="E90.1 SECS-II mapping overview">${ARROW}
        ${e40Box(10, 60, 180, 80, "Host", vi ? "Hệ thống nhà máy" : "Factory system")}
        ${e40Box(610, 60, 180, 80, vi ? "Thiết bị" : "Equipment", "Substrate tracking")}
        ${e40Path("M192 100 H608")}
        <text x="400" y="92" text-anchor="middle" fill="#e6edf7" font-size="12">${vi ? "Stream 14 · dịch vụ" : "Stream 14 · services"}</text>
        <text x="400" y="164" text-anchor="middle" fill="#8aa0bf" font-size="12">S14F9/F10 ${vi ? "đăng ký" : "register"} · S14F11/F12 ${vi ? "gỡ" : "remove"} · S14F19/F20 ${vi ? "cập nhật, chấp nhận, hủy" : "update, proceed, cancel"}</text>
        <text x="400" y="184" text-anchor="middle" fill="#8aa0bf" font-size="12">S6F11/F12 ${vi ? "sự kiện chuyển trạng thái (E30)" : "state transition events (E30)"}</text>
      </svg>`;
  }

  // ---------- E94: object model (Figure 1), state model (Figure 2), E94.1 overview ----------
  function e94ObjSVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 820 440" role="img" aria-label="E94 ControlJob object model">${ARROW}
        ${e40Box(330, 20, 160, 44, "Equipment", vi ? "Thiết bị" : "")}
        ${e40Box(30, 160, 150, 50, "ControlJob", vi ? "Job điều khiển" : "")}
        ${e40Box(330, 160, 160, 50, "ProcessJob", "SEMI E40", true)}
        ${e40Box(330, 270, 160, 44, "Material", "")}
        ${e40Box(230, 370, 130, 44, "Carrier", "")}
        ${e40Box(420, 370, 130, 44, "Substrate", "")}
        ${e40Path("M330 42 H105 V160")}
        <text x="200" y="36" text-anchor="middle" fill="#8aa0bf" font-size="11">manages</text>
        <text x="112" y="150" fill="#8aa0bf" font-size="11">0..*</text>
        ${e40Path("M410 64 V160")}
        <text x="418" y="118" fill="#8aa0bf" font-size="11">manages · 0..*</text>
        ${e40Path("M180 185 H330")}
        <text x="240" y="178" text-anchor="middle" fill="#8aa0bf" font-size="11">specifies</text>
        <text x="190" y="176" fill="#8aa0bf" font-size="11">0..1</text>
        <text x="312" y="176" fill="#8aa0bf" font-size="11">1..*</text>
        ${e40Path("M410 210 V270")}
        <text x="418" y="246" fill="#8aa0bf" font-size="11">specifies · 0..*</text>
        ${e40Path("M105 210 V392 H230")}
        <text x="110" y="300" fill="#8aa0bf" font-size="11">uses · 1..*</text>
        <line x1="410" y1="314" x2="410" y2="346" stroke="#22d3ee" stroke-width="1.4"/>
        <line x1="295" y1="346" x2="485" y2="346" stroke="#22d3ee" stroke-width="1.4"/>
        <line x1="295" y1="346" x2="295" y2="370" stroke="#22d3ee" stroke-width="1.4"/>
        <line x1="485" y1="346" x2="485" y2="370" stroke="#22d3ee" stroke-width="1.4"/>
        ${e40Path("M360 392 H420")}
        <text x="366" y="386" fill="#8aa0bf" font-size="11">holds 0..*</text>
      </svg>`;
  }

  // Figure 2: control job state model (Harel style, junction C between transitions 5 and 6)
  function e94StateSVG() {
    return `
      <svg viewBox="0 0 820 540" role="img" aria-label="E94 control job state model">${ARROW}
        <rect x="10" y="10" width="800" height="520" rx="14" fill="none" stroke="#8aa0bf" stroke-width="1.2"/>
        <text x="30" y="34" fill="#8aa0bf" font-size="11" font-weight="700">CONTROLJOB</text>
        <circle cx="60" cy="64" r="5" fill="#e6edf7"/>
        ${e40Box(80, 100, 120, 40, "QUEUED")}
        ${e40Path("M66 70 L92 100")}${e40Num(70, 92, "1")}
        ${e40Path("M200 120 H690")}${e40Num(430, 112, "2")}
        <circle cx="700" cy="120" r="9" fill="none" stroke="#e6edf7" stroke-width="1.5"/>
        <circle cx="700" cy="120" r="4" fill="#e6edf7"/>
        ${e40Path("M200 120 H345 V190")}${e40Num(260, 112, "3")}
        ${e40Grp(230, 160, 560, 290, "")}
        <text x="780" y="178" text-anchor="end" fill="#8aa0bf" font-size="11" font-weight="700">ACTIVE</text>
        ${e40Box(280, 190, 130, 40, "SELECTED")}
        ${e40Path("M280 200 H160 V140")}${e40Num(214, 196, "4")}
        <circle cx="345" cy="262" r="8" fill="#16243d" stroke="#fbbf24" stroke-width="1.2"/>
        <text x="345" y="266" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="700">C</text>
        ${e40Path("M345 230 V254")}
        ${e40Box(240, 300, 150, 40, "WAITING FOR START")}
        ${e40Path("M337 262 H315 V300")}${e40Num(290, 256, "6")}
        ${e40Path("M352 268 C 380 300, 405 330, 405 380")}${e40Num(388, 330, "5")}
        ${e40Path("M315 340 V400 H330")}${e40Num(322, 372, "7")}
        ${e40Box(330, 380, 150, 40, "EXECUTING")}
        ${e40Box(520, 380, 120, 40, "PAUSED")}
        ${e40Path("M480 390 H520")}${e40Num(494, 384, "8")}
        ${e40Path("M520 412 H480")}${e40Num(494, 430, "9")}
        ${e40Box(330, 470, 170, 40, "COMPLETED")}
        ${e40Path("M370 420 V470")}${e40Num(344, 448, "10")}
        ${e40Path("M420 450 V470")}${e40Num(426, 462, "11")}
        ${e40Path("M470 450 V470")}${e40Num(476, 462, "12")}
        ${e40Path("M500 490 H690")}${e40Num(580, 484, "13")}
        <circle cx="700" cy="490" r="9" fill="none" stroke="#e6edf7" stroke-width="1.5"/>
        <circle cx="700" cy="490" r="4" fill="#e6edf7"/>
      </svg>`;
  }

  function e941SVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 210" role="img" aria-label="E94.1 SECS-II mapping overview">${ARROW}
        ${e40Box(10, 60, 180, 80, "Host", vi ? "Supervisor (SECS-II)" : "Supervisor (SECS-II)")}
        ${e40Box(610, 60, 180, 80, vi ? "Thiết bị" : "Equipment", "ControlJob")}
        ${e40Path("M192 100 H608")}
        <text x="400" y="92" text-anchor="middle" fill="#e6edf7" font-size="12">Stream 16 · SECS-II</text>
        <text x="400" y="164" text-anchor="middle" fill="#8aa0bf" font-size="12">S16F27/F28 ${vi ? "lệnh control job (8 lệnh, trường CTLJOBCMD)" : "control job command (8 commands, CTLJOBCMD)"}</text>
        <text x="400" y="184" text-anchor="middle" fill="#8aa0bf" font-size="12">S14F9/F10 ${vi ? "tạo đối tượng (E39.1)" : "create object (E39.1)"} · S6F11/F12 ${vi ? "sự kiện chuyển trạng thái (E30)" : "state transition events (E30)"}</text>
        <text x="400" y="204" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "Một message cho cả tám lệnh: tên lệnh nằm trong CTLJOBCMD" : "One message for all eight commands: the name sits in CTLJOBCMD"}</text>
      </svg>`;
  }

  // ---------- E116: EPT state model (Figure 1), overviews ----------
  // Figure 1: module-level EPT state model (IDLE, BUSY, BLOCKED) with transitions 1 to 9.
  function e116DiagSVG() {
    return `
      <svg viewBox="0 0 820 440" role="img" aria-label="E116 EPT state model">${ARROW}
        <rect x="10" y="10" width="800" height="420" rx="14" fill="none" stroke="#8aa0bf" stroke-width="1.2"/>
        <rect x="590" y="18" width="200" height="26" rx="4" fill="#16243d" stroke="#8aa0bf"/>
        <text x="690" y="36" text-anchor="middle" fill="#e6edf7" font-size="12" font-weight="700">EPT State Model</text>
        <circle cx="70" cy="62" r="5" fill="#e6edf7"/>
        <circle cx="120" cy="110" r="16" fill="#16243d" stroke="#fbbf24" stroke-width="1.2"/>
        <text x="120" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="700">C</text>
        ${e40Path("M76 68 L108 98")}${e40Num(86, 84, "1")}
        ${e40Box(300, 60, 150, 44, "IDLE")}
        ${e40Box(120, 300, 160, 44, "BLOCKED")}
        ${e40Box(520, 300, 160, 44, "BUSY")}
        ${e40Path("M450 84 C 600 80, 640 200, 612 298")}${e40Num(620, 200, "2")}
        ${e40Path("M590 298 C 560 210, 520 130, 452 98")}${e40Num(552, 186, "3")}
        ${e40Path("M680 318 C 730 290, 740 350, 680 332")}${e40Num(718, 320, "4")}
        ${e40Path("M560 344 C 480 420, 320 420, 240 344")}${e40Num(400, 404, "5")}
        ${e40Path("M280 326 C 340 362, 460 362, 520 326")}${e40Num(400, 366, "6")}
        ${e40Path("M170 300 C 90 200, 150 110, 298 86")}${e40Num(118, 200, "7")}
        ${e40Path("M322 104 C 230 140, 190 220, 200 300")}${e40Num(228, 196, "8")}
        ${e40Path("M120 318 C 70 290, 70 352, 120 332")}${e40Num(76, 334, "9")}
      </svg>`;
  }

  function e116OverviewSVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 160" role="img" aria-label="E116 overview">${ARROW}
        ${e40Box(10, 40, 200, 80, vi ? "EPT module" : "EPT module", vi ? "IDLE · BUSY · BLOCKED" : "IDLE · BUSY · BLOCKED")}
        ${e40Box(300, 40, 200, 80, vi ? "Thiết bị" : "Equipment", vi ? "Trạng thái tổng hợp" : "Composed state", true)}
        ${e40Box(590, 40, 200, 80, "Host", vi ? "Đọc · tắt sự kiện" : "Reads · disables events")}
        ${e40Path("M212 80 H298")}${e40Path("M502 70 H588")}
        <text x="255" y="72" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "trạng thái" : "state"}</text>
        <text x="545" y="62" text-anchor="middle" fill="#8aa0bf" font-size="11">${vi ? "sự kiện S6F11/F12" : "events S6F11/F12"}</text>
        <text x="545" y="108" text-anchor="middle" fill="#8aa0bf" font-size="11">GetAttr / SetAttr</text>
        <text x="400" y="150" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "Mỗi module chạy một task mỗi lúc; thiết bị suy ra trạng thái từ các module" : "Each module runs one task at a time; the equipment state comes from its modules"}</text>
      </svg>`;
  }

  function e1161SVG() {
    const vi = lang() === "vi";
    return `
      <svg viewBox="0 0 800 200" role="img" aria-label="E116.1 SECS-II mapping overview">${ARROW}
        ${e40Box(10, 60, 180, 80, "Host", vi ? "Hệ thống nhà máy" : "Factory system")}
        ${e40Box(610, 60, 180, 80, vi ? "Thiết bị" : "Equipment", "EPTTracker")}
        ${e40Path("M608 100 H192")}
        <text x="400" y="92" text-anchor="middle" fill="#e6edf7" font-size="12">${vi ? "Sự kiện thiết bị → host" : "Equipment → host event"}</text>
        <text x="400" y="164" text-anchor="middle" fill="#8aa0bf" font-size="12">S6F11/F12 ${vi ? "báo cáo sự kiện EPT (chuyển 1–9)" : "EPT event report (transitions 1–9)"}</text>
        <text x="400" y="184" text-anchor="middle" fill="#8aa0bf" font-size="12">${vi ? "GetAttr đọc, SetAttr chỉ đổi DisableEventOnTransition" : "GetAttr reads, SetAttr only changes DisableEventOnTransition"}</text>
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
    exm: () => tablesHTML("exm"),
    behav: () => figBlock(1, "Exception Reporting Message Flow", "Luồng thông điệp báo cáo ngoại lệ", e41FigSeq(E41_SEQ_REPORT),
      lang() === "vi" ? "EX POST báo cáo khi bất thường được phát hiện và được gửi lại khi thông tin thay đổi; EX CLEARED báo khi bất thường không còn. Hai thông điệp này không cần trả lời." : "EX POST reports when an abnormal situation is detected and is re-sent when its information changes; EX CLEARED reports when it is gone. Neither needs an answer.") +
      figBlock(2, "Recovery Action Message Flow", "Luồng thông điệp hành động khôi phục", e41FigSeq(E41_SEQ_RECOVERY),
      lang() === "vi" ? "Decision authority chọn một hành động trong danh sách EX POST. Agent nhận và chạy, rồi báo EX RECOVERY COMPLETE khi xong. Hoàn tất khôi phục không có nghĩa bất thường đã hết; chỉ EX CLEARED mới cho biết điều đó." : "The decision authority picks one action from the EX POST list. The agent accepts, runs it, and sends EX RECOVERY COMPLETE when done. Recovery complete does not mean the situation is resolved; only EX CLEARED says that."),
    xstate: () => figBlock(3, "Exception Condition State Model", "Mô hình trạng thái exception condition",
      smGraph(E41_STATE_LAYOUT, getModel("exstate")),
      lang() === "vi" ? "Hình tóm tắt từ Bảng 1. Các chuyển vào (1, 2, 3, 5, 10) và vòng lặp POSTED→POSTED khi danh sách khôi phục đổi (7) không vẽ mũi tên; bảng chuyển đầy đủ nằm bên dưới." : "Summary drawing of Table 1. Entry transitions (1, 2, 3, 5, 10) and the POSTED self-loop for a changed recovery list (7) are not drawn as arrows; the full table follows below.") + stateModelHTML("exstate"),
    xobj: () => tablesHTML("xobj"),
    xmsg: () => tablesHTML("xmsg"),
    xdetail: () => tablesHTML("xdetail"),
    xfund: () => tablesHTML("xfund"),
    e41msg: () => tablesHTML("e41msg"),
    e41data: () => tablesHTML("e41data"),
    e41impl: () => tablesHTML("e41impl"),
    rtypes: () => figBlock("3.1", "Recipe Types", "Các loại recipe", e42FigRecipeTypes(),
      lang() === "vi" ? "Recipe là siêu kiểu trừu tượng. Managed recipe nằm trong namespace; execution recipe nằm trong executor và không có tập dữ liệu riêng cho agent." : "The recipe supertype is abstract. Managed recipes live in a namespace; execution recipes live in the executor and have no agent-specific dataset.") + tablesHTML("rtypes"),
    identify: () => figBlock("3.4", "Recipe Classes for a Furnace", "Lớp recipe của một lò", e42FigClassTree(),
      lang() === "vi" ? "Hình minh họa cây lớp. Định danh đầy đủ đi từ lớp chính xuống lớp con rồi tới tên và phiên bản." : "Illustrative class tree. The full identifier runs from the primary class down through subclasses, then name and version.") + tablesHTML("identify"),
    advanced: () => tablesHTML("advanced"),
    rns: () => figBlock("4.1", "Recipe Namespace Model", "Mô hình recipe namespace", e42FigNamespace(),
      lang() === "vi" ? "Manager là giao diện và người ra quyết định; segment là nơi lưu trữ thực tế; recipe là đối tượng được quản lý." : "The manager is the interface and decision maker; the segment is the real storage; recipes are the managed objects.") +
      figBlock("4.3", "Namespace Provided by Supervisor", "Namespace do supervisor cung cấp", e42FigSupervisor(),
      lang() === "vi" ? "Một supervisor cấp namespace tập trung cho bốn module không có đĩa; mỗi module vẫn chạy recipe bằng executor của mình." : "One supervisor provides a centralized namespace to four diskless modules; each module still runs recipes with its own executor.") + tablesHTML("rns"),
    drns: () => figBlock("5.2", "Distributed Recipe Namespace Model", "Mô hình recipe namespace phân tán", e42FigDRNS(),
      lang() === "vi" ? "DRNS manager điều khiển nhiều segment và một recorder. Master segment giữ bản đầy đủ; dedicated segment giữ tập dữ liệu của một agent." : "The DRNS manager controls several segments and a recorder. A master segment holds a full copy; dedicated segments hold one agent's dataset.") + tablesHTML("drns"),
    exec: () => figBlock("6.3", "Object Model for Recipe Executor", "Mô hình đối tượng recipe executor", e42FigExecStorage(),
      lang() === "vi" ? "Executor có vùng kiểm tra, vùng thực thi và lưu trữ tùy chọn. Recipe được chọn đi vào vùng thực thi và được bảo vệ hoàn toàn." : "The executor has a verification area, an execution area and optional storage. A selected recipe moves into the execution area and is fully protected.") + tablesHTML("exec"),
    fsm: () => figBlock("8.7", "Recipe Available State Model", "Mô hình trạng thái recipe sẵn sàng", e42FigFSM(),
      lang() === "vi" ? "Hình tóm tắt: năm trạng thái con hoạt động đồng thời như các thành phần AND. Bảng chuyển đầy đủ (Bảng 8.1) không được chép lại." : "Summary drawing: five substates run concurrently as AND components. The full transition table (Table 8.1) is not reproduced."),
    ops: () => tablesHTML("ops"),
    nsops: () => figBlock("9.2", "Verify Scenario", "Kịch bản kiểm tra recipe", seqSVG(E42_VERIFY_SEQ),
      lang() === "vi" ? "Manager nhận RMNAction, báo đã nhận lệnh, nhờ executor kiểm tra, rồi gửi RMNComplete với kết quả." : "The manager receives RMNAction, signals intent, asks an executor to verify, then sends RMNComplete with the result.") + tablesHTML("nsops"),
    exops: () => figBlock("11.2", "RMESelect with RMEComplete Notification", "RMESelect với thông báo RMEComplete", seqSVG(E42_SELECT_SEQ),
      lang() === "vi" ? "Executor báo đã nhận yêu cầu chọn, xác nhận cả tập recipe rồi gửi đúng một thông báo RMEComplete khi xong." : "The executor signals intent, validates the recipe set, and sends exactly one RMEComplete when selection finishes.") + tablesHTML("exops"),
    rmsvc: () => tablesHTML("rmsvc"),
    rmcomp: () => tablesHTML("rmcomp"),
    e42map: () => tablesHTML("e42map"),
    e42data: () => tablesHTML("e42data"),
    e42rules: () => tablesHTML("e42rules"),
    connection: () => stateModelHTML("connection"),
    procedures: capabilitiesHTML,
    oss: capabilitiesHTML,
    mapping: () => tablesHTML("mapping"),
    dictionary: () => tablesHTML("dictionary"),
    svctables: () => tablesHTML("svctables"),
    scenarios: () => tablesHTML("scenarios"),
    compliance: () => tablesHTML("compliance"),
    dataitems: () => tablesHTML("dataitems"),
    transport: () => tablesHTML("transport"),
    items: () => tablesHTML("items"),
    streams: () => tablesHTML("streams"),
    msgdetail: () => tablesHTML("msgdetail"),
    conversations: () => tablesHTML("conversations"),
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
    communications: () => figBlock(4, "Communications State Model", "Mô hình trạng thái liên lạc",
      smGraph(COMM_LAYOUT, getModel("communications")),
      lang() === "vi" ? "Hình tóm tắt. Các trạng thái vào (chấm đen trong tiêu chuẩn) không vẽ mũi tên; bảng chuyển đầy đủ nằm bên dưới." : "Summary drawing. The entry dots of the standard are not drawn as arrows; the full transition table follows below.") + stateModelHTML("communications"),
    control: () => figBlock(5, "CONTROL State Model", "Mô hình trạng thái điều khiển",
      smGraph(CONTROL_LAYOUT, getModel("control")),
      lang() === "vi" ? "Hình tóm tắt. Các chuyển vào (1, 2, 7) không vẽ mũi tên; bảng chuyển đầy đủ nằm bên dưới." : "Summary drawing. Entry transitions (1, 2, 7) are not drawn as arrows; the full transition table follows below.") + stateModelHTML("control"),
    processing: () => {
      if (data.id === "e30-1") return figBlock(1, "Generic ISEM Processing State Model", "Mô hình trạng thái xử lý ISEM chung",
        smGraph(ISEM_MSEM_LAYOUT, getModel("processing")),
        lang() === "vi" ? "Hình tóm tắt cho ISEM. Các trạng thái kiểm tra và review (ALIGN, INSPECT, REVIEW) nằm ở Hình 2–4 của tiêu chuẩn, không vẽ ở đây; bảng chuyển 1–43 đầy đủ bên dưới." : "Summary drawing for ISEM. ALIGN, INSPECT and REVIEW substates appear in Figures 2–4 of the standard and are not drawn here; the full 1–43 table follows below.") + stateModelHTML("processing");
      if (data.id === "e30-5") return figBlock(1, "Generic MSEM Processing State Model", "Mô hình trạng thái xử lý MSEM chung",
        smGraph(ISEM_MSEM_LAYOUT, getModel("processing")),
        lang() === "vi" ? "Hình tóm tắt cho MSEM. Các trạng thái đo (ALIGN, MEASURING, TAKE SAMPLE…) nằm ở Hình 2–3 của tiêu chuẩn, không vẽ ở đây; bảng chuyển 1–38 đầy đủ bên dưới." : "Summary drawing for MSEM. ALIGN, MEASURING and TAKE SAMPLE substates appear in Figures 2–3 of the standard and are not drawn here; the full 1–38 table follows below.") + stateModelHTML("processing");
      return figBlock(6, "Processing State Model", "Mô hình trạng thái xử lý",
        smGraph(PROCESS_LAYOUT, getModel("processing")),
        lang() === "vi" ? "Hình tóm tắt theo Hình 6 của tiêu chuẩn. Bảng chuyển 1–10 đầy đủ bên dưới." : "Summary drawing of Figure 6 of the standard. The full 1–10 table follows below.") + stateModelHTML("processing");
    },
    capabilities: capabilitiesHTML,
    messages: messagesHTML,
    hier: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 1 · Phân cấp công thức" : "Figure 1 · Recipe hierarchy"}</h2><div class="card lab-card">${e40HierSVG()}</div>`,
    flow: e40FlowSVG,
    pjstates: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 4 · Mô hình trạng thái Process Job" : "Figure 4 · Process Job State Model"}</h2><div class="card lab-card">${e40StateSVG()}</div>`,
    transitions: () => tablesHTML("transitions"),
    attributes: () => tablesHTML("attributes"),
    subdiag: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 3 · Mô hình trạng thái substrate" : "Figure 3 · Substrate Object State Model"}</h2><div class="card lab-card">${e90SubSVG()}</div>`,
    objstates: () => stateModelHTML("substrate"),
    locations: () => stateModelHTML("substloc") + stateModelHTML("batchloc"),
    locattrs: () => tablesHTML("locattrs"),
    svcs: () => tablesHTML("svcs"),
    svcparams: () => tablesHTML("svcparams"),
    variables: () => tablesHTML("variables"),
    varmap: () => tablesHTML("varmap"),
    objmodel: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 1 · Mô hình đối tượng ControlJob" : "Figure 1 · ControlJob Object Model"}</h2><div class="card lab-card">${e94ObjSVG()}</div>`,
    statediag: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 2 · Mô hình trạng thái Control Job" : "Figure 2 · Control Job State Model"}</h2><div class="card lab-card">${e94StateSVG()}</div>`,
    ctrlstates: () => stateModelHTML("ctrljob"),
    queue: () => tablesHTML("queue"),
    wellknown: () => tablesHTML("wellknown"),
    eptdiag: () => `<h2 class="section-title">${lang() === "vi" ? "Hình 1 · Mô hình trạng thái EPT" : "Figure 1 · Equipment Performance Tracking State Model"}</h2><div class="card lab-card">${e116DiagSVG()}</div>`,
    eptmod: () => stateModelHTML("module"),
    eptequip: () => stateModelHTML("equip"),
    tracker: () => tablesHTML("tracker"),
    tasktypes: () => tablesHTML("tasktypes"),
    events: () => tablesHTML("events"),
    status: () => tablesHTML("status"),
    macro: () => figBlock(4, "Macro Level Message Flow", "Luồng thông điệp mức macro",
      seqSVG(MACRO_SEQ),
      e32t("Simple two-party case. The host sends the job, the equipment acknowledges, starts, performs the job and reports completion.", "Trường hợp hai bên đơn giản. Host gửi job, thiết bị xác nhận, bắt đầu, thực hiện và báo hoàn tất.")) + tablesHTML("macro"),
    jobstate: () => figBlock(6, "Transfer Job State Diagram for a Single Port", "Sơ đồ trạng thái transfer job cho một cổng",
      smGraph(JOB_LAYOUT, getModel("job")),
      e32t("Summary drawing of Figure 6. The port loop repeats select → active while transfers remain.", "Hình tóm tắt của Hình 6. Vòng cổng lặp chọn → active khi còn việc chuyển.")) + stateModelHTML("job"),
    atomic: () => figBlock(8, "Atomic Transfer State Diagram", "Sơ đồ trạng thái atomic transfer",
      smGraph(ATOMIC_LAYOUT, getModel("atomic")),
      e32t("Summary drawing of Figure 8. HANDOFF groups the awaiting and transferring substates.", "Hình tóm tắt của Hình 8. HANDOFF gom các trạng thái con chờ và đang chuyển.")) + stateModelHTML("atomic"),
    extended: () => figBlock(9, "Extended Transfer Job State Model", "Mô hình trạng thái transfer job mở rộng",
      smGraph(EXTJOB_LAYOUT, getModel("extjob")),
      e32t("Summary drawing of Figure 9. PORT B is drawn as PORT A; its transitions are the same.", "Hình tóm tắt của Hình 9. PORT B vẽ giống PORT A; các chuyển trạng thái giống nhau.")) + stateModelHTML("extjob")
      + figBlock(10, "Extended Atomic Transfer State Diagram", "Sơ đồ trạng thái atomic transfer mở rộng",
      smGraph(EXTATOMIC_LAYOUT, getModel("extatomic")),
      e32t("Summary drawing of Figure 10. WAIT appears only when AutoStart is FALSE.", "Hình tóm tắt của Hình 10. WAIT chỉ xuất hiện khi AutoStart = FALSE.")) + stateModelHTML("extatomic"),
    micro: () => figBlock(11, "Micro Level Message Flow", "Luồng thông điệp mức micro",
      seqSVG(MICRO_SEQ),
      e32t("Blue bold labels are micro (HO) messages; the loop of HOCommand repeats as needed, and the atomic-transfer sequence repeats for each transfer.", "Nhãn xanh đậm là message micro (HO); vòng HOCommand lặp lại khi cần, và chuỗi atomic transfer lặp lại cho từng lần chuyển.")) + tablesHTML("micro"),
    svcmap: () => tablesHTML("svcmap"),
    paramsmap: () => tablesHTML("paramsmap"),
    cevents: () => tablesHTML("cevents"),
    scope: () => tablesHTML("scope"),
    design: () => tablesHTML("design"),
    conformance: () => tablesHTML("conformance"),
    tags: () => tablesHTML("tags"),
    example: () => figBlock(2, "Identity and Metadata Example Graph", "Đồ thị ví dụ nhận dạng và metadata",
      e36ExampleSVG(),
      e32t("Summary of Figure R1-1. Each subject is a record; each box is a literal value. Arrows show which predicate and value belong to each record.", "Tóm tắt Figure R1-1. Mỗi chủ thể là một bản ghi; mỗi hộp là giá trị chữ. Mũi tên cho biết vị từ và giá trị nào thuộc bản ghi nào.")),
    concepts: () => figBlock(3, "Cluster Tool Module Illustration", "Minh họa module của cluster tool",
      e38FigureSVG(),
      e32t("Figure 3 of the standard: material, movement, processing and the module resources that carry them out, plus the support domains.", "Hình 3 của tiêu chuẩn: vật liệu, chuyển động, xử lý và các module resource thực hiện, cùng các miền hỗ trợ.")) +
      figBlock(5, "Cluster Tool Module Information Model", "Mô hình thông tin module cluster tool",
      e38ModuleSVG(),
      e32t("Each cluster tool has at least one process module, transport module and cassette module. Modules contain module resources, which contain material locations.", "Mỗi cluster tool có ít nhất một process module, transport module và cassette module. Module chứa module resource, và module resource chứa material location.")) + tablesHTML("concepts"),
    material: () => figBlock(19, "Cluster Material State Model", "Mô hình trạng thái vật liệu trong cluster",
      smGraph(E38_MAT_LAYOUT, getModel("material")),
      e32t("Summary drawing of Figure 19. Numbers are the transitions in Table 1. Figure 19 also shows a PARTIAL outcome that Table 1 does not define.", "Hình tóm tắt của Hình 19. Số là các chuyển trạng thái trong Bảng 1. Hình 19 cũng có kết quả PARTIAL mà Bảng 1 không định nghĩa.")) + stateModelHTML("material"),
    svcgroups: () => tablesHTML("svcgroups"),
    handoff: () => tablesHTML("handoff"),
    support: () => tablesHTML("support"),
    gem: () => tablesHTML("gem"),
    sessions: () => figBlock(1, "Required HSMS Sessions", "Các session HSMS bắt buộc",
      e38SessionSVG(),
      e32t("Each arrow is one required session. The client connects in Active mode; the server waits in Passive mode.", "Mỗi mũi tên là một session bắt buộc. Client kết nối ở chế độ Active; server chờ ở chế độ Passive.")) + tablesHTML("sessions"),
    cfg: () => tablesHTML("cfg"),
    exvals: () => tablesHTML("exvals"),
    schema: () => figBlock(1, "E36Item Class Hierarchy", "Cây lớp E36Item",
      e36SchemaSVG(),
      e32t("Each tag class is a subclass of E36Item. The class decides which metadata properties the tag may carry.", "Mỗi lớp thẻ là lớp con của E36Item. Lớp quyết định những thuộc tính metadata nào thẻ được mang.")),
    quiz: quizHTML
  };
})();
