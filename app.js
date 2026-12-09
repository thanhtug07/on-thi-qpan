(() => {
  'use strict';

  const DATA = window.QUIZ_DATA;
  if (!DATA || !Array.isArray(DATA.courses)) {
    console.error('QUIZ_DATA not loaded.');
    return;
  }

  const STORAGE_KEY = 'qpan_study_state_v1';
  const LETTERS = ['A', 'B', 'C', 'D'];
  const REVIEW_PAGE_SIZE = 25;

  // Persistent state per course
  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      activeCourse: 'hp1',
      autoNext: false,
      courses: {
        hp1: { answers: {}, bookmarks: {}, lastIndex: 0 },
        hp2: { answers: {}, bookmarks: {}, lastIndex: 0 }
      }
    };
  }

  const saved = loadSaved();
  function ensureCourseStore(courseId) {
    if (!saved.courses) saved.courses = {};
    if (!saved.courses[courseId]) {
      saved.courses[courseId] = { answers: {}, bookmarks: {}, lastIndex: 0 };
    }
    return saved.courses[courseId];
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (_) {}
  }

  // Runtime UI state
  const state = {
    courseId: saved.activeCourse === 'hp2' ? 'hp2' : 'hp1',
    mode: 'practice', // 'practice' | 'exam' | 'review'
    chapter: 'all',
    status: 'all',
    search: '',
    shuffled: false,
    autoNext: Boolean(saved.autoNext),
    filteredQuestions: [],
    currentPos: 0,
    reviewPage: 1,
    reviewOnlyAnswers: false,
    // Exam session state
    exam: {
      active: false,
      submitted: false,
      onlyWrong: false,
      questions: [],
      answers: {}, // q.id -> 'A'|'B'|'C'|'D'
      bookmarks: {},
      pos: 0,
      timeLimitSec: 0,
      remainingSec: 0,
      startedAt: 0,
      elapsedSec: 0,
      timerId: null
    }
  };

  // DOM references
  const els = {
    courseTabs: document.querySelectorAll('.course-tab'),
    countHp1: document.getElementById('count-hp1'),
    countHp2: document.getElementById('count-hp2'),
    headerProgress: document.getElementById('headerProgress'),
    courseSourceBadge: document.getElementById('courseSourceBadge'),
    courseTitle: document.getElementById('courseTitle'),
    courseSubtitle: document.getElementById('courseSubtitle'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    controlBar: document.getElementById('controlBar'),
    chapterSelect: document.getElementById('chapterSelect'),
    statusFilterWrap: document.getElementById('statusFilterWrap'),
    statusSelect: document.getElementById('statusSelect'),
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    practiceTools: document.getElementById('practiceTools'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    autoNextBtn: document.getElementById('autoNextBtn'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),

    examSetupCard: document.getElementById('examSetupCard'),
    examCountSelect: document.getElementById('examCountSelect'),
    examTimeSelect: document.getElementById('examTimeSelect'),
    examPoolCount: document.getElementById('examPoolCount'),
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

    quizWorkspace: document.getElementById('quizWorkspace'),
    questionCard: document.getElementById('questionCard'),
    cardProgressFill: document.getElementById('cardProgressFill'),
    qIndexBadge: document.getElementById('qIndexBadge'),
    qSourceBadge: document.getElementById('qSourceBadge'),
    qLevelBadge: document.getElementById('qLevelBadge'),
    bookmarkBtn: document.getElementById('bookmarkBtn'),
    qChapterLine: document.getElementById('qChapterLine'),
    questionStem: document.getElementById('questionStem'),
    optionsList: document.getElementById('optionsList'),
    feedbackBanner: document.getElementById('feedbackBanner'),
    feedbackIcon: document.getElementById('feedbackIcon'),
    feedbackTitle: document.getElementById('feedbackTitle'),
    feedbackDetail: document.getElementById('feedbackDetail'),
    retryOneBtn: document.getElementById('retryOneBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    emptyState: document.getElementById('emptyState'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),

    navigatorPanel: document.getElementById('navigatorPanel'),
    navSubtitle: document.getElementById('navSubtitle'),
    statCorrect: document.getElementById('statCorrect'),
    statWrong: document.getElementById('statWrong'),
    statAcc: document.getElementById('statAcc'),
    questionGrid: document.getElementById('questionGrid'),
    practiceWrongBtn: document.getElementById('practiceWrongBtn'),
    wrongCountBadge: document.getElementById('wrongCountBadge'),
    openDrawerBtn: document.getElementById('openDrawerBtn'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),

    reviewWorkspace: document.getElementById('reviewWorkspace'),
    reviewMeta: document.getElementById('reviewMeta'),
    reviewOnlyAnswersToggle: document.getElementById('reviewOnlyAnswersToggle'),
    reviewList: document.getElementById('reviewList'),
    reviewPagination: document.getElementById('reviewPagination'),

    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  let autoNextTimer = null;

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2400);
  }

  function normalizeText(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function getCurrentCourse() {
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

  function shortChapterName(ch) {
    if (!ch) return 'Chung';
    return ch.length > 52 ? ch.slice(0, 50).trim() + '…' : ch;
  }

  // Build chapter dropdown for active course
  function populateChapters() {
    const course = getCurrentCourse();
    const map = new Map();
    for (const q of course.questions) {
      map.set(q.chapter, (map.get(q.chapter) || 0) + 1);
    }
    els.chapterSelect.innerHTML = '';
    const optAll = document.createElement('option');
    optAll.value = 'all';
    optAll.textContent = `Tất cả (${course.questions.length} câu)`;
    els.chapterSelect.appendChild(optAll);

    for (const [ch, cnt] of map.entries()) {
      const opt = document.createElement('option');
      opt.value = ch;
      opt.textContent = `${shortChapterName(ch)} (${cnt})`;
      els.chapterSelect.appendChild(opt);
    }
    els.chapterSelect.value = state.chapter;
  }

  function computeFilteredQuestions(preserveOrder = false) {
    const course = getCurrentCourse();
    const store = ensureCourseStore(course.id);
    const query = normalizeText(state.search.trim());

    let list = course.questions.filter(q => {
      if (state.chapter !== 'all' && q.chapter !== state.chapter) return false;

      if (state.mode !== 'exam') {
        const picked = store.answers[q.id];
        if (state.status === 'unanswered' && picked) return false;
        if (state.status === 'correct' && picked !== q.answer) return false;
        if (state.status === 'wrong' && (!picked || picked === q.answer)) return false;
        if (state.status === 'bookmarked' && !store.bookmarks[q.id]) return false;
      }

      if (query) {
        const hay = normalizeText(
          `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.chapter}`
        );
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (state.shuffled && !preserveOrder) {
      list = shuffleArray(list);
    }
    state.filteredQuestions = list;
  }

  // Determine the active list/answers/bookmarks depending on mode
  function getActiveSession() {
    if (state.mode === 'exam' && state.exam.active) {
      let qs = state.exam.questions;
      if (state.exam.submitted && state.exam.onlyWrong) {
        qs = state.exam.questions.filter(q => state.exam.answers[q.id] !== q.answer);
      }
      return {
        isExam: true,
        questions: qs,
        answers: state.exam.answers,
        bookmarks: state.exam.bookmarks,
        pos: state.exam.pos,
        setPos: (p) => { state.exam.pos = p; }
      };
    }
    const store = ensureCourseStore(state.courseId);
    return {
      isExam: false,
      questions: state.filteredQuestions,
      answers: store.answers,
      bookmarks: store.bookmarks,
      pos: state.currentPos,
      setPos: (p) => {
        state.currentPos = p;
        store.lastIndex = p;
        persist();
      }
    };
  }

  function updateHeaderMetrics() {
    const course = getCurrentCourse();
    const store = ensureCourseStore(course.id);
    const answeredCount = Object.keys(store.answers).length;
    els.headerProgress.textContent = `${answeredCount} / ${course.questions.length}`;
  }

  function renderCourseBanner() {
    const course = getCurrentCourse();
    els.courseSourceBadge.textContent = course.sourceFile;
    els.courseTitle.textContent = course.title;
    els.courseSubtitle.textContent = course.subtitle;

    els.courseTabs.forEach(btn => {
      const isAct = btn.dataset.course === state.courseId;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    els.modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });

    els.shuffleBtn.classList.toggle('active', state.shuffled);
    els.autoNextBtn.classList.toggle('active', state.autoNext);
    updateHeaderMetrics();
  }

  function renderVisibility() {
    const isPractice = state.mode === 'practice';
    const isExam = state.mode === 'exam';
    const isReview = state.mode === 'review';
    const examRunning = isExam && state.exam.active;

    els.controlBar.classList.toggle('hidden', examRunning);
    els.statusFilterWrap.classList.toggle('hidden', isExam);
    els.practiceTools.classList.toggle('hidden', !isPractice);

    els.examSetupCard.classList.toggle('hidden', !(isExam && !state.exam.active));
    els.examBar.classList.toggle('hidden', !examRunning);
    els.examResultCard.classList.toggle('hidden', !(examRunning && state.exam.submitted));

    els.quizWorkspace.classList.toggle('hidden', isReview || (isExam && !state.exam.active));
    els.reviewWorkspace.classList.toggle('hidden', !isReview);

    if (isExam && !state.exam.active) {
      els.examPoolCount.textContent = `${state.filteredQuestions.length} câu`;
    }
  }

  function renderQuestionStage() {
    const sess = getActiveSession();
    const total = sess.questions.length;

    if (total === 0) {
      els.questionCard.classList.add('hidden');
      els.emptyState.classList.remove('hidden');
      renderNavigator();
      return;
    }

    els.questionCard.classList.remove('hidden');
    els.emptyState.classList.add('hidden');

    if (sess.pos >= total) sess.setPos(total - 1);
    if (sess.pos < 0) sess.setPos(0);

    const q = sess.questions[sess.pos];
    const picked = sess.answers[q.id];
    const isGraded = !sess.isExam ? Boolean(picked) : state.exam.submitted;
    const isBookmarked = Boolean(sess.bookmarks[q.id]);

    // Top progress fill
    const pct = total > 0 ? ((sess.pos + 1) / total) * 100 : 0;
    els.cardProgressFill.style.width = `${pct}%`;

    // Badges
    els.qIndexBadge.textContent = `Câu ${sess.pos + 1} / ${total}`;
    els.qSourceBadge.textContent = `Câu gốc #${q.sourceNum}`;
    if (q.level) {
      els.qLevelBadge.textContent = q.level;
      els.qLevelBadge.classList.remove('hidden');
    } else {
      els.qLevelBadge.classList.add('hidden');
    }

    els.qChapterLine.textContent = q.chapter;
    els.questionStem.textContent = q.question;

    // Bookmark state
    els.bookmarkBtn.classList.toggle('bookmarked', isBookmarked);
    els.bookmarkBtn.querySelector('span').textContent = isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu';

    // Options A, B, C, D
    els.optionsList.innerHTML = '';
    for (const letter of LETTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.letter = letter;

      const badge = document.createElement('span');
      badge.className = 'option-letter';
      badge.textContent = letter;

      const textSpan = document.createElement('span');
      textSpan.className = 'option-text';
      textSpan.textContent = q.options[letter];

      const statusIcon = document.createElement('span');
      statusIcon.className = 'option-status-icon';

      if (isGraded) {
        btn.disabled = true;
        if (letter === q.answer) {
          btn.classList.add('is-correct');
          statusIcon.textContent = '✓';
        } else if (picked === letter) {
          btn.classList.add('is-wrong');
          statusIcon.textContent = '✕';
        } else {
          btn.classList.add('is-dimmed');
        }
      } else if (sess.isExam && picked === letter) {
        btn.classList.add('is-selected');
      }

      btn.appendChild(badge);
      btn.appendChild(textSpan);
      btn.appendChild(statusIcon);

      btn.addEventListener('click', () => handleSelectOption(q, letter));
      els.optionsList.appendChild(btn);
    }

    // Feedback banner
    if (isGraded) {
      els.feedbackBanner.classList.remove('hidden', 'fb-correct', 'fb-wrong');
      if (picked === q.answer) {
        els.feedbackBanner.classList.add('fb-correct');
        els.feedbackIcon.textContent = '✓';
        els.feedbackTitle.textContent = 'Chính xác!';
        els.feedbackDetail.textContent = `Đáp án đúng là ${q.answer}.`;
      } else if (!picked && sess.isExam && state.exam.submitted) {
        els.feedbackBanner.classList.add('fb-wrong');
        els.feedbackIcon.textContent = '!';
        els.feedbackTitle.textContent = 'Bạn chưa chọn đáp án cho câu này';
        els.feedbackDetail.textContent = `Đáp án đúng là ${q.answer}: ${q.options[q.answer]}`;
      } else {
        els.feedbackBanner.classList.add('fb-wrong');
        els.feedbackIcon.textContent = '✕';
        els.feedbackTitle.textContent = `Chưa chính xác (Bạn chọn ${picked})`;
        els.feedbackDetail.textContent = `Đáp án đúng là ${q.answer}: ${q.options[q.answer]}`;
      }
      els.retryOneBtn.classList.toggle('hidden', sess.isExam);
    } else {
      els.feedbackBanner.classList.add('hidden');
    }

    // Navigation buttons
    els.prevBtn.disabled = sess.pos <= 0;
    els.nextBtn.disabled = sess.pos >= total - 1;

    renderNavigator();
  }

  function renderNavigator() {
    const sess = getActiveSession();
    const qs = sess.questions;
    const isGradedView = !sess.isExam || state.exam.submitted;

    let correctCount = 0;
    let wrongCount = 0;
    let answeredCount = 0;

    for (const q of qs) {
      const p = sess.answers[q.id];
      if (p) {
        answeredCount++;
        if (p === q.answer) correctCount++;
        else wrongCount++;
      }
    }

    els.navSubtitle.textContent = `Hiển thị ${qs.length} câu · Đã làm ${answeredCount}`;

    if (isGradedView) {
      els.statCorrect.textContent = String(correctCount);
      els.statWrong.textContent = String(wrongCount);
      const denom = correctCount + wrongCount;
      els.statAcc.textContent = denom ? `${Math.round((correctCount / denom) * 100)}%` : '0%';
    } else {
      els.statCorrect.textContent = String(answeredCount);
      els.statWrong.textContent = String(qs.length - answeredCount);
      els.statAcc.textContent = qs.length ? `${Math.round((answeredCount / qs.length) * 100)}%` : '0%';
    }

    // Update grid labels when in unsubmitted exam vs practice
    const statLabels = els.navigatorPanel.querySelectorAll('.stat-lbl');
    if (statLabels.length === 3) {
      statLabels[0].textContent = isGradedView ? 'Đúng' : 'Đã chọn';
      statLabels[1].textContent = isGradedView ? 'Sai' : 'Còn lại';
      statLabels[2].textContent = isGradedView ? 'Tỷ lệ' : 'Hoàn thành';
    }

    // Show "Luyện riêng các câu sai" button in practice mode if any wrong answers exist in full course
    if (!sess.isExam) {
      const course = getCurrentCourse();
      const store = ensureCourseStore(course.id);
      let totalWrong = 0;
      for (const q of course.questions) {
        const p = store.answers[q.id];
        if (p && p !== q.answer) totalWrong++;
      }
      els.wrongCountBadge.textContent = String(totalWrong);
      els.practiceWrongBtn.classList.toggle('hidden', totalWrong === 0);
    } else {
      els.practiceWrongBtn.classList.add('hidden');
    }

    // Build grid cells
    const frag = document.createDocumentFragment();
    qs.forEach((q, idx) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'q-cell';
      cell.textContent = String(idx + 1);
      cell.title = `Câu ${idx + 1} (Câu gốc #${q.sourceNum})`;

      const p = sess.answers[q.id];
      if (isGradedView && p) {
        cell.classList.add(p === q.answer ? 'cell-correct' : 'cell-wrong');
      } else if (!isGradedView && p) {
        cell.classList.add('cell-selected');
      }

      if (sess.bookmarks[q.id]) cell.classList.add('cell-bookmarked');
      if (idx === sess.pos) cell.classList.add('cell-current');

      cell.addEventListener('click', () => {
        clearTimeout(autoNextTimer);
        sess.setPos(idx);
        renderQuestionStage();
        closeDrawer();
      });
      frag.appendChild(cell);
    });

    els.questionGrid.innerHTML = '';
    els.questionGrid.appendChild(frag);

    // Keep current cell visible inside scroll box
    const activeCell = els.questionGrid.querySelector('.cell-current');
    if (activeCell) {
      activeCell.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function handleSelectOption(q, letter) {
    clearTimeout(autoNextTimer);
    const sess = getActiveSession();

    if (sess.isExam) {
      if (state.exam.submitted) return;
      state.exam.answers[q.id] = letter;
      updateExamBar();
      renderQuestionStage();
      return;
    }

    const store = ensureCourseStore(state.courseId);
    if (store.answers[q.id]) return;

    store.answers[q.id] = letter;
    persist();
    updateHeaderMetrics();
    renderQuestionStage();

    if (state.autoNext && letter === q.answer && sess.pos < sess.questions.length - 1) {
      autoNextTimer = setTimeout(() => {
        sess.setPos(sess.pos + 1);
        renderQuestionStage();
      }, 650);
    }
  }

  function renderReviewMode() {
    const list = state.filteredQuestions;
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE));
    if (state.reviewPage > totalPages) state.reviewPage = totalPages;
    if (state.reviewPage < 1) state.reviewPage = 1;

    els.reviewMeta.textContent = `Đang hiển thị ${total} câu hỏi kèm đáp án chuẩn (Trang ${state.reviewPage}/${totalPages})`;

    if (total === 0) {
      els.reviewList.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><h3>Không tìm thấy câu hỏi phù hợp</h3><p>Hãy thử xóa từ khóa hoặc đổi bộ lọc bài học.</p></div>';
      els.reviewPagination.classList.add('hidden');
      return;
    }

    const start = (state.reviewPage - 1) * REVIEW_PAGE_SIZE;
    const pageItems = list.slice(start, start + REVIEW_PAGE_SIZE);

    const frag = document.createDocumentFragment();
    pageItems.forEach((q, offset) => {
      const card = document.createElement('article');
      card.className = 'review-item';

      const head = document.createElement('div');
      head.className = 'review-item-head';
      head.innerHTML = `
        <span class="review-item-num">Câu ${start + offset + 1} · Gốc #${q.sourceNum} · Đáp án: ${q.answer}</span>
        <span class="review-item-chapter">${escapeHtml(q.chapter)}${q.level ? ' · ' + escapeHtml(q.level) : ''}</span>
      `;

      const stem = document.createElement('p');
      stem.className = 'review-item-q';
      stem.textContent = q.question;

      const optsWrap = document.createElement('div');
      optsWrap.className = 'review-opts';

      for (const letter of LETTERS) {
        const isAns = letter === q.answer;
        if (state.reviewOnlyAnswers && !isAns) continue;
        const row = document.createElement('div');
        row.className = 'review-opt' + (isAns ? ' is-answer' : '');
        const strong = document.createElement('strong');
        strong.textContent = `${letter}.`;
        const span = document.createElement('span');
        span.textContent = q.options[letter];
        row.appendChild(strong);
        row.appendChild(span);
        optsWrap.appendChild(row);
      }

      card.appendChild(head);
      card.appendChild(stem);
      card.appendChild(optsWrap);
      frag.appendChild(card);
    });

    els.reviewList.innerHTML = '';
    els.reviewList.appendChild(frag);

    // Pagination
    if (totalPages > 1) {
      els.reviewPagination.classList.remove('hidden');
      els.reviewPagination.innerHTML = '';

      const addPageBtn = (label, targetPage, disabled = false, active = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'page-btn' + (active ? ' active' : '');
        b.textContent = label;
        b.disabled = disabled;
        b.addEventListener('click', () => {
          state.reviewPage = targetPage;
          renderReviewMode();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        els.reviewPagination.appendChild(b);
      };

      addPageBtn('←', state.reviewPage - 1, state.reviewPage === 1);
      const startP = Math.max(1, state.reviewPage - 2);
      const endP = Math.min(totalPages, state.reviewPage + 2);
      if (startP > 1) {
        addPageBtn('1', 1, false, state.reviewPage === 1);
        if (startP > 2) {
          const dots = document.createElement('span');
          dots.textContent = '…';
          els.reviewPagination.appendChild(dots);
        }
      }
      for (let p = startP; p <= endP; p++) {
        addPageBtn(String(p), p, false, p === state.reviewPage);
      }
      if (endP < totalPages) {
        if (endP < totalPages - 1) {
          const dots = document.createElement('span');
          dots.textContent = '…';
          els.reviewPagination.appendChild(dots);
        }
        addPageBtn(String(totalPages), totalPages, false, state.reviewPage === totalPages);
      }
      addPageBtn('→', state.reviewPage + 1, state.reviewPage === totalPages);
    } else {
      els.reviewPagination.classList.add('hidden');
    }
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // Exam Engine
  // =========================================================================

  function stopExamTimer() {
    if (state.exam.timerId) {
      clearInterval(state.exam.timerId);
      state.exam.timerId = null;
    }
  }

  function startExam() {
    computeFilteredQuestions(true);
    const pool = state.filteredQuestions;
    if (pool.length === 0) {
      showToast('Không có câu hỏi nào trong bộ lọc hiện tại!');
      return;
    }

    const rawCount = els.examCountSelect.value;
    const count = rawCount === 'all' ? pool.length : Math.min(pool.length, parseInt(rawCount, 10) || 40);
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
        if (state.exam.remainingSec <= 0) {
          submitExam(true);
        }
      }, 1000);
    }

    els.submitExamBtn.classList.remove('hidden');
    els.reviewWrongExamBtn.textContent = 'Xem chỉ câu sai';
    updateExamBar();
    renderAll();
    showToast(`Đã tạo đề thi ${count} câu. Chúc bạn làm bài tốt!`);
  }

  function updateExamBar() {
    if (!state.exam.active) return;
    const total = state.exam.questions.length;
    const answered = Object.keys(state.exam.answers).length;
    els.examBarTitle.textContent = state.exam.submitted
      ? `Kết quả bài thi · ${total} câu`
      : `Đang làm bài thi thử · ${total} câu`;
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
      const ok = window.confirm(`Bạn mới trả lời ${answered}/${total} câu. Bạn có chắc muốn nộp bài ngay bây giờ?`);
      if (!ok) return;
    }

    stopExamTimer();
    state.exam.submitted = true;
    state.exam.elapsedSec = Math.max(1, Math.round((Date.now() - state.exam.startedAt) / 1000));

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const q of state.exam.questions) {
      const p = state.exam.answers[q.id];
      if (!p) skipped++;
      else if (p === q.answer) correct++;
      else wrong++;
    }

    const score10 = ((correct / total) * 10).toFixed(2).replace(/\.00$/, '');
    els.resultScore.textContent = score10;
    els.resultHeadline.textContent = autoByTimeout
      ? 'Hết giờ! Hệ thống đã tự động nộp bài'
      : (correct / total >= 0.8 ? 'Xuất sắc! Kết quả rất ấn tượng' : 'Hoàn thành bài thi thử!');
    els.resultSubline.textContent = `Bạn trả lời đúng ${correct}/${total} câu (${Math.round((correct / total) * 100)}%) trong thời gian ${formatTime(state.exam.elapsedSec)}.`;
    els.resCorrectPill.textContent = `Đúng: ${correct}`;
    els.resWrongPill.textContent = `Sai: ${wrong}`;
    els.resSkipPill.textContent = `Bỏ trống: ${skipped}`;

    els.submitExamBtn.classList.add('hidden');
    els.reviewWrongExamBtn.classList.toggle('hidden', wrong + skipped === 0);

    updateExamBar();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitExam() {
    stopExamTimer();
    state.exam.active = false;
    state.exam.submitted = false;
    state.exam.onlyWrong = false;
    renderAll();
  }

  // =========================================================================
  // Master Render & Event Wiring
  // =========================================================================

  function renderAll() {
    renderCourseBanner();
    renderVisibility();
    if (state.mode === 'review') {
      renderReviewMode();
    } else if (state.mode === 'practice' || (state.mode === 'exam' && state.exam.active)) {
      renderQuestionStage();
    }
  }

  function switchCourse(courseId) {
    if (state.courseId === courseId) return;
    if (state.exam.active && !state.exam.submitted) {
      const ok = window.confirm('Bạn đang làm bài thi thử. Chuyển học phần sẽ hủy bài thi hiện tại?');
      if (!ok) return;
    }
    stopExamTimer();
    state.exam.active = false;
    state.exam.submitted = false;
    state.courseId = courseId;
    saved.activeCourse = courseId;
    persist();

    state.chapter = 'all';
    state.status = 'all';
    state.search = '';
    state.shuffled = false;
    state.reviewPage = 1;
    els.statusSelect.value = 'all';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');

    populateChapters();
    computeFilteredQuestions();
    const store = ensureCourseStore(courseId);
    state.currentPos = Math.min(store.lastIndex || 0, Math.max(0, state.filteredQuestions.length - 1));
    renderAll();
  }

  function switchMode(mode) {
    if (state.mode === mode) return;
    if (state.mode === 'exam' && state.exam.active && !state.exam.submitted) {
      const ok = window.confirm('Thoát chế độ Thi thử sẽ hủy bài thi đang làm?');
      if (!ok) return;
      stopExamTimer();
      state.exam.active = false;
    }
    state.mode = mode;
    if (mode !== 'exam') {
      stopExamTimer();
      state.exam.active = false;
    }
    computeFilteredQuestions(true);
    state.reviewPage = 1;
    renderAll();
  }

  // Mobile Drawer helpers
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

  // Wire events
  els.courseTabs.forEach(btn => {
    btn.addEventListener('click', () => switchCourse(btn.dataset.course));
  });

  els.modeBtns.forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  els.chapterSelect.addEventListener('change', () => {
    state.chapter = els.chapterSelect.value;
    state.currentPos = 0;
    state.reviewPage = 1;
    computeFilteredQuestions();
    renderAll();
  });

  els.statusSelect.addEventListener('change', () => {
    state.status = els.statusSelect.value;
    state.currentPos = 0;
    state.reviewPage = 1;
    computeFilteredQuestions();
    renderAll();
  });

  els.searchInput.addEventListener('input', () => {
    state.search = els.searchInput.value;
    els.searchClearBtn.classList.toggle('hidden', !state.search);
    state.currentPos = 0;
    state.reviewPage = 1;
    computeFilteredQuestions();
    renderAll();
  });

  els.searchClearBtn.addEventListener('click', () => {
    state.search = '';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    state.currentPos = 0;
    state.reviewPage = 1;
    computeFilteredQuestions();
    renderAll();
  });

  els.shuffleBtn.addEventListener('click', () => {
    state.shuffled = !state.shuffled;
    state.currentPos = 0;
    computeFilteredQuestions();
    renderAll();
    showToast(state.shuffled ? 'Đã đảo ngẫu nhiên thứ tự câu hỏi' : 'Đã khôi phục đúng thứ tự file gốc');
  });

  els.autoNextBtn.addEventListener('click', () => {
    state.autoNext = !state.autoNext;
    saved.autoNext = state.autoNext;
    persist();
    renderCourseBanner();
    showToast(state.autoNext ? 'Bật tự động chuyển câu khi chọn đúng' : 'Tắt tự động chuyển câu');
  });

  els.resetProgressBtn.addEventListener('click', () => {
    const course = getCurrentCourse();
    const ok = window.confirm(`Xóa toàn bộ tiến độ làm bài và đánh dấu của ${course.tabLabel}?`);
    if (!ok) return;
    saved.courses[course.id] = { answers: {}, bookmarks: {}, lastIndex: 0 };
    persist();
    state.status = 'all';
    els.statusSelect.value = 'all';
    state.currentPos = 0;
    computeFilteredQuestions();
    renderAll();
    showToast(`Đã đặt lại tiến độ ${course.tabLabel}`);
  });

  els.bookmarkBtn.addEventListener('click', () => {
    const sess = getActiveSession();
    const q = sess.questions[sess.pos];
    if (!q) return;
    if (sess.bookmarks[q.id]) {
      delete sess.bookmarks[q.id];
      showToast('Đã bỏ đánh dấu câu hỏi');
    } else {
      sess.bookmarks[q.id] = true;
      showToast('Đã đánh dấu câu hỏi ★');
    }
    if (!sess.isExam) persist();
    renderQuestionStage();
  });

  els.retryOneBtn.addEventListener('click', () => {
    const sess = getActiveSession();
    if (sess.isExam) return;
    const q = sess.questions[sess.pos];
    if (!q) return;
    const store = ensureCourseStore(state.courseId);
    delete store.answers[q.id];
    persist();
    updateHeaderMetrics();
    renderQuestionStage();
  });

  els.prevBtn.addEventListener('click', () => {
    clearTimeout(autoNextTimer);
    const sess = getActiveSession();
    if (sess.pos > 0) {
      sess.setPos(sess.pos - 1);
      renderQuestionStage();
    }
  });

  els.nextBtn.addEventListener('click', () => {
    clearTimeout(autoNextTimer);
    const sess = getActiveSession();
    if (sess.pos < sess.questions.length - 1) {
      sess.setPos(sess.pos + 1);
      renderQuestionStage();
    }
  });

  els.clearFiltersBtn.addEventListener('click', () => {
    state.chapter = 'all';
    state.status = 'all';
    state.search = '';
    els.chapterSelect.value = 'all';
    els.statusSelect.value = 'all';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    state.currentPos = 0;
    computeFilteredQuestions();
    renderAll();
  });

  els.practiceWrongBtn.addEventListener('click', () => {
    state.chapter = 'all';
    state.status = 'wrong';
    els.chapterSelect.value = 'all';
    els.statusSelect.value = 'wrong';
    state.currentPos = 0;
    computeFilteredQuestions();
    renderAll();
    closeDrawer();
    showToast('Đang lọc riêng các câu bạn làm sai');
  });

  // Exam controls
  els.startExamBtn.addEventListener('click', startExam);
  els.submitExamBtn.addEventListener('click', () => submitExam(false));
  els.exitExamBtn.addEventListener('click', () => {
    if (!state.exam.submitted) {
      const ok = window.confirm('Hủy bài thi hiện tại và tạo đề mới?');
      if (!ok) return;
    }
    exitExam();
  });
  els.retakeExamBtn.addEventListener('click', exitExam);
  els.reviewWrongExamBtn.addEventListener('click', () => {
    state.exam.onlyWrong = !state.exam.onlyWrong;
    state.exam.pos = 0;
    els.reviewWrongExamBtn.textContent = state.exam.onlyWrong ? 'Xem tất cả câu trong đề' : 'Xem chỉ câu sai';
    renderQuestionStage();
  });

  // Review toggle
  els.reviewOnlyAnswersToggle.addEventListener('change', () => {
    state.reviewOnlyAnswers = els.reviewOnlyAnswersToggle.checked;
    renderReviewMode();
  });

  // Mobile drawer
  els.openDrawerBtn.addEventListener('click', openDrawer);
  els.closeDrawerBtn.addEventListener('click', closeDrawer);
  els.drawerBackdrop.addEventListener('click', closeDrawer);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (state.mode === 'review') return;
    if (state.mode === 'exam' && !state.exam.active) return;

    const sess = getActiveSession();
    const q = sess.questions[sess.pos];
    if (!q) return;

    const key = e.key.toLowerCase();
    if (key === 'arrowright' || key === 'enter') {
      if (sess.pos < sess.questions.length - 1) {
        e.preventDefault();
        clearTimeout(autoNextTimer);
        sess.setPos(sess.pos + 1);
        renderQuestionStage();
      }
    } else if (key === 'arrowleft') {
      if (sess.pos > 0) {
        e.preventDefault();
        clearTimeout(autoNextTimer);
        sess.setPos(sess.pos - 1);
        renderQuestionStage();
      }
    } else if (key === 's') {
      e.preventDefault();
      els.bookmarkBtn.click();
    } else {
      const map = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
      if (map[key]) {
        e.preventDefault();
        handleSelectOption(q, map[key]);
      }
    }
  });

  // Init
  els.countHp1.textContent = `${DATA.courses[0].questions.length} câu`;
  els.countHp2.textContent = `${DATA.courses[1].questions.length} câu`;
  populateChapters();
  computeFilteredQuestions();
  const initialStore = ensureCourseStore(state.courseId);
  state.currentPos = Math.min(initialStore.lastIndex || 0, Math.max(0, state.filteredQuestions.length - 1));
  renderAll();
})();
