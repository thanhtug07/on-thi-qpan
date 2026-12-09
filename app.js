(() => {
'use strict';
const DATA = window.QUIZ_DATA;
if (!DATA || !Array.isArray(DATA.courses)) return;
const RANKS = window.QPAN_RANKS || { RANK_TIERS: [], getRankSvg: () => '', getRankForScore: () => ({ tier: { id: 'iron', name: 'Sắt', fg: '#475569', bg: '#e2e8f0', border: '#94a3b8', glow: 'rgba(0,0,0,0.1)', title: 'Hoàn thành', quote: '' }, index: 0, next: null }) };
const { RANK_TIERS, getRankSvg, getRankForScore } = RANKS;

const STORAGE_KEY = 'qpan_study_state_v1';
const LETTERS = ['A', 'B', 'C', 'D'];

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { activeCourse: 'hp1', courses: { hp1: { answers: {}, bookmarks: {} }, hp2: { answers: {}, bookmarks: {} } } };
}
const saved = loadSaved();
function ensureCourseStore(cid) {
  if (!saved.courses) saved.courses = {};
  if (!saved.courses[cid]) saved.courses[cid] = { answers: {}, bookmarks: {} };
  return saved.courses[cid];
}
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) {}
}

const state = {
  courseId: saved.activeCourse === 'hp2' ? 'hp2' : 'hp1',
  mode: 'practice',
  chapter: 'all',
  practiceFilter: 'all', // 'all' | 'unanswered' | 'wrong' | 'correct' | 'retry'
  retryIds: [],
  detailOpenFor: null,
  search: '',
  shuffled: false,
  shuffledIds: null,
  reviewOnlyAnswers: false,
  examPreset: '50',
  exam: {
    active: false,
    submitted: false,
    onlyWrong: false,
    autoNext: true,
    questions: [],
    answers: {},
    bookmarks: {},
    pos: 0,
    timeLimitSec: 0,
    remainingSec: 0,
    startedAt: 0,
    elapsedSec: 0,
    timerId: null
  }
};

const $ = (id) => document.getElementById(id);
const els = {
  courseTabs: document.querySelectorAll('.course-tab'),
  countHp1: $('count-hp1'),
  countHp2: $('count-hp2'),
  openDrawerBtn: $('openDrawerBtn'),
  courseTitle: $('courseTitle'),
  modeBtns: document.querySelectorAll('.mode-btn'),
  controlBar: $('controlBar'),
  chapterSelect: $('chapterSelect'),
  searchFieldWrap: $('searchFieldWrap'),
  searchInput: $('searchInput'),
  searchClearBtn: $('searchClearBtn'),
  practiceTools: $('practiceTools'),
  shuffleBtn: $('shuffleBtn'),
  resetProgressBtn: $('resetProgressBtn'),

  practiceWorkspace: $('practiceWorkspace'),
  statBtnAll: $('statBtnAll'),
  statBtnUnanswered: $('statBtnUnanswered'),
  statBtnWrong: $('statBtnWrong'),
  statBtnCorrect: $('statBtnCorrect'),
  pStatTotal: $('pStatTotal'),
  pStatUnanswered: $('pStatUnanswered'),
  pStatWrong: $('pStatWrong'),
  pStatCorrect: $('pStatCorrect'),
  pStatAccHint: $('pStatAccHint'),
  practiceDetailPanel: $('practiceDetailPanel'),
  detailPanelTitle: $('detailPanelTitle'),
  detailPanelSub: $('detailPanelSub'),
  detailPanelBody: $('detailPanelBody'),
  clearAllWrongBtn: $('clearAllWrongBtn'),
  closeDetailBtn: $('closeDetailBtn'),
  practiceListMeta: $('practiceListMeta'),
  practiceShowAllBtn: $('practiceShowAllBtn'),
  practiceList: $('practiceList'),
  practiceEmpty: $('practiceEmpty'),
  practiceEmptyTitle: $('practiceEmptyTitle'),
  practiceEmptyDesc: $('practiceEmptyDesc'),
  clearFiltersBtn: $('clearFiltersBtn'),

  examSetupCard: $('examSetupCard'),
  presetCards: document.querySelectorAll('.preset-card'),
  presetNote50: $('presetNote50'),
  presetNote75: $('presetNote75'),
  presetNote100: $('presetNote100'),
  presetNote150: $('presetNote150'),
  presetAllNum: $('presetAllNum'),
  presetNoteAll: $('presetNoteAll'),
  examAutoNext: $('examAutoNext'),
  examTimeSelect: $('examTimeSelect'),
  startExamBtn: $('startExamBtn'),

  examBar: $('examBar'),
  examBarTitle: $('examBarTitle'),
  examAnsweredText: $('examAnsweredText'),
  examAutoNextLiveBtn: $('examAutoNextLiveBtn'),
  examTimerBadge: $('examTimerBadge'),
  examTimerText: $('examTimerText'),
  submitExamBtn: $('submitExamBtn'),
  exitExamBtn: $('exitExamBtn'),

  examResultCard: $('examResultCard'),
  rankEmblemBox: $('rankEmblemBox'),
  rankSvgWrap: $('rankSvgWrap'),
  rankTierPill: $('rankTierPill'),
  rankEvalEyebrow: $('rankEvalEyebrow'),
  rankQuote: $('rankQuote'),
  rankNextNote: $('rankNextNote'),
  rankLadder: $('rankLadder'),
  resultScore: $('resultScore'),
  resultHeadline: $('resultHeadline'),
  resultSubline: $('resultSubline'),
  resCorrectPill: $('resCorrectPill'),
  resWrongPill: $('resWrongPill'),
  resSkipPill: $('resSkipPill'),
  reviewWrongExamBtn: $('reviewWrongExamBtn'),
  retakeExamBtn: $('retakeExamBtn'),

  examWorkspace: $('examWorkspace'),
  examQuestionCard: $('examQuestionCard'),
  cardProgressFill: $('cardProgressFill'),
  qIndexBadge: $('qIndexBadge'),
  bookmarkBtn: $('bookmarkBtn'),
  qChapterLine: $('qChapterLine'),
  questionStem: $('questionStem'),
  optionsList: $('optionsList'),
  feedbackBanner: $('feedbackBanner'),
  feedbackIcon: $('feedbackIcon'),
  feedbackTitle: $('feedbackTitle'),
  feedbackDetail: $('feedbackDetail'),
  prevBtn: $('prevBtn'),
  nextBtn: $('nextBtn'),

  navigatorPanel: $('navigatorPanel'),
  navSubtitle: $('navSubtitle'),
  statFirst: $('statFirst'),
  statFirstLbl: $('statFirstLbl'),
  statSecond: $('statSecond'),
  statSecondLbl: $('statSecondLbl'),
  statThird: $('statThird'),
  statThirdLbl: $('statThirdLbl'),
  questionGrid: $('questionGrid'),
  closeDrawerBtn: $('closeDrawerBtn'),
  drawerBackdrop: $('drawerBackdrop'),

  reviewWorkspace: $('reviewWorkspace'),
  reviewMeta: $('reviewMeta'),
  reviewOnlyAnswersToggle: $('reviewOnlyAnswersToggle'),
  reviewList: $('reviewList'),

  confirmModal: $('confirmModal'),
  confirmTitle: $('confirmTitle'),
  confirmDesc: $('confirmDesc'),
  confirmCancelBtn: $('confirmCancelBtn'),
  confirmOkBtn: $('confirmOkBtn'),

  toast: $('toast'),
  scrollTopBtn: $('scrollTopBtn')
};

let toastTimer = null;
let examAutoNextTimer = null;
let confirmCallback = null;

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2200);
}

// Custom modal confirmation (100% reliable in Safari, Zalo, Messenger, Chrome, Edge)
function askConfirm(title, desc, okLabel, onConfirm) {
  els.confirmTitle.textContent = title;
  els.confirmDesc.textContent = desc;
  els.confirmOkBtn.textContent = okLabel || 'Đồng ý';
  confirmCallback = onConfirm;
  els.confirmModal.classList.remove('hidden');
}
function closeConfirm() {
  els.confirmModal.classList.add('hidden');
  confirmCallback = null;
}

function cancelExamAutoNext() {
  if (examAutoNextTimer) { clearTimeout(examAutoNextTimer); examAutoNextTimer = null; }
}
function normalizeText(str) {
  return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}
function getCourse() {
  return DATA.courses.find(c => c.id === state.courseId) || DATA.courses[0];
}
function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function formatTime(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
// Clean display label for chapter dropdown/pills (keeps original question/answer text 100% untouched)
function cleanChapterDisplay(ch, maxLen = 40) {
  if (!ch) return 'Chung';
  let s = ch
    .replace(/^bài\s+/i, 'Bài ')
    .replace(/NÔI DUNG/g, 'NỘI DUNG')
    .replace(/\s*[-–]\s*/, ': ')
    .replace(/[\.…]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > maxLen ? s.slice(0, maxLen - 1).trim() + '…' : s;
}

function populateChapters() {
  const course = getCourse();
  const counts = new Map();
  for (const q of course.questions) counts.set(q.chapter, (counts.get(q.chapter) || 0) + 1);
  els.chapterSelect.innerHTML = '';
  const optAll = document.createElement('option');
  optAll.value = 'all';
  optAll.textContent = `Tất cả (${course.questions.length} câu)`;
  els.chapterSelect.appendChild(optAll);
  for (const [ch, cnt] of counts.entries()) {
    const opt = document.createElement('option');
    opt.value = ch;
    opt.textContent = `${cleanChapterDisplay(ch, 34)} (${cnt})`;
    els.chapterSelect.appendChild(opt);
  }
  els.chapterSelect.value = state.chapter;
}

function getBaseScopeQuestions(ignoreSearch = false) {
  const course = getCourse();
  const query = ignoreSearch ? '' : normalizeText(state.search.trim());
  let list = course.questions.filter(q => {
    if (state.chapter !== 'all' && q.chapter !== state.chapter) return false;
    if (query) {
      const hay = normalizeText(`${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.chapter}`);
      if (!hay.includes(query)) return false;
    }
    return true;
  });
  if (state.shuffled && state.shuffledIds && !ignoreSearch) {
    const orderMap = new Map(state.shuffledIds.map((id, i) => [id, i]));
    list = list.slice().sort((a, b) => (orderMap.get(a.id) ?? 99999) - (orderMap.get(b.id) ?? 99999));
  }
  return list;
}

function getPracticeDisplayedQuestions() {
  const base = getBaseScopeQuestions();
  const store = ensureCourseStore(state.courseId);
  if (state.practiceFilter === 'all') return base;
  if (state.practiceFilter === 'retry') {
    const idSet = new Set(state.retryIds);
    return base.filter(q => idSet.has(q.id));
  }
  return base.filter(q => {
    const p = store.answers[q.id];
    if (state.practiceFilter === 'unanswered') return !p;
    if (state.practiceFilter === 'wrong') return Boolean(p && p !== q.answer);
    if (state.practiceFilter === 'correct') return p === q.answer;
    return true;
  });
}

function renderPracticeStats() {
  const base = getBaseScopeQuestions();
  const store = ensureCourseStore(state.courseId);
  let unanswered = 0, wrong = 0, correct = 0;
  for (const q of base) {
    const p = store.answers[q.id];
    if (!p) unanswered++;
    else if (p === q.answer) correct++;
    else wrong++;
  }
  const done = correct + wrong;
  els.pStatTotal.textContent = String(base.length);
  els.pStatUnanswered.textContent = String(unanswered);
  els.pStatWrong.textContent = String(wrong);
  els.pStatCorrect.textContent = String(correct);
  els.pStatAccHint.textContent = `${done ? Math.round((correct / done) * 100) : 0}%`;

  [els.statBtnAll, els.statBtnUnanswered, els.statBtnWrong, els.statBtnCorrect].forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === state.practiceFilter);
  });
}

function renderPracticeDetailPanel() {
  if (!state.detailOpenFor) {
    els.practiceDetailPanel.classList.add('hidden');
    return;
  }
  const base = getBaseScopeQuestions();
  const store = ensureCourseStore(state.courseId);
  els.practiceDetailPanel.classList.remove('hidden');
  els.detailPanelBody.innerHTML = '';

  if (state.detailOpenFor === 'unanswered') {
    const items = base.filter(q => !store.answers[q.id]);
    els.detailPanelTitle.textContent = `${items.length} câu chưa làm`;
    els.detailPanelSub.textContent = 'Chọn một bài để lọc nhanh danh sách bên dưới';
    els.clearAllWrongBtn.classList.add('hidden');
    if (items.length === 0) {
      els.detailPanelBody.innerHTML = '<p style="margin:4px 0;color:#047857;font-weight:700;">Bạn đã hoàn thành toàn bộ câu hỏi!</p>';
      return;
    }
    const byCh = new Map();
    for (const q of items) byCh.set(q.chapter, (byCh.get(q.chapter) || 0) + 1);
    for (const [ch, cnt] of byCh.entries()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'detail-chapter-row';
      btn.innerHTML = `<span class="detail-ch-name"></span><span class="detail-ch-badge badge-blue">${cnt} câu</span>`;
      btn.querySelector('.detail-ch-name').textContent = cleanChapterDisplay(ch, 64);
      btn.addEventListener('click', () => {
        state.chapter = ch;
        els.chapterSelect.value = ch;
        state.practiceFilter = 'unanswered';
        state.detailOpenFor = null;
        renderPractice();
        els.practiceList.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      els.detailPanelBody.appendChild(btn);
    }
  } else if (state.detailOpenFor === 'wrong') {
    const items = base.filter(q => store.answers[q.id] && store.answers[q.id] !== q.answer);
    els.detailPanelTitle.textContent = `${items.length} câu làm sai`;
    els.detailPanelSub.textContent = 'Đối chiếu đáp án và bấm Làm lại để thực hành ngay';
    els.clearAllWrongBtn.classList.toggle('hidden', items.length === 0);
    if (items.length === 0) {
      els.detailPanelBody.innerHTML = '<p style="margin:4px 0;color:#047857;font-weight:700;">Chưa có câu làm sai nào!</p>';
      return;
    }
    const frag = document.createDocumentFragment();
    items.forEach((q, idx) => {
      const picked = store.answers[q.id];
      const box = document.createElement('div');
      box.className = 'detail-wrong-item';
      const top = document.createElement('div');
      top.className = 'detail-wrong-top';
      const tag = document.createElement('span');
      tag.className = 'detail-ch-badge badge-red';
      tag.textContent = `#${idx + 1} · ${cleanChapterDisplay(q.chapter, 36)}`;
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'btn-secondary btn-sm';
      jumpBtn.textContent = 'Làm lại';
      jumpBtn.addEventListener('click', () => {
        // Fix Bug #1: keep this exact question visible in 'retry' mode and scroll right to it!
        delete store.answers[q.id];
        persist();
        state.retryIds = [q.id];
        state.practiceFilter = 'retry';
        state.detailOpenFor = null;
        renderPractice();
        const card = document.getElementById(`pcard-${q.id}`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      top.appendChild(tag);
      top.appendChild(jumpBtn);

      const qText = document.createElement('p');
      qText.className = 'detail-wrong-q';
      qText.textContent = q.question;

      const ansBox = document.createElement('div');
      ansBox.className = 'detail-wrong-ans';
      const pLine = document.createElement('span');
      pLine.className = 'ans-picked';
      pLine.textContent = `✕ Bạn chọn ${picked}: ${q.options[picked]}`;
      const tLine = document.createElement('span');
      tLine.className = 'ans-true';
      tLine.textContent = `✓ Đáp án đúng ${q.answer}: ${q.options[q.answer]}`;
      ansBox.appendChild(pLine);
      ansBox.appendChild(tLine);

      box.appendChild(top);
      box.appendChild(qText);
      box.appendChild(ansBox);
      frag.appendChild(box);
    });
    els.detailPanelBody.appendChild(frag);
  }
}

function buildPracticeCard(q, displayNum) {
  const store = ensureCourseStore(state.courseId);
  const picked = store.answers[q.id];
  const isGraded = Boolean(picked);

  const card = document.createElement('article');
  card.className = 'p-card' + (isGraded ? (picked === q.answer ? ' p-card-correct' : ' p-card-wrong') : '');
  card.id = `pcard-${q.id}`;

  const head = document.createElement('div');
  head.className = 'p-card-head';
  const numSpan = document.createElement('span');
  numSpan.className = 'p-num';
  numSpan.textContent = `Câu ${displayNum}`;
  const chSpan = document.createElement('span');
  chSpan.className = 'p-chapter-pill';
  chSpan.textContent = cleanChapterDisplay(q.chapter, 42);
  head.appendChild(numSpan);
  head.appendChild(chSpan);

  const stem = document.createElement('p');
  stem.className = 'p-stem';
  stem.textContent = q.question;

  const optsWrap = document.createElement('div');
  optsWrap.className = 'p-opts';

  for (const letter of LETTERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';

    const lBadge = document.createElement('span');
    lBadge.className = 'option-letter';
    lBadge.textContent = letter;
    const tSpan = document.createElement('span');
    tSpan.className = 'option-text';
    tSpan.textContent = q.options[letter];
    const stIcon = document.createElement('span');
    stIcon.className = 'option-status';

    if (isGraded) {
      btn.disabled = true;
      if (letter === q.answer) { btn.classList.add('is-correct'); stIcon.textContent = '✓'; }
      else if (picked === letter) { btn.classList.add('is-wrong'); stIcon.textContent = '✕'; }
      else btn.classList.add('is-dimmed');
    }

    btn.appendChild(lBadge);
    btn.appendChild(tSpan);
    btn.appendChild(stIcon);

    btn.addEventListener('click', () => {
      if (store.answers[q.id]) return;
      store.answers[q.id] = letter;
      persist();
      card.replaceWith(buildPracticeCard(q, displayNum));
      renderPracticeStats();
      if (state.detailOpenFor) renderPracticeDetailPanel();
    });
    optsWrap.appendChild(btn);
  }

  card.appendChild(head);
  card.appendChild(stem);
  card.appendChild(optsWrap);

  if (isGraded) {
    const foot = document.createElement('div');
    foot.className = 'p-foot ' + (picked === q.answer ? 'fb-correct' : 'fb-wrong');
    const msg = document.createElement('span');
    msg.textContent = picked === q.answer ? `✓ Chính xác! Đáp án ${q.answer}.` : `✕ Chưa đúng. Đáp án đúng là ${q.answer}.`;
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn-retry-inline';
    retryBtn.textContent = 'Chọn lại';
    retryBtn.addEventListener('click', () => {
      delete store.answers[q.id];
      persist();
      card.replaceWith(buildPracticeCard(q, displayNum));
      renderPracticeStats();
      if (state.detailOpenFor) renderPracticeDetailPanel();
    });
    foot.appendChild(msg);
    foot.appendChild(retryBtn);
    card.appendChild(foot);
  }
  return card;
}

function renderPractice() {
  renderPracticeStats();
  renderPracticeDetailPanel();
  const list = getPracticeDisplayedQuestions();
  els.practiceListMeta.textContent = state.practiceFilter === 'retry'
    ? `Đang làm lại ${list.length} câu sai`
    : `Hiển thị ${list.length} câu hỏi`;
  els.practiceShowAllBtn.classList.toggle('hidden', state.practiceFilter === 'all' && !state.search);

  if (list.length === 0) {
    els.practiceList.innerHTML = '';
    els.practiceEmpty.classList.remove('hidden');
    els.practiceEmptyTitle.textContent = state.practiceFilter === 'wrong'
      ? 'Không có câu làm sai nào'
      : state.practiceFilter === 'unanswered' ? 'Đã hoàn thành tất cả câu hỏi' : 'Không tìm thấy câu hỏi phù hợp';
    els.practiceEmptyDesc.textContent = 'Bạn có thể đổi bài học hoặc xem lại toàn bộ danh sách.';
    return;
  }
  els.practiceEmpty.classList.add('hidden');
  const frag = document.createDocumentFragment();
  list.forEach((q, idx) => frag.appendChild(buildPracticeCard(q, idx + 1)));
  els.practiceList.innerHTML = '';
  els.practiceList.appendChild(frag);
}

// =========================================================================
// EXAM MODE (Always shuffles questions & A/B/C/D options by default)
// =========================================================================

function renderExamSetup() {
  const poolCount = getBaseScopeQuestions(true).length;
  const note = (n, label) => poolCount < n ? `Tối đa ${poolCount} câu` : label;
  els.presetNote50.textContent = note(50, 'Đề nhanh');
  els.presetNote75.textContent = note(75, 'Đề vừa');
  els.presetNote100.textContent = note(100, 'Đề chuẩn');
  els.presetNote150.textContent = note(150, 'Đề nâng cao');
  els.presetAllNum.textContent = String(poolCount);
  els.presetNoteAll.textContent = state.chapter === 'all' ? 'Toàn bộ học phần' : cleanChapterDisplay(state.chapter, 26);
  els.presetCards.forEach(c => c.classList.toggle('active', c.dataset.count === state.examPreset));
}

function stopExamTimer() {
  cancelExamAutoNext();
  if (state.exam.timerId) { clearInterval(state.exam.timerId); state.exam.timerId = null; }
}

function syncAutoNextLiveBtn() {
  els.examAutoNextLiveBtn.classList.toggle('active', Boolean(state.exam.autoNext));
  els.examAutoNextLiveBtn.textContent = state.exam.autoNext ? 'Tự chuyển: Bật' : 'Tự chuyển: Tắt';
  els.examAutoNextLiveBtn.classList.toggle('hidden', Boolean(state.exam.submitted));
}

function shuffleQuestionOptions(q) {
  if (q.missingOptionNote) return { ...q, options: { ...q.options } };
  const posRef = /cả\s*[a-d]\s*(?:và|,)\s*[a-d]|đáp án trên|phương án trên|cả\s*(?:hai|2|3|ba)\s*(?:ý|đáp án|phương án)/i;
  if (LETTERS.some(k => posRef.test(q.options[k]))) return { ...q, options: { ...q.options } };
  const mixed = shuffleArray(LETTERS.map(k => ({ origLetter: k, text: q.options[k] })));
  const newOptions = {};
  let newAnswer = q.answer;
  LETTERS.forEach((nl, i) => {
    newOptions[nl] = mixed[i].text;
    if (mixed[i].origLetter === q.answer) newAnswer = nl;
  });
  return { ...q, options: newOptions, answer: newAnswer };
}

function startExam() {
  const pool = getBaseScopeQuestions(true);
  if (pool.length === 0) { showToast('Không có câu hỏi nào trong bài đang chọn!'); return; }

  let count = pool.length;
  if (state.examPreset !== 'all') {
    const n = parseInt(state.examPreset, 10);
    if (n > 0) count = Math.min(n, pool.length);
  }

  const doAutoNext = els.examAutoNext.checked;
  const minutes = parseInt(els.examTimeSelect.value, 10) || 0;
  stopExamTimer();

  const examQuestions = shuffleArray(pool).slice(0, count).map(shuffleQuestionOptions);

  state.exam = {
    active: true,
    submitted: false,
    onlyWrong: false,
    autoNext: doAutoNext,
    questions: examQuestions,
    answers: {},
    bookmarks: {},
    pos: 0,
    timeLimitSec: minutes * 60,
    remainingSec: minutes * 60,
    startedAt: Date.now(),
    elapsedSec: 0,
    timerId: null
  };

  if (minutes > 0) {
    state.exam.timerId = setInterval(() => {
      state.exam.remainingSec--;
      updateExamBar();
      if (state.exam.remainingSec <= 0) finalizeExamSubmission(true);
    }, 1000);
  }

  els.submitExamBtn.classList.remove('hidden');
  els.reviewWrongExamBtn.textContent = 'Xem câu sai';
  updateExamBar();
  renderAll();
  window.scrollTo({ top: 0 });
}

function updateExamBar() {
  if (!state.exam.active) return;
  const total = state.exam.questions.length;
  const answered = Object.keys(state.exam.answers).length;
  els.examBarTitle.textContent = state.exam.submitted ? `Kết quả · ${total} câu` : `Thi thử · ${total} câu`;
  els.examAnsweredText.textContent = `${answered} / ${total}`;

  // Hide countdown timer after submission so it doesn't conflict with elapsed time
  if (state.exam.timeLimitSec > 0 && !state.exam.submitted) {
    els.examTimerBadge.classList.remove('hidden');
    els.examTimerText.textContent = formatTime(state.exam.remainingSec);
    els.examTimerBadge.classList.toggle('timer-warn', state.exam.remainingSec <= 180);
  } else {
    els.examTimerBadge.classList.add('hidden');
  }
}

function finalizeExamSubmission(autoByTimeout = false) {
  if (!state.exam.active || state.exam.submitted) return;
  stopExamTimer();
  const total = state.exam.questions.length;
  state.exam.submitted = true;
  state.exam.elapsedSec = Math.max(1, Math.round((Date.now() - state.exam.startedAt) / 1000));

  let correct = 0, wrong = 0, skipped = 0;
  for (const q of state.exam.questions) {
    const p = state.exam.answers[q.id];
    if (!p) skipped++;
    else if (p === q.answer) correct++;
    else wrong++;
  }

  const scoreNum = (correct / total) * 10;
  const scoreStr = scoreNum.toFixed(2).replace(/\.00$/, '');
  const pct = Math.round((correct / total) * 100);
  const { tier, index: rankIdx, next: nextTier } = getRankForScore(scoreNum);

  els.rankEmblemBox.style.setProperty('--rank-border', tier.border);
  els.rankEmblemBox.style.setProperty('--rank-glow', tier.glow);
  els.rankSvgWrap.innerHTML = getRankSvg(tier.id);
  els.rankTierPill.textContent = tier.name;
  els.rankTierPill.style.background = tier.bg;
  els.rankTierPill.style.color = tier.fg;

  els.resultScore.textContent = scoreStr;
  els.rankEvalEyebrow.textContent = autoByTimeout ? 'Hết giờ · Tự động nộp bài' : 'Xếp hạng trình độ';
  els.resultHeadline.textContent = tier.title;
  els.rankQuote.textContent = tier.quote;
  els.resultSubline.textContent = `Đúng ${correct}/${total} câu (${pct}%) · Thời gian ${formatTime(state.exam.elapsedSec)}`;
  els.resCorrectPill.textContent = `Đúng: ${correct}`;
  els.resWrongPill.textContent = `Sai: ${wrong}`;
  els.resSkipPill.textContent = `Bỏ trống: ${skipped}`;

  if (nextTier) {
    const needPts = Math.max(0.01, nextTier.min - scoreNum).toFixed(2).replace(/\.00$/, '');
    els.rankNextNote.textContent = `Cần thêm ${needPts} điểm để lên bậc ${nextTier.name} (${nextTier.min.toFixed(1)} điểm).`;
  } else {
    els.rankNextNote.textContent = 'Bạn đã đạt bậc xếp hạng cao nhất!';
  }

  els.rankLadder.innerHTML = '';
  RANK_TIERS.forEach((t, idx) => {
    const step = document.createElement('div');
    step.className = 'ladder-step';
    if (idx < rankIdx) step.classList.add('is-passed');
    if (idx === rankIdx) {
      step.classList.add('is-current');
      step.style.setProperty('--step-color', t.border);
      step.style.setProperty('--step-bg', t.id === 'challenger' ? '#fef9c3' : t.bg);
    }
    step.innerHTML = `<div class="ladder-icon">${getRankSvg(t.id)}</div><span class="ladder-name">${t.name}</span><span class="ladder-range">${t.range}</span>`;
    els.rankLadder.appendChild(step);
  });

  els.submitExamBtn.classList.add('hidden');
  els.reviewWrongExamBtn.classList.toggle('hidden', wrong + skipped === 0);
  updateExamBar();
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function requestSubmitExam() {
  if (!state.exam.active || state.exam.submitted) return;
  const total = state.exam.questions.length;
  const answered = Object.keys(state.exam.answers).length;
  if (answered < total) {
    askConfirm(
      'Nộp bài thi?',
      `Bạn đã trả lời ${answered}/${total} câu (còn ${total - answered} câu chưa chọn). Bạn có chắc chắn muốn nộp bài ngay không?`,
      'Nộp bài',
      () => finalizeExamSubmission(false)
    );
  } else {
    finalizeExamSubmission(false);
  }
}

function getExamQuestionsView() {
  if (state.exam.submitted && state.exam.onlyWrong) {
    return state.exam.questions.filter(q => state.exam.answers[q.id] !== q.answer);
  }
  return state.exam.questions;
}

function scrollExamCardIntoViewIfNeeded() {
  if (!els.examQuestionCard) return;
  const rect = els.examQuestionCard.getBoundingClientRect();
  if (rect.top < 70 || rect.top > window.innerHeight * 0.5) {
    els.examQuestionCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function selectExamAnswer(q, letter) {
  if (state.exam.submitted) return;
  cancelExamAutoNext();
  state.exam.answers[q.id] = letter;
  updateExamBar();
  renderExamStage();

  if (state.exam.autoNext) {
    const total = getExamQuestionsView().length;
    if (state.exam.pos < total - 1) {
      examAutoNextTimer = setTimeout(() => {
        examAutoNextTimer = null;
        if (!state.exam.active || state.exam.submitted) return;
        if (state.exam.pos < getExamQuestionsView().length - 1) {
          state.exam.pos++;
          renderExamStage();
          scrollExamCardIntoViewIfNeeded();
        }
      }, 220);
    } else {
      showToast('Đã đến câu cuối! Kiểm tra lại hoặc bấm Nộp bài.');
    }
  }
}

function renderExamStage() {
  const qs = getExamQuestionsView();
  const total = qs.length;
  if (total === 0) return;

  if (state.exam.pos >= total) state.exam.pos = total - 1;
  if (state.exam.pos < 0) state.exam.pos = 0;

  const q = qs[state.exam.pos];
  const picked = state.exam.answers[q.id];
  const isGraded = state.exam.submitted;
  const isMarked = Boolean(state.exam.bookmarks[q.id]);

  syncAutoNextLiveBtn();

  els.cardProgressFill.style.width = `${((state.exam.pos + 1) / total) * 100}%`;
  els.qIndexBadge.textContent = `Câu ${state.exam.pos + 1} / ${total}`;

  if (isGraded) {
    els.qChapterLine.textContent = cleanChapterDisplay(q.chapter, 60);
    els.qChapterLine.classList.remove('hidden');
  } else {
    els.qChapterLine.textContent = '';
    els.qChapterLine.classList.add('hidden');
  }

  els.questionStem.textContent = q.question;
  els.bookmarkBtn.classList.toggle('bookmarked', isMarked);
  els.bookmarkBtn.querySelector('span').textContent = isMarked ? '★ Đã đánh dấu' : '★ Đánh dấu';

  els.optionsList.innerHTML = '';
  for (const letter of LETTERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';

    const lBadge = document.createElement('span');
    lBadge.className = 'option-letter';
    lBadge.textContent = letter;
    const tSpan = document.createElement('span');
    tSpan.className = 'option-text';
    tSpan.textContent = q.options[letter];
    const stIcon = document.createElement('span');
    stIcon.className = 'option-status';

    if (isGraded) {
      btn.disabled = true;
      if (letter === q.answer) { btn.classList.add('is-correct'); stIcon.textContent = '✓'; }
      else if (picked === letter) { btn.classList.add('is-wrong'); stIcon.textContent = '✕'; }
      else btn.classList.add('is-dimmed');
    } else if (picked === letter) {
      btn.classList.add('is-selected');
    }

    btn.appendChild(lBadge);
    btn.appendChild(tSpan);
    btn.appendChild(stIcon);
    btn.addEventListener('click', () => selectExamAnswer(q, letter));
    els.optionsList.appendChild(btn);
  }

  if (isGraded) {
    els.feedbackBanner.classList.remove('hidden', 'fb-correct', 'fb-wrong');
    if (picked === q.answer) {
      els.feedbackBanner.classList.add('fb-correct');
      els.feedbackIcon.textContent = '✓';
      els.feedbackTitle.textContent = 'Chính xác!';
      els.feedbackDetail.textContent = `Đáp án đúng là ${q.answer}.`;
    } else {
      els.feedbackBanner.classList.add('fb-wrong');
      els.feedbackIcon.textContent = '✕';
      els.feedbackTitle.textContent = picked ? `Bạn chọn ${picked} (Sai)` : 'Chưa chọn đáp án';
      els.feedbackDetail.textContent = `Đáp án đúng là ${q.answer}: ${q.options[q.answer]}`;
    }
  } else {
    els.feedbackBanner.classList.add('hidden');
  }

  els.prevBtn.disabled = state.exam.pos <= 0;
  els.nextBtn.disabled = state.exam.pos >= total - 1;
  renderExamNavigator(qs);
}

function renderExamNavigator(qs) {
  let answered = 0, correct = 0, wrongOrSkip = 0;
  for (const q of qs) {
    const p = state.exam.answers[q.id];
    if (p) {
      answered++;
      if (p === q.answer) correct++;
      else wrongOrSkip++;
    } else {
      wrongOrSkip++;
    }
  }
  els.navSubtitle.textContent = `${answered} / ${qs.length} đã chọn`;
  if (state.exam.submitted) {
    els.statFirst.textContent = String(correct);
    els.statFirstLbl.textContent = 'Đúng';
    els.statSecond.textContent = String(wrongOrSkip);
    els.statSecondLbl.textContent = 'Sai/Bỏ';
    els.statThird.textContent = qs.length ? `${Math.round((correct / qs.length) * 100)}%` : '0%';
    els.statThirdLbl.textContent = 'Tỷ lệ';
  } else {
    els.statFirst.textContent = String(answered);
    els.statFirstLbl.textContent = 'Đã chọn';
    els.statSecond.textContent = String(qs.length - answered);
    els.statSecondLbl.textContent = 'Còn lại';
    els.statThird.textContent = qs.length ? `${Math.round((answered / qs.length) * 100)}%` : '0%';
    els.statThirdLbl.textContent = 'Tiến độ';
  }

  const frag = document.createDocumentFragment();
  qs.forEach((q, idx) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'q-cell';
    cell.textContent = String(idx + 1);
    const p = state.exam.answers[q.id];
    if (state.exam.submitted) {
      if (!p) cell.classList.add('cell-skipped');
      else cell.classList.add(p === q.answer ? 'cell-correct' : 'cell-wrong');
    } else if (p) {
      cell.classList.add('cell-selected');
    }
    if (state.exam.bookmarks[q.id]) cell.classList.add('cell-bookmarked');
    if (idx === state.exam.pos) cell.classList.add('cell-current');
    cell.addEventListener('click', () => {
      cancelExamAutoNext();
      state.exam.pos = idx;
      renderExamStage();
      closeDrawer();
      scrollExamCardIntoViewIfNeeded();
    });
    frag.appendChild(cell);
  });
  els.questionGrid.innerHTML = '';
  els.questionGrid.appendChild(frag);
}

function renderReview() {
  const list = getBaseScopeQuestions();
  els.reviewMeta.textContent = `${list.length} câu hỏi kèm đáp án đúng`;
  if (list.length === 0) {
    els.reviewList.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><h3>Không tìm thấy câu hỏi</h3><p>Hãy thử đổi bài học hoặc xóa từ khóa.</p></div>';
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach((q, idx) => {
    const card = document.createElement('article');
    card.className = 'review-item';
    const head = document.createElement('div');
    head.className = 'review-item-head';
    const num = document.createElement('span');
    num.className = 'review-item-num';
    num.textContent = `Câu ${idx + 1} · Đáp án ${q.answer}`;
    const ch = document.createElement('span');
    ch.className = 'review-item-chapter';
    ch.textContent = cleanChapterDisplay(q.chapter, 42);
    head.appendChild(num);
    head.appendChild(ch);

    const stem = document.createElement('p');
    stem.className = 'review-item-q';
    stem.textContent = q.question;

    const opts = document.createElement('div');
    opts.className = 'review-opts';
    for (const letter of LETTERS) {
      const isAns = letter === q.answer;
      if (state.reviewOnlyAnswers && !isAns) continue;
      const row = document.createElement('div');
      row.className = 'review-opt' + (isAns ? ' is-answer' : '');
      const b = document.createElement('strong');
      b.textContent = `${letter}.`;
      const s = document.createElement('span');
      s.textContent = q.options[letter];
      row.appendChild(b);
      row.appendChild(s);
      opts.appendChild(row);
    }
    card.appendChild(head);
    card.appendChild(stem);
    card.appendChild(opts);
    frag.appendChild(card);
  });
  els.reviewList.innerHTML = '';
  els.reviewList.appendChild(frag);
}

function renderAll() {
  const course = getCourse();
  els.courseTitle.textContent = course.title;
  els.courseTabs.forEach(btn => {
    const act = btn.dataset.course === state.courseId;
    btn.classList.toggle('active', act);
    btn.setAttribute('aria-selected', String(act));
  });
  els.modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === state.mode));
  els.shuffleBtn.classList.toggle('active', state.shuffled);

  const isPractice = state.mode === 'practice';
  const isExam = state.mode === 'exam';
  const isReview = state.mode === 'review';
  const examRunning = isExam && state.exam.active;

  document.body.classList.toggle('exam-focus', examRunning);

  els.controlBar.classList.toggle('hidden', examRunning);
  // Hide search input on Exam setup screen so active search doesn't confuse exam pool size
  els.searchFieldWrap.classList.toggle('hidden', isExam);
  els.practiceTools.classList.toggle('hidden', !isPractice);
  els.practiceWorkspace.classList.toggle('hidden', !isPractice);
  els.examSetupCard.classList.toggle('hidden', !(isExam && !state.exam.active));
  els.examBar.classList.toggle('hidden', !examRunning);
  els.examResultCard.classList.toggle('hidden', !(examRunning && state.exam.submitted));
  els.examWorkspace.classList.toggle('hidden', !examRunning);
  els.reviewWorkspace.classList.toggle('hidden', !isReview);

  if (isPractice) renderPractice();
  else if (isExam && !state.exam.active) renderExamSetup();
  else if (examRunning) renderExamStage();
  else if (isReview) renderReview();
}

function openDrawer() {
  els.navigatorPanel.classList.add('drawer-open');
  els.drawerBackdrop.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeDrawer() {
  els.navigatorPanel.classList.remove('drawer-open');
  els.drawerBackdrop.classList.add('hidden');
  document.body.style.overflow = '';
}

// Modal wiring
els.confirmCancelBtn.addEventListener('click', closeConfirm);
els.confirmModal.addEventListener('click', (e) => { if (e.target === els.confirmModal) closeConfirm(); });
els.confirmOkBtn.addEventListener('click', () => {
  const fn = confirmCallback;
  closeConfirm();
  if (typeof fn === 'function') fn();
});

els.courseTabs.forEach(btn => {
  btn.addEventListener('click', () => {
    const cid = btn.dataset.course;
    if (cid === state.courseId) return;
    stopExamTimer();
    state.exam.active = false;
    state.courseId = cid;
    saved.activeCourse = cid;
    persist();
    state.chapter = 'all';
    state.practiceFilter = 'all';
    state.retryIds = [];
    state.detailOpenFor = null;
    state.search = '';
    state.shuffled = false;
    state.shuffledIds = null;
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    populateChapters();
    renderAll();
  });
});

els.modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const m = btn.dataset.mode;
    if (m === state.mode) return;
    stopExamTimer();
    state.exam.active = false;
    state.mode = m;
    closeDrawer();
    renderAll();
  });
});

els.chapterSelect.addEventListener('change', () => {
  state.chapter = els.chapterSelect.value;
  if (state.practiceFilter === 'retry') state.practiceFilter = 'all';
  renderAll();
});
els.searchInput.addEventListener('input', () => {
  state.search = els.searchInput.value;
  els.searchClearBtn.classList.toggle('hidden', !state.search);
  renderAll();
});
els.searchClearBtn.addEventListener('click', () => {
  state.search = '';
  els.searchInput.value = '';
  els.searchClearBtn.classList.add('hidden');
  renderAll();
});
els.shuffleBtn.addEventListener('click', () => {
  state.shuffled = !state.shuffled;
  state.shuffledIds = state.shuffled ? shuffleArray(getCourse().questions.map(q => q.id)) : null;
  renderAll();
  showToast(state.shuffled ? 'Đã đảo thứ tự câu hỏi' : 'Khôi phục thứ tự gốc');
});
els.resetProgressBtn.addEventListener('click', () => {
  const course = getCourse();
  askConfirm(
    `Đặt lại tiến độ ${course.tabLabel}?`,
    'Toàn bộ câu đã làm và kết quả đúng/sai của học phần này sẽ được xóa để bạn luyện lại từ đầu.',
    'Đặt lại',
    () => {
      saved.courses[course.id] = { answers: {}, bookmarks: {} };
      persist();
      state.practiceFilter = 'all';
      state.retryIds = [];
      state.detailOpenFor = null;
      renderAll();
      showToast(`Đã đặt lại tiến độ ${course.tabLabel}`);
    }
  );
});

[els.statBtnAll, els.statBtnUnanswered, els.statBtnWrong, els.statBtnCorrect].forEach(btn => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    state.retryIds = [];
    if (f === 'unanswered' || f === 'wrong') {
      if (state.practiceFilter === f && state.detailOpenFor === f) state.detailOpenFor = null;
      else { state.practiceFilter = f; state.detailOpenFor = f; }
    } else {
      state.practiceFilter = f;
      state.detailOpenFor = null;
    }
    renderPractice();
  });
});

els.closeDetailBtn.addEventListener('click', () => { state.detailOpenFor = null; renderPracticeDetailPanel(); });
els.clearAllWrongBtn.addEventListener('click', () => {
  const store = ensureCourseStore(state.courseId);
  const wrongIds = [];
  for (const q of getBaseScopeQuestions()) {
    if (store.answers[q.id] && store.answers[q.id] !== q.answer) {
      delete store.answers[q.id];
      wrongIds.push(q.id);
    }
  }
  persist();
  state.retryIds = wrongIds;
  state.practiceFilter = 'retry';
  state.detailOpenFor = null;
  renderPractice();
  showToast(`Đang hiển thị ${wrongIds.length} câu sai để bạn làm lại!`);
  els.practiceList.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
els.practiceShowAllBtn.addEventListener('click', () => {
  state.practiceFilter = 'all';
  state.retryIds = [];
  state.detailOpenFor = null;
  state.search = '';
  els.searchInput.value = '';
  els.searchClearBtn.classList.add('hidden');
  renderPractice();
});
els.clearFiltersBtn.addEventListener('click', () => {
  state.chapter = 'all';
  state.practiceFilter = 'all';
  state.retryIds = [];
  state.detailOpenFor = null;
  state.search = '';
  els.chapterSelect.value = 'all';
  els.searchInput.value = '';
  els.searchClearBtn.classList.add('hidden');
  renderAll();
});

els.presetCards.forEach(card => {
  card.addEventListener('click', () => { state.examPreset = card.dataset.count; renderExamSetup(); });
});
els.startExamBtn.addEventListener('click', startExam);
els.submitExamBtn.addEventListener('click', requestSubmitExam);
els.exitExamBtn.addEventListener('click', () => {
  const doExit = () => {
    stopExamTimer();
    state.exam.active = false;
    closeDrawer();
    renderAll();
  };
  if (!state.exam.submitted) {
    askConfirm('Thoát bài thi?', 'Kết quả bài thi hiện tại sẽ không được lưu nếu bạn thoát bây giờ.', 'Thoát thi', doExit);
  } else {
    doExit();
  }
});
els.retakeExamBtn.addEventListener('click', () => { stopExamTimer(); state.exam.active = false; renderAll(); });
els.reviewWrongExamBtn.addEventListener('click', () => {
  state.exam.onlyWrong = !state.exam.onlyWrong;
  state.exam.pos = 0;
  els.reviewWrongExamBtn.textContent = state.exam.onlyWrong ? 'Xem toàn bộ đề' : 'Xem câu sai';
  renderExamStage();
});
els.examAutoNextLiveBtn.addEventListener('click', () => {
  state.exam.autoNext = !state.exam.autoNext;
  els.examAutoNext.checked = state.exam.autoNext;
  syncAutoNextLiveBtn();
  showToast(state.exam.autoNext ? 'Đã bật tự động chuyển câu' : 'Đã tắt tự động chuyển câu');
});
els.bookmarkBtn.addEventListener('click', () => {
  const q = getExamQuestionsView()[state.exam.pos];
  if (!q) return;
  if (state.exam.bookmarks[q.id]) delete state.exam.bookmarks[q.id];
  else state.exam.bookmarks[q.id] = true;
  renderExamStage();
});
els.prevBtn.addEventListener('click', () => {
  cancelExamAutoNext();
  if (state.exam.pos > 0) { state.exam.pos--; renderExamStage(); scrollExamCardIntoViewIfNeeded(); }
});
els.nextBtn.addEventListener('click', () => {
  cancelExamAutoNext();
  if (state.exam.pos < getExamQuestionsView().length - 1) { state.exam.pos++; renderExamStage(); scrollExamCardIntoViewIfNeeded(); }
});
els.openDrawerBtn.addEventListener('click', openDrawer);
els.closeDrawerBtn.addEventListener('click', closeDrawer);
els.drawerBackdrop.addEventListener('click', closeDrawer);
els.reviewOnlyAnswersToggle.addEventListener('change', () => {
  state.reviewOnlyAnswers = els.reviewOnlyAnswersToggle.checked;
  renderReview();
});

document.addEventListener('keydown', (e) => {
  if (!els.confirmModal.classList.contains('hidden')) {
    if (e.key === 'Escape') closeConfirm();
    return;
  }
  if (state.mode !== 'exam' || !state.exam.active) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  const qs = getExamQuestionsView();
  const q = qs[state.exam.pos];
  if (!q) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowright' && state.exam.pos < qs.length - 1) {
    e.preventDefault(); cancelExamAutoNext(); state.exam.pos++; renderExamStage();
  } else if (k === 'arrowleft' && state.exam.pos > 0) {
    e.preventDefault(); cancelExamAutoNext(); state.exam.pos--; renderExamStage();
  } else if (!state.exam.submitted) {
    const map = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (map[k]) { e.preventDefault(); selectExamAnswer(q, map[k]); }
  }
});

window.addEventListener('scroll', () => {
  els.scrollTopBtn.classList.toggle('hidden', window.scrollY < 450);
}, { passive: true });
els.scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

els.countHp1.textContent = String(DATA.courses[0].questions.length);
els.countHp2.textContent = String(DATA.courses[1].questions.length);
populateChapters();
renderAll();
})();
