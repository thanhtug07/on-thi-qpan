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
    examShuffleQ: document.getElementById('examShuffleQ'),
    examShuffleOpts: document.getElementById('examShuffleOpts'),
    examTimeSelect: document.getElementById('examTimeSelect'),
    startExamBtn: document.getElementById('startExamBtn'),

    examBar: document.getElementById('examBar'),
    examBarTitle: document.getElementById('examBarTitle'),
    examAnsweredText: document.getElementById('examAnsweredText'),
    examShuffleTag: document.getElementById('examShuffleTag'),
    examTimerBadge: document.getElementById('examTimerBadge'),
    examTimerText: document.getElementById('examTimerText'),
    submitExamBtn: document.getElementById('submitExamBtn'),
    exitExamBtn: document.getElementById('exitExamBtn'),

    examResultCard: document.getElementById('examResultCard'),
    rankEmblemBox: document.getElementById('rankEmblemBox'),
    rankSvgWrap: document.getElementById('rankSvgWrap'),
    rankTierPill: document.getElementById('rankTierPill'),
    rankEvalEyebrow: document.getElementById('rankEvalEyebrow'),
    rankQuote: document.getElementById('rankQuote'),
    rankNextNote: document.getElementById('rankNextNote'),
    rankLadder: document.getElementById('rankLadder'),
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

  // =========================================================================
  // 8-Tier Ranking System (Sắt -> Thách Đấu) with Custom Vector Emblems
  // =========================================================================

  const RANK_TIERS = [
    {
      id: 'iron', name: 'Sắt', min: 0, range: '< 3.0',
      fg: '#475569', bg: '#e2e8f0', border: '#94a3b8', glow: 'rgba(100,116,139,0.28)',
      title: 'Bậc Sắt — Khởi đầu hành trình',
      quote: 'Bạn cần dành thêm thời gian đọc lại chế độ Xem đáp án và luyện từng bài một.'
    },
    {
      id: 'bronze', name: 'Đồng', min: 3.0, range: '3.0+',
      fg: '#92400e', bg: '#fef3c7', border: '#d97706', glow: 'rgba(180,83,9,0.28)',
      title: 'Bậc Đồng — Đã làm quen kiến thức',
      quote: 'Đã nắm được các ý nền tảng, hãy ôn kỹ các câu sai để bứt phá lên Bạc nhé!'
    },
    {
      id: 'silver', name: 'Bạc', min: 4.5, range: '4.5+',
      fg: '#334155', bg: '#f1f5f9', border: '#64748b', glow: 'rgba(100,116,139,0.32)',
      title: 'Bậc Bạc — Tiến bộ rõ rệt',
      quote: 'Bạn đã gần đạt mức khá. Tập trung rà lại những câu dễ nhầm lẫn để lên Vàng!'
    },
    {
      id: 'gold', name: 'Vàng', min: 6.0, range: '6.0+',
      fg: '#a16207', bg: '#fef9c3', border: '#eab308', glow: 'rgba(234,179,8,0.38)',
      title: 'Bậc Vàng — Nền tảng vững chắc',
      quote: 'Mức điểm an toàn và chắc tay! Thêm một vòng ôn câu sai là sẵn sàng đạt điểm cao.'
    },
    {
      id: 'platinum', name: 'Bạch Kim', min: 7.0, range: '7.0+',
      fg: '#0f766e', bg: '#ccfbf1', border: '#14b8a6', glow: 'rgba(20,184,166,0.36)',
      title: 'Bậc Bạch Kim — Thành thạo tốt',
      quote: 'Tư duy chọn đáp án rất chắc chắn, nắm vững phần lớn trọng tâm của học phần!'
    },
    {
      id: 'diamond', name: 'Kim Cương', min: 8.0, range: '8.0+',
      fg: '#1d4ed8', bg: '#dbeafe', border: '#2563eb', glow: 'rgba(37,99,235,0.40)',
      title: 'Bậc Kim Cương — Trình độ xuất sắc',
      quote: 'Phong độ cực kỳ ấn tượng! Bạn đã làm chủ gần như trọn vẹn ngân hàng câu hỏi.'
    },
    {
      id: 'master', name: 'Cao Thủ', min: 9.0, range: '9.0+',
      fg: '#6d28d9', bg: '#ede9fe', border: '#7c3aed', glow: 'rgba(124,58,237,0.40)',
      title: 'Bậc Cao Thủ — Gần chạm đỉnh tuyệt đối',
      quote: 'Đẳng cấp cao thủ thực thụ! Chỉ còn vài chi tiết nhỏ nữa là đạt ngưỡng hoàn hảo.'
    },
    {
      id: 'challenger', name: 'Thách Đấu', min: 9.7, range: '9.7+',
      fg: '#1d4ed8', bg: 'linear-gradient(135deg,#fef08a,#bfdbfe)', border: '#f59e0b', glow: 'rgba(245,158,11,0.48)',
      title: 'Bậc Thách Đấu — Đỉnh cao tuyệt đối!',
      quote: 'Quá xuất sắc! Bạn thuộc lòng gần như 100% bộ đề — tự tin ẵm trọn điểm tối đa!'
    }
  ];

  function getRankSvg(tierId) {
    switch (tierId) {
      case 'iron':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M32 7L52 15V31C52 44.5 43.2 53.6 32 57C20.8 53.6 12 44.5 12 31V15L32 7Z" fill="#94A3B8" stroke="#475569" stroke-width="3"/><path d="M32 13L46 19V31C46 41 39.8 48 32 51C24.2 48 18 41 18 31V19L32 13Z" fill="#CBD5E1"/><path d="M24 30L32 23L40 30L32 39L24 30Z" fill="#475569"/></svg>`;
      case 'bronze':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M32 6L53 15V31C53 44.8 43.8 54 32 58C20.2 54 11 44.8 11 31V15L32 6Z" fill="#D97706" stroke="#92400E" stroke-width="3"/><path d="M32 13L46 19V31C46 41 39.8 48 32 51C24.2 48 18 41 18 31V19L32 13Z" fill="#F59E0B"/><path d="M24 34L32 24L40 34H24Z" fill="#78350F"/><circle cx="32" cy="39" r="3" fill="#FEF3C7"/></svg>`;
      case 'silver':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M32 5L54 14V31C54 45 44.5 54.5 32 59C19.5 54.5 10 45 10 31V14L32 5Z" fill="#E2E8F0" stroke="#64748B" stroke-width="3"/><path d="M32 12L47 18.5V31C47 41.2 40.2 48.2 32 51.5C23.8 48.2 17 41.2 17 31V18.5L32 12Z" fill="#F8FAFC"/><path d="M22 27L32 19L42 27L39 30.5L32 25L25 30.5L22 27Z" fill="#475569"/><path d="M24 36L32 29.5L40 36L37.5 39L32 34.5L26.5 39L24 36Z" fill="#64748B"/></svg>`;
      case 'gold':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M32 5L54 14V31C54 45 44.5 54.5 32 59C19.5 54.5 10 45 10 31V14L32 5Z" fill="#FACC15" stroke="#B45309" stroke-width="3"/><path d="M32 12L47 18.5V31C47 41.2 40.2 48.2 32 51.5C23.8 48.2 17 41.2 17 31V18.5L32 12Z" fill="#FEF08A"/><path d="M32 19L35.6 26.8L44 27.8L37.8 33.6L39.4 42L32 37.8L24.6 42L26.2 33.6L20 27.8L28.4 26.8L32 19Z" fill="#D97706"/></svg>`;
      case 'platinum':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M32 4L55 15L50 43L32 59L14 43L9 15L32 4Z" fill="#2DD4BF" stroke="#0F766E" stroke-width="3" stroke-linejoin="round"/><path d="M32 11L48 19L44 40L32 51L20 40L16 19L32 11Z" fill="#CCFBF1"/><path d="M32 17L42 30L32 44L22 30L32 17Z" fill="#0D9488"/><path d="M32 22L37 30L32 38L27 30L32 22Z" fill="#99F6E4"/></svg>`;
      case 'diamond':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M20 9H44L57 25L32 57L7 25L20 9Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="3" stroke-linejoin="round"/><path d="M20 9L32 25L44 9" stroke="#1D4ED8" stroke-width="2.2" fill="#BAE6FD"/><path d="M7 25H57" stroke="#1D4ED8" stroke-width="2.2"/><path d="M22 25L32 57L42 25" fill="#2563EB" opacity="0.82"/><path d="M26 25L32 15L38 25L32 45L26 25Z" fill="#E0F2FE"/></svg>`;
      case 'master':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M10 42L6 18L21 28L32 10L43 28L58 18L54 42H10Z" fill="#A855F7" stroke="#5B21B6" stroke-width="3" stroke-linejoin="round"/><rect x="11" y="42" width="42" height="9" rx="4" fill="#7C3AED" stroke="#5B21B6" stroke-width="2.5"/><path d="M32 20L37 30L32 37L27 30L32 20Z" fill="#F5D0FE"/><circle cx="32" cy="8" r="3.5" fill="#FACC15" stroke="#5B21B6" stroke-width="1.8"/><circle cx="6" cy="16" r="3" fill="#FACC15"/><circle cx="58" cy="16" r="3" fill="#FACC15"/></svg>`;
      case 'challenger':
        return `<svg viewBox="0 0 64 64" fill="none"><path d="M5 24L18 19L16 37L5 24Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/><path d="M59 24L46 19L48 37L59 24Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 44L13 17L24 27L32 8L40 27L51 17L49 44H15Z" fill="#FACC15" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/><rect x="15" y="44" width="34" height="10" rx="4.5" fill="#1D5CE5" stroke="#1E3A8A" stroke-width="2.5"/><path d="M32 19L38 30L32 40L26 30L32 19Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2"/><circle cx="32" cy="7" r="4" fill="#F59E0B" stroke="#B45309" stroke-width="2"/></svg>`;
      default:
        return '';
    }
  }

  function getRankForScore(score10) {
    let idx = 0;
    for (let i = 0; i < RANK_TIERS.length; i++) {
      if (score10 >= RANK_TIERS[i].min) idx = i;
    }
    return { tier: RANK_TIERS[idx], index: idx, next: RANK_TIERS[idx + 1] || null };
  }

  // Shuffle the 4 options A, B, C, D of a single question safely (returns a new object, never mutates source)
  function shuffleQuestionOptions(q) {
    const posRef = /cả\s*[a-d]\s*(?:và|,)\s*[a-d]|đáp án trên|phương án trên/i;
    if (LETTERS.some(k => posRef.test(q.options[k]))) {
      return { ...q, options: { ...q.options } };
    }
    const entries = LETTERS.map(k => ({ origLetter: k, text: q.options[k] }));
    const mixed = shuffleArray(entries);
    const newOptions = {};
    let newAnswer = q.answer;
    LETTERS.forEach((newLetter, i) => {
      newOptions[newLetter] = mixed[i].text;
      if (mixed[i].origLetter === q.answer) newAnswer = newLetter;
    });
    return {
      ...q,
      options: newOptions,
      answer: newAnswer
    };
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

    const doShuffleQ = els.examShuffleQ.checked;
    const doShuffleOpts = els.examShuffleOpts.checked;
    const minutes = parseInt(els.examTimeSelect.value, 10) || 0;
    stopExamTimer();

    const pickedPool = (doShuffleQ ? shuffleArray(pool) : pool.slice()).slice(0, count);
    const examQuestions = doShuffleOpts ? pickedPool.map(shuffleQuestionOptions) : pickedPool.map(q => ({ ...q, options: { ...q.options } }));

    state.exam = {
      active: true,
      submitted: false,
      onlyWrong: false,
      shuffledQ: doShuffleQ,
      shuffledOpts: doShuffleOpts,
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
        if (state.exam.remainingSec <= 0) submitExam(true);
      }, 1000);
    }

    if (doShuffleQ && doShuffleOpts) {
      els.examShuffleTag.textContent = 'Đã đảo câu & đáp án';
      els.examShuffleTag.classList.remove('hidden');
    } else if (doShuffleQ) {
      els.examShuffleTag.textContent = 'Đã đảo câu hỏi';
      els.examShuffleTag.classList.remove('hidden');
    } else if (doShuffleOpts) {
      els.examShuffleTag.textContent = 'Đã đảo đáp án';
      els.examShuffleTag.classList.remove('hidden');
    } else {
      els.examShuffleTag.classList.add('hidden');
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

    const scoreNum = (correct / total) * 10;
    const scoreStr = scoreNum.toFixed(2).replace(/\.00$/, '');
    const pct = Math.round((correct / total) * 100);
    const { tier, index: rankIdx, next: nextTier } = getRankForScore(scoreNum);

    // Populate Rank Showcase
    els.rankEmblemBox.style.setProperty('--rank-border', tier.border);
    els.rankEmblemBox.style.setProperty('--rank-glow', tier.glow);
    els.rankEmblemBox.style.setProperty('--rank-bg', tier.bg);
    els.rankEmblemBox.style.setProperty('--rank-fg', tier.fg);
    els.rankSvgWrap.innerHTML = getRankSvg(tier.id);
    els.rankTierPill.textContent = tier.name;
    els.rankTierPill.style.background = tier.bg;
    els.rankTierPill.style.color = tier.fg;

    els.resultScore.textContent = scoreStr;
    els.rankEvalEyebrow.textContent = autoByTimeout ? 'Hết giờ · Tự động nộp bài' : 'Đánh giá xếp hạng trình độ';
    els.resultHeadline.textContent = tier.title;
    els.rankQuote.textContent = tier.quote;
    els.resultSubline.textContent = `Đúng ${correct}/${total} câu (${pct}%) · Thời gian làm bài ${formatTime(state.exam.elapsedSec)}.`;
    els.resCorrectPill.textContent = `Đúng: ${correct}`;
    els.resWrongPill.textContent = `Sai: ${wrong}`;
    els.resSkipPill.textContent = `Bỏ trống: ${skipped}`;

    if (nextTier) {
      const needPts = Math.max(0.01, nextTier.min - scoreNum).toFixed(2).replace(/\.00$/, '');
      els.rankNextNote.textContent = `Cần thêm ${needPts} điểm nữa để thăng bậc ${nextTier.name} (${nextTier.min.toFixed(1)} điểm).`;
    } else {
      els.rankNextNote.textContent = 'Bạn đã đạt bậc xếp hạng cao nhất của hệ thống!';
    }

    // Render 8-Tier Ladder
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
      step.innerHTML = `
        <div class="ladder-icon">${getRankSvg(t.id)}</div>
        <span class="ladder-name">${t.name}</span>
        <span class="ladder-range">${t.range}</span>
      `;
      els.rankLadder.appendChild(step);
    });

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
