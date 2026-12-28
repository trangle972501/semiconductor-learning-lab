/* ==========================================================
   Semiconductor Learning Lab — content (EN / VI)
   All user-facing text lives here. Each string is {en, vi}.
   ========================================================== */

const UI = {
  brand:   { en: "Semiconductor Learning Lab", vi: "Phòng Lab Học Bán Dẫn" },
  footer:  { en: "Self-paced learning · static site, no build step", vi: "Học tự định hướng · trang tĩnh, không cần build" },
  readMark:{ en: "Mark as read", vi: "Đánh dấu đã đọc" },
  readDone:{ en: "✓ Read", vi: "✓ Đã đọc" },
  progress:{ en: "Learning progress", vi: "Tiến độ học" },
  lessons: { en: "Lessons read", vi: "Bài đã đọc" },
  quizBest:{ en: "Best quiz score", vi: "Điểm quiz cao nhất" },
  cards:   { en: "Flashcards seen", vi: "Flashcard đã xem" },
  path:    { en: "Learning path", vi: "Lộ trình học" },
  heroTag: { en: "Engineering dashboard · Semiconductor equipment", vi: "Bảng điều khiển kỹ thuật · Thiết bị bán dẫn" },
  heroTitle:{ en: "Learn how chips are made — from silicon to the tool.", vi: "Học cách chế tạo chip — từ silicon đến thiết bị." },
  heroText: { en: "Fundamentals, wafer handling equipment, SEMI standards and interactive labs: wafer maps, a process simulator, quizzes and flashcards.",
              vi:  "Kiến thức nền tảng, thiết bị xử lý wafer, tiêu chuẩn SEMI và phòng lab tương tác: sơ đồ wafer, mô phỏng quy trình, quiz và flashcard." },
  start:   { en: "Start learning", vi: "Bắt đầu học" },
  openLab: { en: "Open interactive lab", vi: "Mở phòng lab tương tác" },
  tabWafer:{ en: "Wafer map", vi: "Sơ đồ wafer" },
  tabEquip:{ en: "Equipment map", vi: "Sơ đồ thiết bị" },
  tabProc: { en: "Process simulator", vi: "Mô phỏng quy trình" },
  tabQuiz: { en: "Quiz", vi: "Quiz" },
  tabCards:{ en: "Flashcards", vi: "Flashcard" },
  clickHint:{ en: "Click or hover a part to see its explanation.", vi: "Nhấn hoặc đưa chuột vào một bộ phận để xem giải thích." },
  prev:    { en: "← Previous", vi: "← Trước" },
  next:    { en: "Next →", vi: "Tiếp →" },
  reset:   { en: "Reset", vi: "Đặt lại" },
  check:   { en: "Check answer", vi: "Kiểm tra" },
  quizDone:{ en: "Quiz finished", vi: "Hoàn thành quiz" },
  retry:   { en: "Try again", vi: "Làm lại" },
  correct: { en: "Correct!", vi: "Chính xác!" },
  wrong:   { en: "Not quite.", vi: "Chưa đúng." },
  flipHint:{ en: "Click the card to flip it.", vi: "Nhấn vào thẻ để lật." },
  cardOf:  { en: "Card", vi: "Thẻ" },
  step:    { en: "Step", vi: "Bước" },
  notFound:{ en: "Page not found.", vi: "Không tìm thấy trang." },
  stepOf:  { en: "of", vi: "trên" },
  score:   { en: "Score", vi: "Điểm" },
  learnMore:{ en: "Open", vi: "Mở" }
};

const SECTIONS = [
  { id: "home",          icon: "🏠", title: { en: "Home", vi: "Trang chủ" } },
  { id: "fundamentals",  icon: "🔬", title: { en: "Fundamentals", vi: "Cơ bản bán dẫn" } },
  { id: "equipment",     icon: "🏭", title: { en: "Equipment", vi: "Thiết bị" } },
  { id: "standards",     icon: "📘", title: { en: "SEMI Standards", vi: "Tiêu chuẩn SEMI" } },
  { id: "interactive",   icon: "🧪", title: { en: "Interactive Learning", vi: "Học tương tác" } }
];

/* ---------------- Lessons (fundamentals, equipment) ----------------
   SEMI standards content lives in content/standards/*.json */
/* ---------------- Lessons & component info ----------------
   Loaded from content/fundamentals.json and content/equipment.json
   at startup (see loadContent() in js/app.js). Filled in below. */
const LESSONS = { fundamentals: [], equipment: [] };

/* ---------------- Interactive: component info ---------------- */
const EQUIP_INFO = {};

const WAFER_INFO = {};

/* ---------------- Interactive: process simulator ----------------
   Loaded from content/fundamentals.json (processSteps) at startup. */
const PROCESS_STEPS = [];

/* ---------------- Quiz & flashcards ----------------
   Loaded from content/fundamentals.json at startup (see loadContent() in js/app.js). */
const QUIZ = [];
const FLASHCARDS = [];
