(() => {
  'use strict';

  const DATA = window.QUIZ_DATA;
  if (!DATA || !Array.isArray(DATA.courses)) return;

  const STORAGE_KEY = 'qpan_study_state_v1';
  const LETTERS = ['A', 'B', 'C', 'D'];

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      activeCourse: 'hp1',
      courses: {
        hp1: { answers: {}, bookmarks: {} },
        hp2: { answers: {}, bookmarks: {} }
      }
    };
  }

  const saved = loadSaved();
  function ensureCourseStore(courseId) {
    if (!saved.courses) saved.courses = {};
    if (!saved.courses[courseId]) saved.courses[courseId] = { answers: {}, bookmarks: {} };
    return saved.courses[courseId];
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) {}
  }

  const state = {
    courseId: saved.activeCourse === 'hp2' ? 'hp2' : 'hp1',
    mode: 'practice', // 'practice' | 'exam' | 'review'
    chapter: 'all',
    practiceFilter: 'all', // 'all' | 'unanswered' | 'wrong' | 'correct'
    detailOpenFor: null,   // null | 'unanswered' | 'wrong'
    search: '',
    shuffled: false,
    shuffledIds: null,
    reviewOnlyAnswers: false,
    examPreset: '100', // '100' | '150' | 'all'
    exam: {
      active: false,
      submitted: false,
      onlyWrong: false,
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

  const els = {
    courseTabs: document.querySelectorAll('.course-tab'),
    countHp1: document.getElementById('count-hp1'),
    countHp2: document.getElementById('count-hp2'),
    openDrawerBtn: document.getElementById('openDrawerBtn'),

    courseTitle: document.getElementById('courseTitle'),
    courseSubtitle: document.getElementById('courseSubtitle'),
    modeBtns: document.querySelectorAll('.mode-btn'),

    controlBar: document.getElementById('controlBar'),
    chapterSelect: document.getElementById('chapterSelect'),
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    practiceTools: document.getElementById('practiceTools'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),

    // Practice workspace
    practiceWorkspace: document.getElementById('practiceWorkspace'),
    statBtnAll: document.getElementById('statBtnAll'),
    statBtnUnanswered: document.getElementById('statBtnUnanswered'),
    statBtnWrong: document.getElementById('statBtnWrong'),
    statBtnCorrect: document.getElementById('statBtnCorrect'),
    pStatTotal: document.getElementById('pStatTotal'),
    pStatUnanswered: document.getElementById('pStatUnanswered'),
    pStatWrong: document.getElementById('pStatWrong'),
    pStatCorrect: document.getElementById('pStatCorrect'),
    pStatAccHint: document.getElementById('pStatAccHint'),
    practiceDetailPanel: document.getElementById('practiceDetailPanel'),
    detailPanelTitle: document.getElementById('detailPanelTitle'),
    detailPanelSub: document.getElementById('detailPanelSub'),
    detailPanelBody: document.getElementById('detailPanelBody'),
    clearAllWrongBtn: document.getElementById('clearAllWrongBtn'),
    closeDetailBtn: document.getElementById('closeDetailBtn'),
    practiceListMeta: document.getElementById('practiceListMeta'),
    practiceShowAllBtn: document.getElementById('practiceShowAllBtn'),
    practiceList: document.getElementById('practiceList'),
    practiceEmpty: document.getElementById('practiceEmpty'),
    practiceEmptyTitle: document.getElementById('practiceEmptyTitle'),
    practiceEmptyDesc: document.getElementById('practiceEmptyDesc'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),

    // Exam setup & active exam
    examSetupCard: document.getElementById('examSetupCard'),
    presetCards: document.querySelectorAll('.preset-card'),
    presetNote100: document.getElementById('presetNote100'),
    presetNote150: document.getElementById('presetNote150'),
    presetNoteAll: document.getElementById('presetNoteAll'),
    examTimeSelect: document.getElementById('examTimeSelect'),
    startExamBtn: document.getElementById('startExamBtn'),

    examBar: document.getElementById('examBar'),
    examBarTitle: document.getElementById('examBarTitle'),
    examAnsweredText: document.getElementById('examAnsweredText'),
    examTimerBadge: document.getElementById('examTimerBadge'),
    examTimerText: document.getElementById('examTimerText'),
    submitExamBtn: document.getElementById('submitExamBtn'),
    exitExamBtn: document.getElementById('exitExamBtn'),

    examResultCard: document.getElementById('examResultCard'),
    resultScore: document.getElementById('resultScore'),
    resultHeadline: document.getElementById('resultHeadline'),
    resultSubline: document.getElementById('resultSubline'),
    resCorrectPill: document.getElementById('resCorrectPill'),
    resWrongPill: document.getElementById('resWrongPill'),
    resSkipPill: document.getElementById('resSkipPill'),
    reviewWrongExamBtn: document.getElementById('reviewWrongExamBtn'),
    retakeExamBtn: document.getElementById('retakeExamBtn'),

    examWorkspace: document.getElementById('examWorkspace'),
    cardProgressFill: document.getElementById('cardProgressFill'),
    qIndexBadge: document.getElementById('qIndexBadge'),
    qSourceBadge: document.getElementById('qSourceBadge'),
    bookmarkBtn: document.getElementById('bookmarkBtn'),
    qChapterLine: document.getElementById('qChapterLine'),
    questionStem: document.getElementById('questionStem'),
    optionsList: document.getElementById('optionsList'),
    feedbackBanner: document.getElementById('feedbackBanner'),
    feedbackIcon: document.getElementById('feedbackIcon'),
    feedbackTitle: document.getElementById('feedbackTitle'),
    feedbackDetail: document.getElementById('feedbackDetail'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),

    navigatorPanel: document.getElementById('navigatorPanel'),
    navSubtitle: document.getElementById('navSubtitle'),
    statFirst: document.getElementById('statFirst'),
    statFirstLbl: document.getElementById('statFirstLbl'),
    statSecond: document.getElementById('statSecond'),
    statSecondLbl: document.getElementById('statSecondLbl'),
    statThird: document.getElementById('statThird'),
    statThirdLbl: document.getElementById('statThirdLbl'),
    questionGrid: document.getElementById('questionGrid'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),

    // Review mode
    reviewWorkspace: document.getElementById('reviewWorkspace'),
    reviewMeta: document.getElementById('reviewMeta'),
    reviewOnlyAnswersToggle: document.getElementById('reviewOnlyAnswersToggle'),
    reviewList: document.getElementById('reviewList'),

    toast: document.getElementById('toast'),
    scrollTopBtn: document.getElementById('scrollTopBtn')
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2200);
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
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function shortChapter(ch) {
    if (!ch) return 'Chung';
    return ch.length > 52 ? ch.slice(0, 50).trim() + '…' : ch;
  }

  function populateChapters() {
    const course = getCourse();
    const counts = new Map();
    for (const q of course.questions) counts.set(q.chapter, (counts.get(q.chapter) || 0) + 1);

    els.chapterSelect.innerHTML = '';
    const optAll = document.createElement('option');
    optAll.value = 'all';
    optAll.textContent = `Tất cả các bài (${course.questions.length} câu)`;
    els.chapterSelect.appendChild(optAll);

    for (const [ch, cnt] of counts.entries()) {
      const opt = document.createElement('option');
      opt.value = ch;
      opt.textContent = `${shortChapter(ch)} (${cnt} câu)`;
      els.chapterSelect.appendChild(opt);
    }
    els.chapterSelect.value = state.chapter;
  }

  // Questions matching current chapter + search (before status filter)
  function getBaseScopeQuestions() {
    const course = getCourse();
    const query = normalizeText(state.search.trim());
    let list = course.questions.filter(q => {
      if (state.chapter !== 'all' && q.chapter !== state.chapter) return false;
      if (query) {
        const hay = normalizeText(`${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.chapter}`);
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (state.shuffled && state.shuffledIds) {
      const orderMap = new Map(state.shuffledIds.map((id, i) => [id, i]));
      list = list.slice().sort((a, b) => (orderMap.get(a.id) ?? 99999) - (orderMap.get(b.id) ?? 99999));
    }
    return list;
  }

  function getPracticeDisplayedQuestions() {
    const base = getBaseScopeQuestions();
    const store = ensureCourseStore(state.courseId);
    if (state.practiceFilter === 'all') return base;
    return base.filter(q => {
      const p = store.answers[q.id];
      if (state.practiceFilter === 'unanswered') return !p;
      if (state.practiceFilter === 'wrong') return Boolean(p && p !== q.answer);
      if (state.practiceFilter === 'correct') return p === q.answer;
      return true;
    });
  }

  // =========================================================================
  // PRACTICE MODE RENDER (Full Chapter List + Clickable Wrong/Unanswered Stats)
  // =========================================================================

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
    const acc = done ? Math.round((correct / done) * 100) : 0;

    els.pStatTotal.textContent = String(base.length);
    els.pStatUnanswered.textContent = String(unanswered);
    els.pStatWrong.textContent = String(wrong);
    els.pStatCorrect.textContent = String(correct);
    els.pStatAccHint.textContent = `${acc}% đúng`;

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
      els.detailPanelTitle.textContent = `Chi tiết ${items.length} câu chưa làm`;
      els.detailPanelSub.textContent = 'Phân bổ theo từng bài — bấm vào bài để lọc nhanh danh sách bên dưới';
      els.clearAllWrongBtn.classList.add('hidden');

      if (items.length === 0) {
        els.detailPanelBody.innerHTML = '<p style="margin:6px 0;color:#047857;font-weight:700;">Bạn đã làm hết toàn bộ câu hỏi trong phạm vi này!</p>';
        return;
      }

      const byCh = new Map();
      for (const q of items) byCh.set(q.chapter, (byCh.get(q.chapter) || 0) + 1);

      for (const [ch, cnt] of byCh.entries()) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'detail-chapter-row';
        btn.innerHTML = `<span class="detail-ch-name"></span><span class="detail-ch-badge badge-blue">${cnt} câu chưa làm</span>`;
        btn.querySelector('.detail-ch-name').textContent = ch;
        btn.addEventListener('click', () => {
          state.chapter = ch;
          els.chapterSelect.value = ch;
          state.practiceFilter = 'unanswered';
          renderPractice();
          els.practiceList.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        els.detailPanelBody.appendChild(btn);
      }
    } else if (state.detailOpenFor === 'wrong') {
      const items = base.filter(q => store.answers[q.id] && store.answers[q.id] !== q.answer);
      els.detailPanelTitle.textContent = `Chi tiết ${items.length} câu làm sai`;
      els.detailPanelSub.textContent = 'Xem nhanh đáp án bạn chọn so với đáp án chuẩn, hoặc bấm nhảy tới câu để làm lại';
      els.clearAllWrongBtn.classList.toggle('hidden', items.length === 0);

      if (items.length === 0) {
        els.detailPanelBody.innerHTML = '<p style="margin:6px 0;color:#047857;font-weight:700;">Tuyệt vời! Hiện chưa có câu nào làm sai trong phạm vi này.</p>';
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
        tag.textContent = `#${idx + 1} · Câu gốc #${q.sourceNum} · ${shortChapter(q.chapter)}`;

        const jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'btn-secondary btn-sm';
        jumpBtn.textContent = 'Làm lại câu này';
        jumpBtn.addEventListener('click', () => {
          delete store.answers[q.id];
          persist();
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
    card.className = 'p-card';
    card.id = `pcard-${q.id}`;
    if (isGraded) card.classList.add(picked === q.answer ? 'p-card-correct' : 'p-card-wrong');

    const head = document.createElement('div');
    head.className = 'p-card-head';

    const badges = document.createElement('div');
    badges.className = 'p-card-badges';
    const numSpan = document.createElement('span');
    numSpan.className = 'p-num';
    numSpan.textContent = `Câu ${displayNum}`;
    const srcSpan = document.createElement('span');
    srcSpan.className = 'p-src';
    srcSpan.textContent = `Câu gốc #${q.sourceNum}`;
    badges.appendChild(numSpan);
    badges.appendChild(srcSpan);
    head.appendChild(badges);

    const chLine = document.createElement('div');
    chLine.className = 'p-chapter';
    chLine.textContent = q.level ? `${q.chapter} · ${q.level}` : q.chapter;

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
        if (letter === q.answer) {
          btn.classList.add('is-correct');
          stIcon.textContent = '✓';
        } else if (picked === letter) {
          btn.classList.add('is-wrong');
          stIcon.textContent = '✕';
        } else {
          btn.classList.add('is-dimmed');
        }
      }

      btn.appendChild(lBadge);
      btn.appendChild(tSpan);
      btn.appendChild(stIcon);

      btn.addEventListener('click', () => {
        if (store.answers[q.id]) return;
        store.answers[q.id] = letter;
        persist();
        // Update this card in-place without losing scroll position!
        const replacement = buildPracticeCard(q, displayNum);
        card.replaceWith(replacement);
        renderPracticeStats();
        if (state.detailOpenFor) renderPracticeDetailPanel();
      });

      optsWrap.appendChild(btn);
    }

    card.appendChild(head);
    card.appendChild(chLine);
    card.appendChild(stem);
    card.appendChild(optsWrap);

    if (isGraded) {
      const foot = document.createElement('div');
      foot.className = 'p-foot ' + (picked === q.answer ? 'fb-correct' : 'fb-wrong');
      const msg = document.createElement('span');
      msg.textContent = picked === q.answer
        ? `✓ Chính xác! Đáp án đúng là ${q.answer}.`
        : `✕ Chưa đúng (Bạn chọn ${picked}). Đáp án đúng là ${q.answer}.`;

      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn-retry-inline';
      retryBtn.textContent = 'Chọn lại';
      retryBtn.addEventListener('click', () => {
        delete store.answers[q.id];
        persist();
        const replacement = buildPracticeCard(q, displayNum);
        card.replaceWith(replacement);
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
    const filterLabels = {
      all: 'toàn bộ',
      unanswered: 'các câu chưa làm',
      wrong: 'các câu làm sai',
      correct: 'các câu làm đúng'
    };
    const chLabel = state.chapter === 'all' ? 'toàn học phần' : shortChapter(state.chapter);
    els.practiceListMeta.textContent = `Đang hiển thị ${list.length} câu (${filterLabels[state.practiceFilter]} · ${chLabel})`;
    els.practiceShowAllBtn.classList.toggle('hidden', state.practiceFilter === 'all' && !state.search);

    if (list.length === 0) {
      els.practiceList.innerHTML = '';
      els.practiceEmpty.classList.remove('hidden');
      if (state.practiceFilter === 'wrong') {
        els.practiceEmptyTitle.textContent = 'Không có câu làm sai nào!';
        els.practiceEmptyDesc.textContent = 'Bạn chưa làm sai câu nào trong mục đang chọn.';
      } else if (state.practiceFilter === 'unanswered') {
        els.practiceEmptyTitle.textContent = 'Bạn đã hoàn thành tất cả câu hỏi!';
        els.practiceEmptyDesc.textContent = 'Không còn câu chưa làm nào trong mục đang chọn.';
      } else {
        els.practiceEmptyTitle.textContent = 'Không tìm thấy câu hỏi phù hợp';
        els.practiceEmptyDesc.textContent = 'Thử đổi bài học hoặc xóa từ khóa tìm kiếm.';
      }
      return;
    }

    els.practiceEmpty.classList.add('hidden');
    const frag = document.createDocumentFragment();
    list.forEach((q, idx) => frag.appendChild(buildPracticeCard(q, idx + 1)));
    els.practiceList.innerHTML = '';
    els.practiceList.appendChild(frag);
  }

  // =========================================================================
  // EXAM MODE (3 Presets: 100 / 150 / Toàn bộ + Question Map ONLY here)
  // =========================================================================

  function renderExamSetup() {
    const poolCount = getBaseScopeQuestions().length;
    const c100 = Math.min(100, poolCount);
    const c150 = Math.min(150, poolCount);
    els.presetNote100.textContent = poolCount < 100
      ? `Lấy tối đa ${c100} câu hiện có`
      : '100 câu ngẫu nhiên từ phạm vi lọc';
    els.presetNote150.textContent = poolCount < 150
      ? `Lấy tối đa ${c150} câu hiện có`
      : '150 câu ngẫu nhiên từ phạm vi lọc';
    els.presetNoteAll.textContent = `Toàn bộ ${poolCount} câu đang lọc`;

    els.presetCards.forEach(card => {
      card.classList.toggle('active', card.dataset.count === state.examPreset);
    });
  }

  function stopExamTimer() {
    if (state.exam.timerId) {
      clearInterval(state.exam.timerId);
      state.exam.timerId = null;
    }
  }

  function startExam() {
    const pool = getBaseScopeQuestions();
    if (pool.length === 0) {
      showToast('Không có câu hỏi nào trong phạm vi lọc!');
      return;
    }

    let count = pool.length;
    if (state.examPreset === '100') count = Math.min(100, pool.length);
    else if (state.examPreset === '150') count = Math.min(150, pool.length);

    const minutes = parseInt(els.examTimeSelect.value, 10) || 0;
    stopExamTimer();

    state.exam = {
      active: true,
      submitted: false,
      onlyWrong: false,
      questions: shuffleArray(pool).slice(0, count),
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
        if (state.exam.remainingSec <= 0) submitExam(true);
      }, 1000);
    }

    els.submitExamBtn.classList.remove('hidden');
    els.reviewWrongExamBtn.textContent = 'Xem chỉ câu sai';
    updateExamBar();
    renderAll();
    showToast(`Bắt đầu đề thi ${count} câu!`);
  }

  function updateExamBar() {
    if (!state.exam.active) return;
    const total = state.exam.questions.length;
    const answered = Object.keys(state.exam.answers).length;
    els.examBarTitle.textContent = state.exam.submitted ? `Kết quả · ${total} câu` : `Thi thử · ${total} câu`;
    els.examAnsweredText.textContent = `Đã chọn ${answered} / ${total}`;

    if (state.exam.timeLimitSec > 0) {
      els.examTimerBadge.classList.remove('hidden');
      els.examTimerText.textContent = formatTime(state.exam.remainingSec);
      els.examTimerBadge.classList.toggle('timer-warn', !state.exam.submitted && state.exam.remainingSec <= 180);
    } else {
      els.examTimerBadge.classList.add('hidden');
    }
  }

  function submitExam(autoByTimeout = false) {
    if (!state.exam.active || state.exam.submitted) return;
    const total = state.exam.questions.length;
    const answered = Object.keys(state.exam.answers).length;

    if (!autoByTimeout && answered < total) {
      const ok = window.confirm(`Bạn mới trả lời ${answered}/${total} câu. Chắc chắn muốn nộp bài?`);
      if (!ok) return;
    }

    stopExamTimer();
    state.exam.submitted = true;
    state.exam.elapsedSec = Math.max(1, Math.round((Date.now() - state.exam.startedAt) / 1000));

    let correct = 0, wrong = 0, skipped = 0;
    for (const q of state.exam.questions) {
      const p = state.exam.answers[q.id];
      if (!p) skipped++;
      else if (p === q.answer) correct++;
      else wrong++;
    }

    const score10 = ((correct / total) * 10).toFixed(2).replace(/\.00$/, '');
    els.resultScore.textContent = score10;
    els.resultHeadline.textContent = autoByTimeout
      ? 'Hết giờ! Đã tự động nộp bài'
      : (correct / total >= 0.8 ? 'Xuất sắc! Điểm rất cao' : 'Hoàn thành bài thi thử!');
    els.resultSubline.textContent = `Đúng ${correct}/${total} câu (${Math.round((correct / total) * 100)}%) · Thời gian ${formatTime(state.exam.elapsedSec)}.`;
    els.resCorrectPill.textContent = `Đúng: ${correct}`;
    els.resWrongPill.textContent = `Sai: ${wrong}`;
    els.resSkipPill.textContent = `Bỏ trống: ${skipped}`;

    els.submitExamBtn.classList.add('hidden');
    els.reviewWrongExamBtn.classList.toggle('hidden', wrong + skipped === 0);

    updateExamBar();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getExamQuestionsView() {
    if (state.exam.submitted && state.exam.onlyWrong) {
      return state.exam.questions.filter(q => state.exam.answers[q.id] !== q.answer);
    }
    return state.exam.questions;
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

    els.cardProgressFill.style.width = `${((state.exam.pos + 1) / total) * 100}%`;
    els.qIndexBadge.textContent = `Câu ${state.exam.pos + 1} / ${total}`;
    els.qSourceBadge.textContent = `Câu gốc #${q.sourceNum}`;
    els.qChapterLine.textContent = q.chapter;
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
        if (letter === q.answer) {
          btn.classList.add('is-correct');
          stIcon.textContent = '✓';
        } else if (picked === letter) {
          btn.classList.add('is-wrong');
          stIcon.textContent = '✕';
        } else {
          btn.classList.add('is-dimmed');
        }
      } else if (picked === letter) {
        btn.classList.add('is-selected');
      }

      btn.appendChild(lBadge);
      btn.appendChild(tSpan);
      btn.appendChild(stIcon);
      btn.addEventListener('click', () => {
        if (state.exam.submitted) return;
        state.exam.answers[q.id] = letter;
        updateExamBar();
        renderExamStage();
      });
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
    let answered = 0, correct = 0, wrong = 0;
    for (const q of qs) {
      const p = state.exam.answers[q.id];
      if (p) {
        answered++;
        if (p === q.answer) correct++;
        else wrong++;
      }
    }

    els.navSubtitle.textContent = `${qs.length} câu · Đã chọn ${answered}`;
    if (state.exam.submitted) {
      els.statFirst.textContent = String(correct);
      els.statFirstLbl.textContent = 'Đúng';
      els.statSecond.textContent = String(wrong);
      els.statSecondLbl.textContent = 'Sai';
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
      if (state.exam.submitted && p) {
        cell.classList.add(p === q.answer ? 'cell-correct' : 'cell-wrong');
      } else if (!state.exam.submitted && p) {
        cell.classList.add('cell-selected');
      }
      if (state.exam.bookmarks[q.id]) cell.classList.add('cell-bookmarked');
      if (idx === state.exam.pos) cell.classList.add('cell-current');

      cell.addEventListener('click', () => {
        state.exam.pos = idx;
        renderExamStage();
        closeDrawer();
      });
      frag.appendChild(cell);
    });
    els.questionGrid.innerHTML = '';
    els.questionGrid.appendChild(frag);
  }

  // =========================================================================
  // REVIEW MODE (Full list of matching chapter with highlighted answers)
  // =========================================================================

  function renderReview() {
    const list = getBaseScopeQuestions();
    els.reviewMeta.textContent = `Hiển thị toàn bộ ${list.length} câu hỏi kèm đáp án đúng`;
    if (list.length === 0) {
      els.reviewList.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><h3>Không tìm thấy câu hỏi</h3><p>Hãy thử đổi bài học hoặc xóa từ khóa tìm kiếm.</p></div>';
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
      num.textContent = `Câu ${idx + 1} · Gốc #${q.sourceNum} · Đáp án: ${q.answer}`;
      const ch = document.createElement('span');
      ch.className = 'review-item-chapter';
      ch.textContent = q.chapter;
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

  // =========================================================================
  // Master Render & Navigation
  // =========================================================================

  function renderAll() {
    const course = getCourse();
    els.courseTitle.textContent = course.title;
    els.courseSubtitle.textContent = course.subtitle;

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

    // Mobile "Sơ đồ" button ONLY visible during active Exam
    els.openDrawerBtn.classList.toggle('hidden', !examRunning);

    els.controlBar.classList.toggle('hidden', examRunning);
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

  // Events
  els.courseTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.course;
      if (cid === state.courseId) return;
      if (state.exam.active && !state.exam.submitted) {
        if (!window.confirm('Chuyển học phần sẽ hủy bài thi đang làm?')) return;
      }
      stopExamTimer();
      state.exam.active = false;
      state.courseId = cid;
      saved.activeCourse = cid;
      persist();
      state.chapter = 'all';
      state.practiceFilter = 'all';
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
      if (state.exam.active && !state.exam.submitted) {
        if (!window.confirm('Thoát Thi thử sẽ hủy bài thi hiện tại?')) return;
      }
      stopExamTimer();
      state.exam.active = false;
      state.mode = m;
      closeDrawer();
      renderAll();
    });
  });

  els.chapterSelect.addEventListener('change', () => {
    state.chapter = els.chapterSelect.value;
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
    if (!window.confirm(`Xóa toàn bộ tiến độ làm bài của ${course.tabLabel}?`)) return;
    saved.courses[course.id] = { answers: {}, bookmarks: {} };
    persist();
    state.practiceFilter = 'all';
    state.detailOpenFor = null;
    renderAll();
    showToast(`Đã đặt lại tiến độ ${course.tabLabel}`);
  });

  // Practice stat cards: clicking Chưa làm or Câu sai filters AND opens detailed panel
  [els.statBtnAll, els.statBtnUnanswered, els.statBtnWrong, els.statBtnCorrect].forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      if (f === 'unanswered' || f === 'wrong') {
        if (state.practiceFilter === f && state.detailOpenFor === f) {
          state.detailOpenFor = null;
        } else {
          state.practiceFilter = f;
          state.detailOpenFor = f;
        }
      } else {
        state.practiceFilter = f;
        state.detailOpenFor = null;
      }
      renderPractice();
    });
  });

  els.closeDetailBtn.addEventListener('click', () => {
    state.detailOpenFor = null;
    renderPracticeDetailPanel();
  });

  els.clearAllWrongBtn.addEventListener('click', () => {
    const store = ensureCourseStore(state.courseId);
    const base = getBaseScopeQuestions();
    let cleared = 0;
    for (const q of base) {
      if (store.answers[q.id] && store.answers[q.id] !== q.answer) {
        delete store.answers[q.id];
        cleared++;
      }
    }
    persist();
    state.practiceFilter = 'unanswered';
    state.detailOpenFor = null;
    renderPractice();
    showToast(`Đã xóa đáp án ${cleared} câu sai để bạn làm lại!`);
  });

  els.practiceShowAllBtn.addEventListener('click', () => {
    state.practiceFilter = 'all';
    state.detailOpenFor = null;
    state.search = '';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    renderPractice();
  });

  els.clearFiltersBtn.addEventListener('click', () => {
    state.chapter = 'all';
    state.practiceFilter = 'all';
    state.detailOpenFor = null;
    state.search = '';
    els.chapterSelect.value = 'all';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    renderAll();
  });

  // Exam presets (100 / 150 / Toàn bộ)
  els.presetCards.forEach(card => {
    card.addEventListener('click', () => {
      state.examPreset = card.dataset.count;
      renderExamSetup();
    });
  });

  els.startExamBtn.addEventListener('click', startExam);
  els.submitExamBtn.addEventListener('click', () => submitExam(false));
  els.exitExamBtn.addEventListener('click', () => {
    if (!state.exam.submitted && !window.confirm('Hủy bài thi hiện tại và tạo đề mới?')) return;
    stopExamTimer();
    state.exam.active = false;
    closeDrawer();
    renderAll();
  });
  els.retakeExamBtn.addEventListener('click', () => {
    stopExamTimer();
    state.exam.active = false;
    renderAll();
  });
  els.reviewWrongExamBtn.addEventListener('click', () => {
    state.exam.onlyWrong = !state.exam.onlyWrong;
    state.exam.pos = 0;
    els.reviewWrongExamBtn.textContent = state.exam.onlyWrong ? 'Xem tất cả câu trong đề' : 'Xem chỉ câu sai';
    renderExamStage();
  });

  els.bookmarkBtn.addEventListener('click', () => {
    const qs = getExamQuestionsView();
    const q = qs[state.exam.pos];
    if (!q) return;
    if (state.exam.bookmarks[q.id]) delete state.exam.bookmarks[q.id];
    else state.exam.bookmarks[q.id] = true;
    renderExamStage();
  });

  els.prevBtn.addEventListener('click', () => {
    if (state.exam.pos > 0) {
      state.exam.pos--;
      renderExamStage();
    }
  });

  els.nextBtn.addEventListener('click', () => {
    const total = getExamQuestionsView().length;
    if (state.exam.pos < total - 1) {
      state.exam.pos++;
      renderExamStage();
    }
  });

  els.openDrawerBtn.addEventListener('click', openDrawer);
  els.closeDrawerBtn.addEventListener('click', closeDrawer);
  els.drawerBackdrop.addEventListener('click', closeDrawer);

  els.reviewOnlyAnswersToggle.addEventListener('change', () => {
    state.reviewOnlyAnswers = els.reviewOnlyAnswersToggle.checked;
    renderReview();
  });

  // Keyboard shortcuts during active Exam
  document.addEventListener('keydown', (e) => {
    if (state.mode !== 'exam' || !state.exam.active) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const qs = getExamQuestionsView();
    const q = qs[state.exam.pos];
    if (!q) return;

    const k = e.key.toLowerCase();
    if (k === 'arrowright' && state.exam.pos < qs.length - 1) {
      e.preventDefault();
      state.exam.pos++;
      renderExamStage();
    } else if (k === 'arrowleft' && state.exam.pos > 0) {
      e.preventDefault();
      state.exam.pos--;
      renderExamStage();
    } else if (!state.exam.submitted) {
      const map = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
      if (map[k]) {
        e.preventDefault();
        state.exam.answers[q.id] = map[k];
        updateExamBar();
        renderExamStage();
      }
    }
  });

  // Scroll to top button
  window.addEventListener('scroll', () => {
    els.scrollTopBtn.classList.toggle('hidden', window.scrollY < 450);
  }, { passive: true });
  els.scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Init
  els.countHp1.textContent = String(DATA.courses[0].questions.length);
  els.countHp2.textContent = String(DATA.courses[1].questions.length);
  populateChapters();
  renderAll();
})();
