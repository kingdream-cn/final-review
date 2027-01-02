(() => {
  "use strict";

  const STORAGE_KEY = "maogai_2023_study_v1";
  const DISPLAY_KEYS = ["A", "B", "C", "D"];
  const TYPE_ORDER = ["single", "multiple", "judge"];
  const TYPE_LABELS = {
    single: "单项选择题",
    multiple: "多项选择题",
    judge: "判断题",
  };
  const TYPE_SHORT = {
    single: "单选",
    multiple: "多选",
    judge: "判断",
  };

  /* -------------------- Pure Helpers (testable) -------------------- */

  function normalizeAnswerKeys(answerStr) {
    return String(answerStr || "")
      .trim()
      .toUpperCase()
      .split("")
      .filter((ch) => DISPLAY_KEYS.includes(ch))
      .sort();
  }

  function gradeQuestion(question, selectedValue) {
    if (question.type === "judge") {
      const picked = String(selectedValue || "").trim();
      const correct = picked === question.answer;
      return {
        correct,
        userAnswer: picked,
        expectedAnswer: question.answer,
        optionStates: {},
      };
    }

    const expectedKeys = normalizeAnswerKeys(question.answer);
    const pickedKeys = Array.isArray(selectedValue)
      ? Array.from(new Set(selectedValue.map((k) => String(k).trim().toUpperCase()))).sort()
      : normalizeAnswerKeys(selectedValue);

    const expectedSet = new Set(expectedKeys);
    const pickedSet = new Set(pickedKeys);

    const correct =
      expectedKeys.length === pickedKeys.length &&
      expectedKeys.every((k) => pickedSet.has(k));

    const optionStates = {};
    for (const opt of question.options) {
      const k = opt.key;
      const inExp = expectedSet.has(k);
      const inPick = pickedSet.has(k);
      if (inExp && inPick) optionStates[k] = "correct-selected";
      else if (inExp && !inPick) optionStates[k] = "missed";
      else if (!inExp && inPick) optionStates[k] = "wrong-selected";
      else optionStates[k] = "dimmed";
    }

    return {
      correct,
      userAnswer: pickedKeys.join(""),
      expectedAnswer: expectedKeys.join(""),
      optionStates,
    };
  }

  function shuffleArray(arr, rng = Math.random) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getOrderedOptions(question, optOrderKeys) {
    if (!question.options || question.options.length === 0) return [];
    const byKey = new Map(question.options.map((o) => [o.key, o]));
    const keys =
      Array.isArray(optOrderKeys) && optOrderKeys.length === question.options.length
        ? optOrderKeys
        : question.options.map((o) => o.key);
    return keys.map((origKey, idx) => {
      const opt = byKey.get(origKey);
      return {
        displayKey: DISPLAY_KEYS[idx] || origKey,
        origKey,
        text: opt ? opt.text : "",
      };
    });
  }

  function matchesPageFilter(question, pagePreset, pageMin, pageMax) {
    if (pagePreset === "none") {
      return question.pageStart === null || question.pageStart === undefined || !question.page;
    }
    let min = null;
    let max = null;
    if (pagePreset && pagePreset !== "all") {
      const parts = pagePreset.split("-");
      if (parts.length === 2) {
        min = Number(parts[0]);
        max = Number(parts[1]);
      }
    }
    if (pageMin !== null && !Number.isNaN(pageMin)) min = pageMin;
    if (pageMax !== null && !Number.isNaN(pageMax)) max = pageMax;

    if (min === null && max === null) return true;
    if (question.pageStart === null || question.pageStart === undefined) return false;
    if (min !== null && question.pageStart < min) return false;
    if (max !== null && question.pageStart > max) return false;
    return true;
  }

  function groupWrongPages(wrongQuestions) {
    const groups = new Map();
    for (const q of wrongQuestions) {
      const label = q.page ? q.page : "无页码标注";
      const sortKey = q.pageStart !== null && q.pageStart !== undefined ? q.pageStart : 999999;
      if (!groups.has(label)) {
        groups.set(label, { label, sortKey, items: [] });
      }
      groups.get(label).items.push(q);
    }
    const list = Array.from(groups.values());
    list.sort((a, b) => a.sortKey - b.sortKey || a.label.localeCompare(b.label, "zh-CN"));
    for (const g of list) {
      g.items.sort((a, b) => a.globalIndex - b.globalIndex);
    }
    return list;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function getAnswerDisplayText(question) {
    if (question.type === "judge") {
      return question.answer === "√" ? "√ 正确" : "× 错误";
    }
    const keys = normalizeAnswerKeys(question.answer);
    const byKey = new Map(question.options.map((o) => [o.key, o.text]));
    return keys.map((k) => byKey.get(k) || k).join("、");
  }

  // Expose pure helpers for optional automated tests
  if (typeof window !== "undefined") {
    window.__MAOGAI_HELPERS__ = {
      normalizeAnswerKeys,
      gradeQuestion,
      shuffleArray,
      getOrderedOptions,
      matchesPageFilter,
      groupWrongPages,
      formatDuration,
      getAnswerDisplayText,
    };
  }

  /* -------------------- Guard for non-browser tests -------------------- */
  if (typeof document === "undefined" || !window.MAOGAI_BANK) {
    return;
  }

  const BANK = window.MAOGAI_BANK;
  const QUESTIONS = BANK.questions || [];
  const CHAPTERS = Array.isArray(BANK.meta?.chapters) ? BANK.meta.chapters : [];
  const CHAPTER_MAP = new Map(CHAPTERS.map((c) => [String(c.index), c]));
  const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

  /* -------------------- State & Persistence -------------------- */

  const DEFAULT_SETTINGS = {
    theme: "light",
    shuffleQuestions: false,
    shuffleOptions: false,
    autoNextOnCorrect: false,
    inlineAnswerInScan: true,
    scanViewMode: "card", // 'card' | 'list'
    prioritizeReview: true,
    wrongRemoveRule: "streak2", // 'streak1' | 'streak2' | 'manual'
    wrongSort: "countDesc", // 'countDesc' | 'order' | 'page'
    reciteSubMode: "flashcard", // 'scan' | 'flashcard'
  };

  function createEmptyRecord() {
    return {
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      streak: 0,
      lastAnswer: null,
      lastCorrect: null,
      mastery: 0, // 0 unseen, 1 weak/forgot, 2 fuzzy, 3 remembered/mastered
      inWrongBook: false,
      bookmarked: false,
      reviewDue: false,
      note: "",
      updatedAt: 0,
    };
  }

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch {
      return null;
    }
  }

  const persisted = loadPersistedState();

  const state = {
    mode: persisted?.lastState?.mode || "chapters", // chapters | practice | recite | wrong | exam
    settings: { ...DEFAULT_SETTINGS, ...(persisted?.settings || {}) },
    progress: persisted?.progress && typeof persisted.progress === "object" ? persisted.progress : {},
    subjectiveProgress: persisted?.subjectiveProgress && typeof persisted.subjectiveProgress === "object" ? persisted.subjectiveProgress : {},
    subjectiveSettings: persisted?.subjectiveSettings && typeof persisted.subjectiveSettings === "object" ? persisted.subjectiveSettings : {},
    examHistory: Array.isArray(persisted?.examHistory) ? persisted.examHistory : [],

    filters: {
      chapter: "all",
      type: "all",
      status: "all",
      pagePreset: "all",
      pageMin: null,
      pageMax: null,
      keyword: "",
    },

    // Active queue
    customQueue: null, // { label: string, ids: string[] } | null
    queueIds: [],
    currentIndex: 0,
    optOrderMap: new Map(), // qid -> ['B','D','A','C']

    // In-session practice state
    sessionMultiDraft: new Map(), // qid -> Set<origKey>
    sessionGraded: new Map(), // qid -> gradeResult
    autoNextTimer: null,

    // In-session flashcard state
    flashRevealed: new Set(),

    // Open note editors
    openNotes: new Set(),

    // Exam state
    exam: {
      stage: "config", // config | active | report
      config: {
        single: 30,
        multiple: 20,
        judge: 30,
        timed: true,
        minutes: 45,
        shuffleOptions: true,
      },
      ids: [],
      optOrderMap: new Map(),
      answers: new Map(), // qid -> string (single/judge) or Set<origKey> (multiple)
      flagged: new Set(),
      currentIndex: 0,
      startedAt: 0,
      endedAt: 0,
      remainingSec: 0,
      timerHandle: null,
      report: null,
      reviewFilter: "all", // all | wrong
    },

    // Confirm reset state
    resetConfirmArmed: false,
    resetConfirmTimer: null,
  };

  function getRecord(qid) {
    const existing = state.progress[qid];
    if (!existing) return createEmptyRecord();
    return { ...createEmptyRecord(), ...existing };
  }

  function updateRecord(qid, patchOrFn) {
    const cur = getRecord(qid);
    const next = typeof patchOrFn === "function" ? patchOrFn(cur) : { ...cur, ...patchOrFn };
    next.updatedAt = Date.now();
    state.progress[qid] = next;
    saveState();
    return next;
  }

  function saveState() {
    try {
      const currentId = state.queueIds[state.currentIndex] || null;
      const data = {
        version: 1,
        settings: state.settings,
        progress: state.progress,
        subjectiveProgress: state.subjectiveProgress,
        subjectiveSettings: state.subjectiveSettings,
        examHistory: state.examHistory.slice(0, 20),
        lastState: {
          mode: state.mode,
          currentId,
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors silently
    }
  }

  /* -------------------- DOM Utilities (Zero innerHTML) -------------------- */

  const $ = (id) => document.getElementById(id);

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "dataset") {
        for (const [dk, dv] of Object.entries(v)) {
          node.dataset[dk] = String(dv);
        }
      } else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) {
        node.setAttribute(k, "");
      } else {
        node.setAttribute(k, String(v));
      }
    }
    const list = Array.isArray(children) ? children : [children];
    for (const ch of list) {
      if (ch === null || ch === undefined || ch === false) continue;
      if (typeof ch === "string" || typeof ch === "number") {
        node.appendChild(document.createTextNode(String(ch)));
      } else {
        node.appendChild(ch);
      }
    }
    return node;
  }

  function clearEl(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function showToast(msg) {
    const box = $("toastContainer");
    const toast = el("div", { className: "toast", text: msg });
    box.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 2400);
  }

  function renderStemNode(question, { inlineAnswer = false, compact = false } = {}) {
    const p = el("p", { className: compact ? "q-stem q-stem-compact" : "q-stem" });
    if (!inlineAnswer || question.type === "judge") {
      p.textContent = question.stem;
      return p;
    }
    const blankRe = /(（[\s\u3000]*）|\([\s\u3000]*\))/;
    const match = blankRe.exec(question.stem);
    if (!match) {
      p.textContent = question.stem;
      return p;
    }
    const ansText = getAnswerDisplayText(question);
    const before = question.stem.slice(0, match.index);
    const after = question.stem.slice(match.index + match[0].length);
    p.appendChild(document.createTextNode(before));
    p.appendChild(el("span", { className: "inline-answer", text: ansText }));
    p.appendChild(document.createTextNode(after));
    return p;
  }

  /* -------------------- Theme -------------------- */

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.settings.theme);
    $("themeGlyph").textContent = state.settings.theme === "dark" ? "☀" : "☾";
  }

  /* -------------------- Queue & Option Order -------------------- */

  function getOptionOrderFor(qid, shuffleEnabled, orderMap) {
    const q = QUESTION_MAP.get(qid);
    if (!q || !q.options || q.options.length === 0) return null;
    if (!shuffleEnabled) return q.options.map((o) => o.key);
    if (!orderMap.has(qid)) {
      orderMap.set(qid, shuffleArray(q.options.map((o) => o.key)));
    }
    return orderMap.get(qid);
  }

  function getFilteredQuestions() {
    const { chapter, type, status, pagePreset, pageMin, pageMax, keyword } = state.filters;
    const kw = keyword.trim().toLowerCase();

    return QUESTIONS.filter((q) => {
      if (chapter !== "all" && String(q.chapterIndex) !== String(chapter)) return false;
      if (type !== "all" && q.type !== type) return false;
      if (!matchesPageFilter(q, pagePreset, pageMin, pageMax)) return false;

      const rec = getRecord(q.id);
      if (status === "unseen" && rec.attempts > 0) return false;
      if (status === "wrong" && !rec.inWrongBook) return false;
      if (status === "bookmarked" && !rec.bookmarked) return false;
      if (status === "review" && !rec.reviewDue) return false;
      if (status === "mastered" && rec.mastery < 3) return false;

      if (kw) {
        const hay = [
          q.id,
          String(q.num),
          `${TYPE_SHORT[q.type]}${q.num}`,
          q.page,
          q.stem,
          q.options.map((o) => o.text).join(" "),
          rec.note || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function rebuildQueue({ preserveCurrentId = true, forceReshuffle = false } = {}) {
    const prevId = preserveCurrentId ? state.queueIds[state.currentIndex] : null;
    let baseIds;
    if (state.customQueue) {
      baseIds = state.customQueue.ids.filter((id) => QUESTION_MAP.has(id));
    } else {
      baseIds = getFilteredQuestions().map((q) => q.id);
    }

    if (state.mode === "recite" && state.settings.reciteSubMode === "flashcard" && state.settings.prioritizeReview && !state.customQueue) {
      baseIds = baseIds.slice().sort((a, b) => {
        const ra = getRecord(a);
        const rb = getRecord(b);
        const pa = (ra.inWrongBook ? 4 : 0) + (ra.reviewDue ? 3 : 0) + (ra.mastery === 1 ? 2 : 0) + (ra.mastery === 2 ? 1 : 0) - (ra.mastery >= 3 ? 2 : 0);
        const pb = (rb.inWrongBook ? 4 : 0) + (rb.reviewDue ? 3 : 0) + (rb.mastery === 1 ? 2 : 0) + (rb.mastery === 2 ? 1 : 0) - (rb.mastery >= 3 ? 2 : 0);
        if (pb !== pa) return pb - pa;
        return QUESTION_MAP.get(a).globalIndex - QUESTION_MAP.get(b).globalIndex;
      });
    } else if (state.settings.shuffleQuestions && (forceReshuffle || state.queueIds.length === 0 || !arraysHaveSameMembers(state.queueIds, baseIds))) {
      baseIds = shuffleArray(baseIds);
    } else if (state.settings.shuffleQuestions && preserveCurrentId && arraysHaveSameMembers(state.queueIds, baseIds)) {
      baseIds = state.queueIds.slice();
    }

    state.queueIds = baseIds;
    if (forceReshuffle) {
      state.optOrderMap.clear();
    }

    if (prevId) {
      const idx = state.queueIds.indexOf(prevId);
      state.currentIndex = idx >= 0 ? idx : 0;
    } else {
      state.currentIndex = 0;
    }
    updateMatchCount();
  }

  function arraysHaveSameMembers(a, b) {
    if (a.length !== b.length) return false;
    const set = new Set(a);
    return b.every((x) => set.has(x));
  }

  function updateMatchCount() {
    const count = state.customQueue ? state.customQueue.ids.length : getFilteredQuestions().length;
    $("matchCount").textContent = `匹配 ${count} 题`;
  }

  /* -------------------- Stats Bar -------------------- */

  function updateStats() {
    let done = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;
    let wrong = 0;
    let review = 0;
    let mastered = 0;
    let bookmarked = 0;

    for (const q of QUESTIONS) {
      const rec = getRecord(q.id);
      if (rec.attempts > 0) {
        done += 1;
        totalAttempts += rec.attempts;
        totalCorrect += rec.correctCount;
      }
      if (rec.inWrongBook) wrong += 1;
      if (rec.reviewDue) review += 1;
      if (rec.mastery >= 3) mastered += 1;
      if (rec.bookmarked) bookmarked += 1;
    }

    $("statDone").textContent = `${done} / ${QUESTIONS.length}`;
    $("statAccuracy").textContent = totalAttempts > 0 ? `${Math.round((totalCorrect / totalAttempts) * 100)}%` : "—";
    $("statWrong").textContent = String(wrong);
    $("wrongTabBadge").textContent = String(wrong);
    $("statReview").textContent = String(review);
    $("statMastered").textContent = String(mastered);
    $("statBookmarked").textContent = String(bookmarked);
    $("overallProgressFill").style.width = `${Math.round((done / QUESTIONS.length) * 100)}%`;

    const subjBadge = $("subjectiveTabBadge");
    if (subjBadge && window.MAOGAI_SUBJECTIVE_UI) {
      const sStats = window.MAOGAI_SUBJECTIVE_UI.getStats(state.subjectiveProgress);
      subjBadge.textContent = `${sStats.mastered}/${sStats.total}`;
    }
  }

  /* -------------------- Answer Recording -------------------- */

  function applyPracticeAttempt(qid, result) {
    updateRecord(qid, (rec) => {
      const next = { ...rec };
      next.attempts += 1;
      next.lastAnswer = result.userAnswer;
      next.lastCorrect = result.correct;
      if (result.correct) {
        next.correctCount += 1;
        next.streak += 1;
        if (next.inWrongBook) {
          if (state.settings.wrongRemoveRule === "streak1" && next.streak >= 1) {
            next.inWrongBook = false;
            next.reviewDue = false;
          } else if (state.settings.wrongRemoveRule === "streak2" && next.streak >= 2) {
            next.inWrongBook = false;
            next.reviewDue = false;
          }
        }
        if (next.streak >= 2 && next.mastery < 3) {
          next.mastery = 3;
        }
      } else {
        next.wrongCount += 1;
        next.streak = 0;
        next.inWrongBook = true;
        next.reviewDue = true;
        next.mastery = 1;
      }
      return next;
    });
    updateStats();
    renderSheet();
  }

  function applyFlashcardRating(qid, rating) {
    // rating: 'forgot' | 'fuzzy' | 'known'
    updateRecord(qid, (rec) => {
      const next = { ...rec };
      next.attempts = Math.max(next.attempts, 1);
      if (rating === "forgot") {
        next.wrongCount += 1;
        next.streak = 0;
        next.inWrongBook = true;
        next.reviewDue = true;
        next.mastery = 1;
      } else if (rating === "fuzzy") {
        next.reviewDue = true;
        next.mastery = 2;
      } else {
        next.correctCount += 1;
        next.streak += 1;
        next.reviewDue = false;
        next.mastery = 3;
        if (state.settings.wrongRemoveRule === "streak1" || (state.settings.wrongRemoveRule === "streak2" && next.streak >= 2)) {
          next.inWrongBook = false;
        }
      }
      return next;
    });
    updateStats();
    renderSheet();
  }

  /* -------------------- Shared Card Parts -------------------- */

  function buildQuestionHeader(question, posLabel, { showActions = true, examFlag = false } = {}) {
    const rec = getRecord(question.id);
    const badges = el("div", { className: "q-badges" }, [
      question.chapter ? el("span", { className: "badge badge-chapter", text: question.chapter }) : null,
      el("span", { className: `badge badge-${question.type}`, text: question.typeLabel }),
      el("span", { className: "badge badge-pos", text: `#${question.num}` }),
      question.page ? el("span", { className: "badge badge-page", text: question.page }) : el("span", { className: "badge badge-page", text: "无页码" }),
      posLabel ? el("span", { className: "badge badge-pos", text: posLabel }) : null,
      rec.inWrongBook ? el("span", { className: "badge badge-wrong", text: `错 ${rec.wrongCount || 1} 次` }) : null,
      rec.mastery >= 3 ? el("span", { className: "badge badge-mastered", text: "已掌握" }) : rec.reviewDue ? el("span", { className: "badge badge-review", text: "待复习" }) : null,
    ]);

    const actions = el("div", { className: "q-actions" });
    if (examFlag) {
      const flagged = state.exam.flagged.has(question.id);
      actions.appendChild(
        el("button", {
          type: "button",
          className: `q-action-btn ${flagged ? "active-star" : ""}`,
          text: flagged ? "⚑ 已标记" : "⚐ 标记",
          onClick: () => {
            if (state.exam.flagged.has(question.id)) state.exam.flagged.delete(question.id);
            else state.exam.flagged.add(question.id);
            renderCurrentView();
            renderSheet();
          },
        })
      );
    }
    if (showActions) {
      actions.appendChild(
        el("button", {
          type: "button",
          className: `q-action-btn ${rec.bookmarked ? "active-star" : ""}`,
          title: "快捷键 S",
          text: rec.bookmarked ? "★ 已收藏" : "☆ 收藏",
          onClick: () => toggleBookmark(question.id),
        })
      );
      actions.appendChild(
        el("button", {
          type: "button",
          className: `q-action-btn ${rec.reviewDue ? "active-review" : ""}`,
          text: rec.reviewDue ? "待复习" : "标待复习",
          onClick: () => {
            updateRecord(question.id, (r) => ({ ...r, reviewDue: !r.reviewDue, mastery: !r.reviewDue ? 2 : r.mastery }));
            updateStats();
            renderSheet();
            renderCurrentView();
          },
        })
      );
      actions.appendChild(
        el("button", {
          type: "button",
          className: `q-action-btn ${rec.mastery >= 3 ? "active-mastered" : ""}`,
          text: rec.mastery >= 3 ? "✓ 已掌握" : "标已掌握",
          onClick: () => {
            updateRecord(question.id, (r) => {
              const nextMastered = r.mastery < 3;
              return { ...r, mastery: nextMastered ? 3 : 0, reviewDue: nextMastered ? false : r.reviewDue };
            });
            updateStats();
            renderSheet();
            renderCurrentView();
          },
        })
      );
    }

    return el("div", { className: "q-header" }, [badges, actions]);
  }

  function buildNoteBlock(question) {
    const rec = getRecord(question.id);
    const hasNote = Boolean(rec.note && rec.note.trim());
    const isOpen = state.openNotes.has(question.id);

    const wrap = el("div", { className: "note-block" });
    const toggle = el("button", {
      type: "button",
      className: "note-toggle",
      text: `${isOpen ? "▾" : "▸"} 我的记忆笔记 / 口诀${hasNote ? "（已记录）" : ""}`,
      onClick: () => {
        if (state.openNotes.has(question.id)) state.openNotes.delete(question.id);
        else state.openNotes.add(question.id);
        renderCurrentView();
      },
    });
    wrap.appendChild(toggle);

    if (isOpen) {
      const editor = el("div", { className: "note-editor" });
      const ta = el("textarea", {
        className: "textarea-input",
        placeholder: "写下记忆口诀、易混点对比或教材原文摘录（自动保存到本地）...",
      });
      ta.value = rec.note || "";
      let saveTimer = null;
      ta.addEventListener("input", () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          updateRecord(question.id, (r) => ({ ...r, note: ta.value }));
        }, 250);
      });
      editor.appendChild(ta);
      editor.appendChild(el("span", { className: "note-hint", text: "提示：输入框聚焦时自动禁用答题快捷键；离开页面前自动保存。" }));
      wrap.appendChild(editor);
    } else if (hasNote) {
      wrap.appendChild(
        el("div", {
          style: "margin-top:5px;font-size:13px;color:var(--ink-secondary);white-space:pre-wrap;padding:6px 10px;border-radius:8px;background:var(--surface);",
          text: rec.note,
        })
      );
    }
    return wrap;
  }

  function buildCustomQueueBanner() {
    if (!state.customQueue) return null;
    return el("div", { className: "sub-toolbar", style: "border-color: var(--accent); background: var(--accent-soft);" }, [
      el("span", {
        style: "font-weight:600;color:var(--accent);font-size:13.5px;",
        text: `专项队列：${state.customQueue.label}（共 ${state.queueIds.length} 题）`,
      }),
      el("button", {
        type: "button",
        className: "btn btn-sm",
        text: "退出专项，返回全部筛选",
        onClick: () => {
          state.customQueue = null;
          rebuildQueue({ preserveCurrentId: false });
          renderCurrentView();
          renderSheet();
        },
      }),
    ]);
  }

  function buildPracticeToolbar() {
    return el("div", { className: "sub-toolbar" }, [
      el("div", { className: "toolbar-group" }, [
        makeSwitchPill("题目乱序", state.settings.shuffleQuestions, (checked) => {
          state.settings.shuffleQuestions = checked;
          saveState();
          rebuildQueue({ preserveCurrentId: true, forceReshuffle: true });
          renderCurrentView();
          renderSheet();
        }),
        makeSwitchPill("选项乱序", state.settings.shuffleOptions, (checked) => {
          state.settings.shuffleOptions = checked;
          state.optOrderMap.clear();
          saveState();
          renderCurrentView();
        }),
        makeSwitchPill("答对自动下一题", state.settings.autoNextOnCorrect, (checked) => {
          state.settings.autoNextOnCorrect = checked;
          saveState();
        }),
      ]),
      el("div", { className: "toolbar-group" }, [
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: "重排本组",
          onClick: () => {
            state.optOrderMap.clear();
            state.sessionGraded.clear();
            state.sessionMultiDraft.clear();
            if (state.settings.shuffleQuestions) {
              state.queueIds = shuffleArray(state.queueIds);
            }
            state.currentIndex = 0;
            renderCurrentView();
            renderSheet();
            showToast("已重新准备当前题组");
          },
        }),
      ]),
    ]);
  }

  function makeSwitchPill(label, checked, onChange) {
    const input = el("input", { type: "checkbox" });
    input.checked = Boolean(checked);
    input.addEventListener("change", () => onChange(input.checked));
    return el("label", { className: "switch-pill" }, [input, label]);
  }

  /* -------------------- Chapter Overview & Scope Helpers -------------------- */

  function populateChapterFilter() {
    const sel = $("chapterFilter");
    if (!sel) return;
    const cur = String(state.filters.chapter || "all");
    clearEl(sel);
    sel.appendChild(el("option", { value: "all", text: `全部章节（${QUESTIONS.length}题）` }));
    for (const ch of CHAPTERS) {
      const qs = QUESTIONS.filter((q) => q.chapterIndex === ch.index);
      const done = qs.filter((q) => getRecord(q.id).attempts > 0).length;
      sel.appendChild(
        el("option", {
          value: String(ch.index),
          text: `${ch.name} · ${ch.title}（${done}/${ch.count}）`,
        })
      );
    }
    sel.value = cur;
  }

  function startChapterPractice(chapterIdx, mode = "practice") {
    state.customQueue = null;
    resetFiltersStateOnly();
    state.filters.chapter = String(chapterIdx);
    syncFilterControlsFromState();
    state.mode = mode;
    for (const btn of document.querySelectorAll(".mode-tab")) {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    }
    $("filterPanel").classList.toggle("hidden", mode !== "practice" && mode !== "recite");
    rebuildQueue({ preserveCurrentId: false });
    // Jump to first unseen question in this chapter if available
    const firstUnseenIdx = state.queueIds.findIndex((id) => getRecord(id).attempts === 0);
    state.currentIndex = firstUnseenIdx >= 0 ? firstUnseenIdx : 0;
    saveState();
    renderCurrentView();
    renderSheet();
  }

  function startOverallPractice({ shuffle = false, status = "all", mode = "practice" } = {}) {
    state.customQueue = null;
    resetFiltersStateOnly();
    state.filters.chapter = "all";
    state.filters.status = status;
    state.settings.shuffleQuestions = shuffle;
    syncFilterControlsFromState();
    state.mode = mode;
    for (const btn of document.querySelectorAll(".mode-tab")) {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    }
    $("filterPanel").classList.toggle("hidden", mode !== "practice" && mode !== "recite");
    rebuildQueue({ preserveCurrentId: false, forceReshuffle: shuffle });
    state.currentIndex = 0;
    saveState();
    renderCurrentView();
    renderSheet();
  }

  function buildScopeBanner() {
    if (state.customQueue) return null;
    const isAll = state.filters.chapter === "all";
    const ch = isAll ? null : CHAPTER_MAP.get(String(state.filters.chapter));
    const wrap = el("div", { className: "scope-banner" });
    const left = el("div");
    if (isAll) {
      left.appendChild(el("span", { className: "scope-banner-tag", text: "整体模式" }));
      left.appendChild(el("span", { text: `全书全部章节 · 当前筛选 ${state.queueIds.length} 题` }));
    } else if (ch) {
      left.appendChild(el("span", { className: "scope-banner-tag", text: ch.set }));
      left.appendChild(el("strong", { text: `${ch.name} · ${ch.title}` }));
      left.appendChild(el("span", { text: `（${ch.pageRange} · 共 ${ch.count} 题）` }));
    }
    const actions = el("div", { className: "scope-banner-actions" });
    if (!isAll) {
      actions.appendChild(
        el("button", {
          type: "button",
          className: "ghost-btn",
          text: `切换到整体（${QUESTIONS.length}题）`,
          onClick: () => startOverallPractice({ mode: state.mode === "recite" ? "recite" : "practice" }),
        })
      );
    }
    actions.appendChild(
      el("button", {
        type: "button",
        className: "ghost-btn",
        text: "← 章节总览",
        onClick: () => setMode("chapters"),
      })
    );
    wrap.appendChild(left);
    wrap.appendChild(actions);
    return wrap;
  }

  function renderChaptersView(container) {
    const wrap = el("div", { className: "chapters-view" });
    const total = QUESTIONS.length;
    let doneTotal = 0;
    let okTotal = 0;
    let wrongTotal = 0;
    let attemptsSum = 0;
    let correctSum = 0;
    for (const q of QUESTIONS) {
      const r = getRecord(q.id);
      if (r.attempts > 0) doneTotal += 1;
      if (r.lastCorrect === true) okTotal += 1;
      if (r.inWrongBook) wrongTotal += 1;
      attemptsSum += r.attempts || 0;
      correctSum += r.correctCount || 0;
    }
    const pct = total ? Math.round((doneTotal / total) * 100) : 0;
    const acc = attemptsSum ? `${Math.round((correctSum / attemptsSum) * 100)}%` : "—";

    const hero = el("section", { className: "chapters-hero" }, [
      el("div", { className: "chapters-hero-top" }, [
        el("div", {}, [
          el("div", { className: "chapters-eyebrow", text: `WHOLE BANK · ${CHAPTERS.length} CHAPTERS · ${total} QUESTIONS` }),
          el("h2", { text: "毛概 2023 版 · 整体刷题与分章总览" }),
          el("p", { className: "chapters-hero-sub", text: "可一键进入全书 440 题整体刷题，也可按 2023 版教材 9 章分章突破。你的进度保存在本机浏览器。" }),
        ]),
        el("div", { className: "chapters-hero-metrics" }, [
          el("span", { className: "ch-metric" }, ["总进度", el("strong", { text: `${doneTotal}/${total}` })]),
          el("span", { className: "ch-metric is-ok" }, ["正确率", el("strong", { text: acc })]),
          el("span", { className: "ch-metric is-err" }, ["错题本", el("strong", { text: String(wrongTotal) })]),
        ]),
      ]),
      el("div", { className: "ch-progress-track" }, [
        el("div", { className: "ch-progress-fill", style: `width:${pct}%` }),
      ]),
      el("div", { className: "chapters-hero-actions" }, [
        el("button", { type: "button", className: "btn btn-primary", text: `整体顺序刷（${total}题）→`, onClick: () => startOverallPractice({ shuffle: false, status: "all", mode: "practice" }) }),
        el("button", { type: "button", className: "btn", text: "整体随机乱序刷", onClick: () => startOverallPractice({ shuffle: true, status: "all", mode: "practice" }) }),
        el("button", { type: "button", className: "btn", text: "仅刷未做题", onClick: () => startOverallPractice({ shuffle: false, status: "unseen", mode: "practice" }) }),
        el("button", { type: "button", className: "btn", text: "去背题·闪卡", onClick: () => startOverallPractice({ shuffle: false, status: "all", mode: "recite" }) }),
      ]),
    ]);
    wrap.appendChild(hero);

    wrap.appendChild(
      el("div", { className: "chapters-section-head" }, [
        el("h3", { text: "按章节刷（2023版教材页码归档）" }),
        el("span", { text: `共 ${CHAPTERS.length} 章 · 点击任意卡片直达本章` }),
      ])
    );

    const grid = el("div", { className: "chapter-grid" });
    for (const ch of CHAPTERS) {
      const qs = QUESTIONS.filter((q) => q.chapterIndex === ch.index);
      const done = qs.filter((q) => getRecord(q.id).attempts > 0).length;
      const ok = qs.filter((q) => getRecord(q.id).lastCorrect === true).length;
      const chPct = qs.length ? Math.round((done / qs.length) * 100) : 0;
      const statusText = done === 0 ? "未开始" : done >= qs.length ? "已刷完" : "进行中";
      const statusCls = done === 0 ? "" : done >= qs.length ? "done" : "doing";
      const isActive = String(state.filters.chapter) === String(ch.index);

      const card = el("button", {
        type: "button",
        className: `chapter-card ${isActive ? "is-active" : ""}`,
        onClick: () => startChapterPractice(ch.index, "practice"),
      }, [
        el("div", { className: "chapter-card-top" }, [
          el("span", { className: "chapter-set", text: `${ch.set} · ${ch.pageRange}` }),
          el("span", { className: `chapter-status ${statusCls}`, text: statusText }),
        ]),
        el("span", { className: "chapter-short", text: ch.name }),
        el("h4", { className: "chapter-title", text: ch.title }),
        el("p", { className: "chapter-sub", text: ch.subtitle }),
        el("div", { className: "ch-progress-track" }, [
          el("div", { className: "ch-progress-fill", style: `width:${chPct}%` }),
        ]),
        el("div", { className: "chapter-foot" }, [
          el("span", {}, [el("strong", { text: `${done}/${qs.length}` }), " 题"]),
          el("span", { className: "ch-ok", text: `对 ${ok}` }),
        ]),
      ]);
      grid.appendChild(card);
    }
    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  /* -------------------- Practice View -------------------- */

  function renderPracticeView(container) {
    const scopeBanner = buildScopeBanner();
    if (scopeBanner) container.appendChild(scopeBanner);
    const banner = buildCustomQueueBanner();
    if (banner) container.appendChild(banner);
    container.appendChild(buildPracticeToolbar());

    if (state.queueIds.length === 0) {
      container.appendChild(buildEmptyFilterState());
      return;
    }

    const qid = state.queueIds[state.currentIndex];
    const q = QUESTION_MAP.get(qid);
    const graded = state.sessionGraded.get(qid) || null;
    const posLabel = `${state.currentIndex + 1} / ${state.queueIds.length}`;

    const card = el("article", { className: "card question-card" });
    card.appendChild(buildQuestionHeader(q, posLabel));
    card.appendChild(renderStemNode(q));

    if (q.sourceNote) {
      card.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
    }

    if (q.type === "judge") {
      const grid = el("div", { className: "judge-grid" });
      for (const val of ["√", "×"]) {
        const cls = ["judge-btn"];
        if (graded) {
          if (val === q.answer && val === graded.userAnswer) cls.push("correct-selected");
          else if (val === q.answer) cls.push("highlight-answer");
          else if (val === graded.userAnswer && !graded.correct) cls.push("wrong-selected");
          else cls.push("dimmed");
        }
        grid.appendChild(
          el("button", {
            type: "button",
            className: cls.join(" "),
            disabled: Boolean(graded),
            onClick: () => submitPracticeAnswer(q, val),
          }, [
            el("span", { className: "judge-symbol", text: val }),
            el("span", { text: val === "√" ? "正确" : "错误" }),
          ])
        );
      }
      card.appendChild(grid);
    } else {
      const orderKeys = getOptionOrderFor(q.id, state.settings.shuffleOptions, state.optOrderMap);
      const ordered = getOrderedOptions(q, orderKeys);
      const draftSet = state.sessionMultiDraft.get(q.id) || new Set();
      const list = el("div", { className: "options-list" });

      for (const item of ordered) {
        const cls = ["option-btn"];
        const meta = el("span", { className: "opt-meta" });

        if (graded) {
          const st = graded.optionStates[item.origKey];
          if (st) cls.push(st);
          if (item.displayKey !== item.origKey) {
            meta.appendChild(el("span", { className: "opt-tag opt-tag-orig", text: `原${item.origKey}` }));
          }
          if (st === "correct-selected") meta.appendChild(el("span", { className: "opt-tag opt-tag-ok", text: "正确" }));
          else if (st === "missed") meta.appendChild(el("span", { className: "opt-tag opt-tag-miss", text: "漏选" }));
          else if (st === "wrong-selected") meta.appendChild(el("span", { className: "opt-tag opt-tag-err", text: "错选" }));
        } else if (q.type === "multiple" && draftSet.has(item.origKey)) {
          cls.push("selected");
        }

        const btn = el("button", {
          type: "button",
          className: cls.join(" "),
          disabled: Boolean(graded),
          onClick: () => {
            if (q.type === "single") {
              submitPracticeAnswer(q, item.origKey);
            } else {
              toggleMultiDraft(q.id, item.origKey);
            }
          },
        }, [
          el("span", { className: "opt-key", text: item.displayKey }),
          el("span", { className: "opt-text", text: item.text }),
          meta.childNodes.length ? meta : null,
        ]);
        list.appendChild(btn);
      }

      card.appendChild(list);

      if (q.type === "multiple" && !graded) {
        const submitBtn = el("button", {
          type: "button",
          className: "btn btn-primary",
          disabled: draftSet.size === 0,
          text: `提交答案（已选 ${draftSet.size} 项）`,
          onClick: () => submitPracticeAnswer(q, Array.from(draftSet)),
        });
        card.appendChild(el("div", { className: "btn-row" }, [
          submitBtn,
          el("span", { className: "mini-label", text: "多选规则：少选、多选、错选均不得分（也可按 Enter 提交）" }),
        ]));
      }
    }

    if (graded) {
      const fb = el("div", { className: `feedback-box ${graded.correct ? "feedback-ok" : "feedback-err"}` });
      fb.appendChild(el("div", { className: "feedback-title", text: graded.correct ? "回答正确！" : "回答有误，已收入错题本" }));
      const detail = el("div", { className: "feedback-detail" });
      detail.appendChild(el("span", { text: `正确答案：${q.answer}${q.type === "judge" ? (q.answer === "√" ? "（正确）" : "（错误）") : ""}` }));
      detail.appendChild(el("span", { text: `你的作答：${graded.userAnswer || "未答"}` }));
      if (q.page) {
        detail.appendChild(el("span", { text: `教材定位：2023版 ${q.page}` }));
      }
      fb.appendChild(detail);
      card.appendChild(fb);
    }

    card.appendChild(buildNoteBlock(q));

    const nav = el("div", { className: "q-nav" }, [
      el("button", {
        type: "button",
        className: "btn",
        disabled: state.currentIndex <= 0,
        text: "← 上一题",
        onClick: () => moveQuestion(-1),
      }),
      el("div", { className: "q-nav-center" }, [
        graded
          ? el("button", {
              type: "button",
              className: "btn btn-sm",
              text: "重做本题",
              onClick: () => {
                clearTimeout(state.autoNextTimer);
                state.sessionGraded.delete(q.id);
                state.sessionMultiDraft.delete(q.id);
                renderCurrentView();
              },
            })
          : null,
      ]),
      el("button", {
        type: "button",
        className: "btn btn-primary",
        disabled: state.currentIndex >= state.queueIds.length - 1,
        text: "下一题 →",
        onClick: () => moveQuestion(1),
      }),
    ]);
    card.appendChild(nav);

    container.appendChild(card);
  }

  function toggleMultiDraft(qid, origKey) {
    let set = state.sessionMultiDraft.get(qid);
    if (!set) {
      set = new Set();
      state.sessionMultiDraft.set(qid, set);
    }
    if (set.has(origKey)) set.delete(origKey);
    else set.add(origKey);
    renderCurrentView();
  }

  function submitPracticeAnswer(question, selectedValue) {
    if (state.sessionGraded.has(question.id)) return;
    const result = gradeQuestion(question, selectedValue);
    state.sessionGraded.set(question.id, result);
    applyPracticeAttempt(question.id, result);
    renderCurrentView();

    if (result.correct && state.settings.autoNextOnCorrect && state.currentIndex < state.queueIds.length - 1) {
      clearTimeout(state.autoNextTimer);
      state.autoNextTimer = setTimeout(() => {
        if (state.mode === "practice" && state.currentIndex < state.queueIds.length - 1) {
          moveQuestion(1);
        }
      }, 650);
    }
  }

  /* -------------------- Recite / Flashcard View -------------------- */

  function renderReciteView(container) {
    const scopeBanner = buildScopeBanner();
    if (scopeBanner) container.appendChild(scopeBanner);
    const banner = buildCustomQueueBanner();
    if (banner) container.appendChild(banner);

    const isScan = state.settings.reciteSubMode === "scan";
    const subSeg = el("div", { className: "segmented" }, [
      el("button", {
        type: "button",
        className: isScan ? "active" : "",
        text: "高亮速扫",
        onClick: () => {
          state.settings.reciteSubMode = "scan";
          saveState();
          rebuildQueue({ preserveCurrentId: true });
          renderCurrentView();
        },
      }),
      el("button", {
        type: "button",
        className: !isScan ? "active" : "",
        text: "遮盖抽背（闪卡）",
        onClick: () => {
          state.settings.reciteSubMode = "flashcard";
          saveState();
          rebuildQueue({ preserveCurrentId: true });
          renderCurrentView();
        },
      }),
    ]);

    const rightControls = el("div", { className: "toolbar-group" });
    if (isScan) {
      rightControls.appendChild(
        makeSwitchPill("题干括号内联答案", state.settings.inlineAnswerInScan, (checked) => {
          state.settings.inlineAnswerInScan = checked;
          saveState();
          renderCurrentView();
        })
      );
      rightControls.appendChild(
        el("div", { className: "segmented" }, [
          el("button", {
            type: "button",
            className: state.settings.scanViewMode === "card" ? "active" : "",
            text: "卡片视图",
            onClick: () => {
              state.settings.scanViewMode = "card";
              saveState();
              renderCurrentView();
            },
          }),
          el("button", {
            type: "button",
            className: state.settings.scanViewMode === "list" ? "active" : "",
            text: "列表视图",
            onClick: () => {
              state.settings.scanViewMode = "list";
              saveState();
              renderCurrentView();
            },
          }),
        ])
      );
    } else {
      rightControls.appendChild(
        makeSwitchPill("待复习/错题优先", state.settings.prioritizeReview, (checked) => {
          state.settings.prioritizeReview = checked;
          saveState();
          rebuildQueue({ preserveCurrentId: true });
          renderCurrentView();
          renderSheet();
        })
      );
      rightControls.appendChild(
        makeSwitchPill("题目乱序", state.settings.shuffleQuestions, (checked) => {
          state.settings.shuffleQuestions = checked;
          saveState();
          rebuildQueue({ preserveCurrentId: true, forceReshuffle: true });
          renderCurrentView();
          renderSheet();
        })
      );
    }

    container.appendChild(el("div", { className: "sub-toolbar" }, [subSeg, rightControls]));

    if (state.queueIds.length === 0) {
      container.appendChild(buildEmptyFilterState());
      return;
    }

    if (isScan) {
      if (state.settings.scanViewMode === "list") {
        renderScanList(container);
      } else {
        renderScanCard(container);
      }
    } else {
      renderFlashcard(container);
    }
  }

  function renderScanCard(container) {
    const qid = state.queueIds[state.currentIndex];
    const q = QUESTION_MAP.get(qid);
    const card = el("article", { className: "card question-card" });
    card.appendChild(buildQuestionHeader(q, `${state.currentIndex + 1} / ${state.queueIds.length}`));
    card.appendChild(renderStemNode(q, { inlineAnswer: state.settings.inlineAnswerInScan }));
    if (q.sourceNote) {
      card.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
    }

    if (q.type === "judge") {
      const grid = el("div", { className: "judge-grid" });
      for (const val of ["√", "×"]) {
        const isAns = val === q.answer;
        grid.appendChild(
          el("div", { className: `judge-btn ${isAns ? "highlight-answer" : "dimmed"}` }, [
            el("span", { className: "judge-symbol", text: val }),
            el("span", { text: val === "√" ? "正确" : "错误" }),
          ])
        );
      }
      card.appendChild(grid);
    } else {
      const ansSet = new Set(normalizeAnswerKeys(q.answer));
      const list = el("div", { className: "options-list" });
      for (const opt of q.options) {
        const isAns = ansSet.has(opt.key);
        list.appendChild(
          el("div", { className: `option-btn ${isAns ? "highlight-answer" : "dimmed"}` }, [
            el("span", { className: "opt-key", text: opt.key }),
            el("span", { className: "opt-text", text: opt.text }),
            isAns ? el("span", { className: "opt-meta" }, [el("span", { className: "opt-tag opt-tag-ok", text: "正确答案" })]) : null,
          ])
        );
      }
      card.appendChild(list);
    }

    card.appendChild(
      el("div", { className: "feedback-box feedback-ok" }, [
        el("div", { className: "feedback-detail" }, [
          el("strong", { text: `答案：${q.answer}${q.type === "judge" ? (q.answer === "√" ? "（正确）" : "（错误）") : ""}` }),
          q.page ? el("span", { text: `教材页码：${q.page}` }) : null,
        ]),
      ])
    );

    card.appendChild(buildNoteBlock(q));
    card.appendChild(
      el("div", { className: "q-nav" }, [
        el("button", { type: "button", className: "btn", disabled: state.currentIndex <= 0, text: "← 上一题", onClick: () => moveQuestion(-1) }),
        el("button", { type: "button", className: "btn btn-primary", disabled: state.currentIndex >= state.queueIds.length - 1, text: "下一题 →", onClick: () => moveQuestion(1) }),
      ])
    );
    container.appendChild(card);
  }

  function renderScanList(container) {
    const listWrap = el("div", { className: "scan-list" });
    const limit = Math.min(state.queueIds.length, 440);
    for (let i = 0; i < limit; i += 1) {
      const q = QUESTION_MAP.get(state.queueIds[i]);
      const item = el("article", { className: "card scan-item", dataset: { qid: q.id } });
      item.appendChild(buildQuestionHeader(q, `${i + 1} / ${state.queueIds.length}`));
      item.appendChild(renderStemNode(q, { inlineAnswer: state.settings.inlineAnswerInScan, compact: true }));
      if (q.sourceNote) {
        item.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
      }
      if (q.type === "judge") {
        item.appendChild(el("div", { className: "scan-answer-line", text: `答案：${q.answer === "√" ? "√ 正确" : "× 错误"}` }));
      } else {
        const ansSet = new Set(normalizeAnswerKeys(q.answer));
        const optGrid = el("div", { className: "scan-options" });
        for (const opt of q.options) {
          optGrid.appendChild(
            el("div", { className: `scan-opt ${ansSet.has(opt.key) ? "is-answer" : ""}` }, [
              el("strong", { text: `${opt.key}.` }),
              el("span", { text: opt.text }),
            ])
          );
        }
        item.appendChild(optGrid);
        item.appendChild(el("div", { className: "scan-answer-line", text: `答案：${q.answer}` }));
      }
      listWrap.appendChild(item);
    }
    container.appendChild(listWrap);
  }

  function renderFlashcard(container) {
    const qid = state.queueIds[state.currentIndex];
    const q = QUESTION_MAP.get(qid);
    const revealed = state.flashRevealed.has(qid);

    const card = el("article", { className: "card question-card" });
    card.appendChild(buildQuestionHeader(q, `${state.currentIndex + 1} / ${state.queueIds.length}`));
    card.appendChild(renderStemNode(q, { inlineAnswer: revealed && q.type !== "judge" }));
    if (q.sourceNote) {
      card.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
    }

    if (q.type !== "judge") {
      const ansSet = new Set(normalizeAnswerKeys(q.answer));
      const list = el("div", { className: "options-list" });
      for (const opt of q.options) {
        const isAns = revealed && ansSet.has(opt.key);
        list.appendChild(
          el("div", { className: `option-btn ${revealed ? (isAns ? "highlight-answer" : "dimmed") : ""}`, style: "cursor:default;" }, [
            el("span", { className: "opt-key", text: opt.key }),
            el("span", { className: "opt-text", text: opt.text }),
            isAns ? el("span", { className: "opt-meta" }, [el("span", { className: "opt-tag opt-tag-ok", text: "正确" })]) : null,
          ])
        );
      }
      card.appendChild(list);
    }

    if (!revealed) {
      card.appendChild(
        el("div", { className: "flashcard-cover" }, [
          el("p", { text: "先在心里回忆答案，再翻开核对（快捷键 Space）" }),
          el("button", {
            type: "button",
            className: "btn btn-primary",
            text: "显示答案",
            onClick: () => {
              state.flashRevealed.add(qid);
              renderCurrentView();
            },
          }),
        ])
      );
    } else {
      card.appendChild(
        el("div", { className: "feedback-box feedback-ok" }, [
          el("div", { className: "feedback-title", text: `正确答案：${q.answer}${q.type === "judge" ? (q.answer === "√" ? "（正确）" : "（错误）") : ""}` }),
          q.page ? el("div", { className: "feedback-detail", text: `教材页码：2023版 ${q.page}` }) : null,
        ])
      );

      card.appendChild(
        el("div", { className: "self-rate-row" }, [
          el("button", {
            type: "button",
            className: "btn btn-danger",
            onClick: () => handleFlashRate(qid, "forgot"),
          }, [el("strong", { text: "忘了" }), el("span", { className: "rate-sub", text: "标为错题·稍后重现" })]),
          el("button", {
            type: "button",
            className: "btn btn-amber",
            onClick: () => handleFlashRate(qid, "fuzzy"),
          }, [el("strong", { text: "模糊" }), el("span", { className: "rate-sub", text: "标为待复习" })]),
          el("button", {
            type: "button",
            className: "btn btn-success",
            onClick: () => handleFlashRate(qid, "known"),
          }, [el("strong", { text: "记住了" }), el("span", { className: "rate-sub", text: "提升熟练度" })]),
        ])
      );
    }

    card.appendChild(buildNoteBlock(q));
    card.appendChild(
      el("div", { className: "q-nav" }, [
        el("button", { type: "button", className: "btn", disabled: state.currentIndex <= 0, text: "← 上一题", onClick: () => moveQuestion(-1) }),
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: revealed ? "隐藏答案" : "显示答案",
          onClick: () => {
            if (revealed) state.flashRevealed.delete(qid);
            else state.flashRevealed.add(qid);
            renderCurrentView();
          },
        }),
        el("button", { type: "button", className: "btn btn-primary", disabled: state.currentIndex >= state.queueIds.length - 1, text: "下一题 →", onClick: () => moveQuestion(1) }),
      ])
    );

    container.appendChild(card);
  }

  function handleFlashRate(qid, rating) {
    applyFlashcardRating(qid, rating);
    state.flashRevealed.delete(qid);

    if (rating === "forgot" && state.currentIndex < state.queueIds.length - 2) {
      // Re-insert this question a few cards later in current session queue
      const insertAt = Math.min(state.currentIndex + 4, state.queueIds.length);
      state.queueIds.splice(insertAt, 0, qid);
      showToast("已记入错题本，稍后会再次抽背本题");
    } else if (rating === "fuzzy") {
      showToast("已标为待复习");
    } else {
      showToast("干得好，已提升熟练度");
    }

    if (state.currentIndex < state.queueIds.length - 1) {
      state.currentIndex += 1;
    }
    renderCurrentView();
  }

  /* -------------------- Wrong Book View -------------------- */

  function renderWrongView(container) {
    let wrongQs = QUESTIONS.filter((q) => getRecord(q.id).inWrongBook);

    if (state.settings.wrongSort === "countDesc") {
      wrongQs.sort((a, b) => {
        const wa = getRecord(a.id).wrongCount;
        const wb = getRecord(b.id).wrongCount;
        if (wb !== wa) return wb - wa;
        return a.globalIndex - b.globalIndex;
      });
    } else if (state.settings.wrongSort === "page") {
      wrongQs.sort((a, b) => {
        const pa = a.pageStart ?? 999999;
        const pb = b.pageStart ?? 999999;
        if (pa !== pb) return pa - pb;
        return a.globalIndex - b.globalIndex;
      });
    }

    const sortSel = el("select", { className: "select-input" }, [
      el("option", { value: "countDesc", text: "排序：错题次数降序" }),
      el("option", { value: "order", text: "排序：原题号顺序" }),
      el("option", { value: "page", text: "排序：教材页码升序" }),
    ]);
    sortSel.value = state.settings.wrongSort;
    sortSel.addEventListener("change", () => {
      state.settings.wrongSort = sortSel.value;
      saveState();
      renderCurrentView();
    });

    const ruleSel = el("select", { className: "select-input" }, [
      el("option", { value: "streak1", text: "答对 1 次自动移出" }),
      el("option", { value: "streak2", text: "连对 2 次自动移出" }),
      el("option", { value: "manual", text: "仅手动移出" }),
    ]);
    ruleSel.value = state.settings.wrongRemoveRule;
    ruleSel.addEventListener("change", () => {
      state.settings.wrongRemoveRule = ruleSel.value;
      saveState();
      showToast("已更新错题移出规则");
    });

    container.appendChild(
      el("div", { className: "sub-toolbar" }, [
        el("div", { className: "toolbar-group" }, [
          el("strong", { text: `当前错题：${wrongQs.length} 题` }),
          sortSel,
          ruleSel,
        ]),
        el("div", { className: "toolbar-group" }, [
          el("button", {
            type: "button",
            className: "btn btn-primary btn-sm",
            disabled: wrongQs.length === 0,
            text: "仅刷错题",
            onClick: () => startCustomQueue("错题本专项练习", wrongQs.map((q) => q.id), "practice"),
          }),
          el("button", {
            type: "button",
            className: "btn btn-amber btn-sm",
            disabled: wrongQs.length === 0,
            text: "抽背错题（闪卡）",
            onClick: () => startCustomQueue("错题本闪卡抽背", wrongQs.map((q) => q.id), "recite", "flashcard"),
          }),
        ]),
      ])
    );

    if (wrongQs.length === 0) {
      container.appendChild(
        el("div", { className: "card empty-state" }, [
          el("h3", { text: "错题本目前是空的" }),
          el("p", { text: "在「刷题」中答错、或在「闪卡」中标记「忘了」的题目会自动汇总到这里，并生成教材页码回查清单。" }),
          el("button", {
            type: "button",
            className: "btn btn-primary",
            text: "去刷题",
            onClick: () => setMode("practice"),
          }),
        ])
      );
      return;
    }

    const grid = el("div", { className: "wrong-grid" });
    const listWrap = el("div", { className: "wrong-list" });

    for (const q of wrongQs) {
      const rec = getRecord(q.id);
      const card = el("article", { className: "card wrong-card" });
      card.appendChild(buildQuestionHeader(q, null));
      card.appendChild(renderStemNode(q, { compact: true }));
      if (q.sourceNote) {
        card.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
      }
      card.appendChild(
        el("div", { className: "feedback-detail", style: "font-size:13px;" }, [
          el("strong", { style: "color:var(--green);", text: `正确答案：${q.answer}${q.type === "judge" ? (q.answer === "√" ? "（正确）" : "（错误）") : ""}` }),
          q.type !== "judge" ? el("span", { text: getAnswerDisplayText(q) }) : null,
        ])
      );
      card.appendChild(
        el("div", { className: "btn-row" }, [
          el("span", { className: "mini-label", text: `已连对 ${rec.streak} 次` }),
          el("button", {
            type: "button",
            className: "btn btn-sm",
            text: "定位练习",
            onClick: () => jumpToQuestion(q.id, "practice"),
          }),
          el("button", {
            type: "button",
            className: "btn btn-sm btn-danger",
            text: "移出错题本",
            onClick: () => {
              updateRecord(q.id, (r) => ({ ...r, inWrongBook: false, reviewDue: false }));
              updateStats();
              renderSheet();
              renderCurrentView();
              showToast(`已将 ${TYPE_SHORT[q.type]}#${q.num} 移出错题本`);
            },
          }),
        ])
      );
      listWrap.appendChild(card);
    }

    // Textbook page checklist panel
    const pageGroups = groupWrongPages(wrongQs);
    const pageCard = el("aside", { className: "card page-index-card" });
    const headerRow = el("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:8px;" }, [
      el("h3", { text: "错题教材页码清单" }),
      el("button", {
        type: "button",
        className: "btn btn-sm",
        text: "复制清单",
        onClick: () => {
          const text = pageGroups
            .map((g) => `${g.label}：${g.items.map((x) => `${TYPE_SHORT[x.type]}#${x.num}`).join("、")}`)
            .join("\n");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => showToast("已复制页码回查清单")).catch(() => showToast("复制失败，请手动查看"));
          } else {
            showToast("当前浏览器不支持自动复制");
          }
        },
      }),
    ]);
    pageCard.appendChild(headerRow);
    pageCard.appendChild(el("p", { className: "helper-text", style: "margin:0;", text: "按 2023 版教材页码去重排序，点击题号可直接跳转重做。" }));

    for (const grp of pageGroups) {
      const row = el("div", { className: "page-index-row" }, [
        el("strong", { style: "font-family:var(--font-mono);font-size:13px;color:var(--accent);", text: `${grp.label}（${grp.items.length} 题）` }),
      ]);
      const chipWrap = el("div", { className: "page-chip-wrap" });
      for (const item of grp.items) {
        chipWrap.appendChild(
          el("button", {
            type: "button",
            className: "page-tag-btn",
            text: `${TYPE_SHORT[item.type]}#${item.num}`,
            onClick: () => jumpToQuestion(item.id, "practice"),
          })
        );
      }
      row.appendChild(chipWrap);
      pageCard.appendChild(row);
    }

    grid.appendChild(listWrap);
    grid.appendChild(pageCard);
    container.appendChild(grid);
  }

  /* -------------------- Mock Exam View -------------------- */

  function renderExamView(container) {
    if (state.exam.stage === "config") renderExamConfig(container);
    else if (state.exam.stage === "active") renderExamActive(container);
    else renderExamReport(container);
  }

  function renderExamConfig(container) {
    const cfg = state.exam.config;
    const card = el("section", { className: "card exam-config-card" });
    card.appendChild(el("h2", { text: "模拟自测组卷" }));
    card.appendChild(el("p", { className: "helper-text", style: "margin:0;", text: "答题期间不显示答案；交卷后自动生成总分、各题型正确率与错题复盘。参考分值：单选 1 分/题，多选 2 分/题（全对得分），判断 1 分/题。" }));

    const singleIn = el("input", { type: "number", className: "num-input", min: 0, max: BANK.meta.counts.single, value: cfg.single });
    const multiIn = el("input", { type: "number", className: "num-input", min: 0, max: BANK.meta.counts.multiple, value: cfg.multiple });
    const judgeIn = el("input", { type: "number", className: "num-input", min: 0, max: BANK.meta.counts.judge, value: cfg.judge });
    const minIn = el("input", { type: "number", className: "num-input", min: 1, max: 180, value: cfg.minutes });
    const timedChk = el("input", { type: "checkbox" });
    timedChk.checked = Boolean(cfg.timed);
    const shufOptChk = el("input", { type: "checkbox" });
    shufOptChk.checked = Boolean(cfg.shuffleOptions);

    const grid = el("div", { className: "config-grid" }, [
      el("label", { className: "config-field" }, [`单选题数量（最多 ${BANK.meta.counts.single}）`, singleIn]),
      el("label", { className: "config-field" }, [`多选题数量（最多 ${BANK.meta.counts.multiple}）`, multiIn]),
      el("label", { className: "config-field" }, [`判断题数量（最多 ${BANK.meta.counts.judge}）`, judgeIn]),
      el("label", { className: "config-field" }, ["考试时长（分钟）", minIn]),
    ]);
    card.appendChild(grid);

    const optsRow = el("div", { className: "btn-row" }, [
      el("label", { className: "switch-pill" }, [timedChk, "开启倒计时"]),
      el("label", { className: "switch-pill" }, [shufOptChk, "选项乱序"]),
    ]);
    card.appendChild(optsRow);

    card.appendChild(
      el("div", { className: "btn-row" }, [
        el("button", {
          type: "button",
          className: "btn btn-primary",
          text: "开始模拟自测",
          onClick: () => {
            const s = clampInt(singleIn.value, 0, BANK.meta.counts.single);
            const m = clampInt(multiIn.value, 0, BANK.meta.counts.multiple);
            const j = clampInt(judgeIn.value, 0, BANK.meta.counts.judge);
            const mins = clampInt(minIn.value, 1, 180);
            if (s + m + j === 0) {
              showToast("请至少选择 1 道题目");
              return;
            }
            cfg.single = s;
            cfg.multiple = m;
            cfg.judge = j;
            cfg.minutes = mins;
            cfg.timed = timedChk.checked;
            cfg.shuffleOptions = shufOptChk.checked;
            startExamFromConfig();
          },
        }),
        el("button", {
          type: "button",
          className: "btn",
          text: "全卷 440 题挑战",
          onClick: () => {
            singleIn.value = BANK.meta.counts.single;
            multiIn.value = BANK.meta.counts.multiple;
            judgeIn.value = BANK.meta.counts.judge;
            minIn.value = 120;
            showToast("已填入全卷题量，点击「开始模拟自测」即可开始");
          },
        }),
      ])
    );

    container.appendChild(card);

    if (state.examHistory.length > 0) {
      const histCard = el("section", { className: "card exam-config-card" });
      histCard.appendChild(el("h3", { style: "margin:0;font-family:var(--font-serif);", text: "最近自测记录" }));
      const tbody = el("tbody");
      for (const h of state.examHistory.slice(0, 10)) {
        tbody.appendChild(
          el("tr", {}, [
            el("td", { text: new Date(h.at).toLocaleString("zh-CN", { hour12: false }) }),
            el("td", { text: `${h.totalCount} 题` }),
            el("td", { text: `${h.earnedPoints} / ${h.totalPoints} 分` }),
            el("td", { text: `${h.accuracy}%` }),
            el("td", { text: formatDuration(h.elapsedSec) }),
          ])
        );
      }
      histCard.appendChild(
        el("table", { className: "history-table" }, [
          el("thead", {}, [el("tr", {}, [
            el("th", { text: "交卷时间" }),
            el("th", { text: "题量" }),
            el("th", { text: "得分" }),
            el("th", { text: "正确率" }),
            el("th", { text: "用时" }),
          ])]),
          tbody,
        ])
      );
      container.appendChild(histCard);
    }
  }

  function clampInt(val, min, max) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function startExamFromConfig(explicitIds = null) {
    clearExamTimer();
    let ids;
    if (Array.isArray(explicitIds) && explicitIds.length > 0) {
      ids = explicitIds.slice();
    } else {
      const sPool = shuffleArray(QUESTIONS.filter((q) => q.type === "single").map((q) => q.id)).slice(0, state.exam.config.single);
      const mPool = shuffleArray(QUESTIONS.filter((q) => q.type === "multiple").map((q) => q.id)).slice(0, state.exam.config.multiple);
      const jPool = shuffleArray(QUESTIONS.filter((q) => q.type === "judge").map((q) => q.id)).slice(0, state.exam.config.judge);
      ids = [...sPool, ...mPool, ...jPool];
    }

    state.exam.stage = "active";
    state.exam.ids = ids;
    state.exam.optOrderMap = new Map();
    state.exam.answers = new Map();
    state.exam.flagged = new Set();
    state.exam.currentIndex = 0;
    state.exam.startedAt = Date.now();
    state.exam.endedAt = 0;
    state.exam.report = null;
    state.exam.reviewFilter = "all";
    state.exam.remainingSec = state.exam.config.minutes * 60;

    if (state.exam.config.timed) {
      state.exam.timerHandle = setInterval(() => {
        if (state.exam.stage !== "active") {
          clearExamTimer();
          return;
        }
        state.exam.remainingSec -= 1;
        const timerEl = document.getElementById("examTimerBadge");
        if (timerEl) {
          timerEl.textContent = formatDuration(state.exam.remainingSec);
          timerEl.classList.toggle("urgent", state.exam.remainingSec <= 300);
        }
        if (state.exam.remainingSec <= 0) {
          clearExamTimer();
          showToast("时间到，已自动交卷");
          submitExam();
        }
      }, 1000);
    }

    renderCurrentView();
    renderSheet();
  }

  function clearExamTimer() {
    if (state.exam.timerHandle) {
      clearInterval(state.exam.timerHandle);
      state.exam.timerHandle = null;
    }
  }

  function countExamAnswered() {
    let n = 0;
    for (const id of state.exam.ids) {
      const a = state.exam.answers.get(id);
      if (a instanceof Set ? a.size > 0 : Boolean(a)) n += 1;
    }
    return n;
  }

  function renderExamActive(container) {
    const answered = countExamAnswered();
    const total = state.exam.ids.length;

    const bar = el("div", { className: "exam-bar" }, [
      el("div", { className: "toolbar-group" }, [
        el("strong", { text: `模拟自测进行中 · 已答 ${answered} / ${total}` }),
        state.exam.config.timed
          ? el("span", {
              id: "examTimerBadge",
              className: `exam-timer ${state.exam.remainingSec <= 300 ? "urgent" : ""}`,
              text: formatDuration(state.exam.remainingSec),
            })
          : el("span", { className: "mini-label", text: "不限时模式" }),
      ]),
      el("div", { className: "toolbar-group" }, [
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: "放弃返回",
          onClick: () => {
            clearExamTimer();
            state.exam.stage = "config";
            renderCurrentView();
            renderSheet();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-primary btn-sm",
          text: answered < total ? `交卷（未答 ${total - answered}）` : "交卷",
          onClick: () => submitExam(),
        }),
      ]),
    ]);
    container.appendChild(bar);

    const qid = state.exam.ids[state.exam.currentIndex];
    const q = QUESTION_MAP.get(qid);
    const curAns = state.exam.answers.get(qid);
    const card = el("article", { className: "card question-card" });
    card.appendChild(buildQuestionHeader(q, `第 ${state.exam.currentIndex + 1} / ${total} 题`, { showActions: false, examFlag: true }));
    card.appendChild(renderStemNode(q));
    if (q.sourceNote) {
      card.appendChild(el("div", { className: "source-note", text: `提示：${q.sourceNote}` }));
    }

    if (q.type === "judge") {
      const grid = el("div", { className: "judge-grid" });
      for (const val of ["√", "×"]) {
        grid.appendChild(
          el("button", {
            type: "button",
            className: `judge-btn ${curAns === val ? "selected" : ""}`,
            onClick: () => {
              state.exam.answers.set(q.id, val);
              renderCurrentView();
              renderSheet();
            },
          }, [el("span", { className: "judge-symbol", text: val }), el("span", { text: val === "√" ? "正确" : "错误" })])
        );
      }
      card.appendChild(grid);
    } else {
      const orderKeys = getOptionOrderFor(q.id, state.exam.config.shuffleOptions, state.exam.optOrderMap);
      const ordered = getOrderedOptions(q, orderKeys);
      const multiSet = curAns instanceof Set ? curAns : new Set();
      const list = el("div", { className: "options-list" });
      for (const item of ordered) {
        const selected = q.type === "single" ? curAns === item.origKey : multiSet.has(item.origKey);
        list.appendChild(
          el("button", {
            type: "button",
            className: `option-btn ${selected ? "selected" : ""}`,
            onClick: () => {
              if (q.type === "single") {
                state.exam.answers.set(q.id, item.origKey);
              } else {
                const next = new Set(multiSet);
                if (next.has(item.origKey)) next.delete(item.origKey);
                else next.add(item.origKey);
                state.exam.answers.set(q.id, next);
              }
              renderCurrentView();
              renderSheet();
            },
          }, [
            el("span", { className: "opt-key", text: item.displayKey }),
            el("span", { className: "opt-text", text: item.text }),
          ])
        );
      }
      card.appendChild(list);
    }

    card.appendChild(
      el("div", { className: "q-nav" }, [
        el("button", {
          type: "button",
          className: "btn",
          disabled: state.exam.currentIndex <= 0,
          text: "← 上一题",
          onClick: () => {
            state.exam.currentIndex -= 1;
            renderCurrentView();
            renderSheet();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-primary",
          text: state.exam.currentIndex >= total - 1 ? "交卷" : "下一题 →",
          onClick: () => {
            if (state.exam.currentIndex >= total - 1) submitExam();
            else {
              state.exam.currentIndex += 1;
              renderCurrentView();
              renderSheet();
            }
          },
        }),
      ])
    );

    container.appendChild(card);
  }

  function submitExam() {
    clearExamTimer();
    const endedAt = Date.now();
    const elapsedSec = Math.max(1, Math.round((endedAt - state.exam.startedAt) / 1000));
    const breakdown = {
      single: { total: 0, correct: 0, pts: 1 },
      multiple: { total: 0, correct: 0, pts: 2 },
      judge: { total: 0, correct: 0, pts: 1 },
    };

    const details = [];
    let earnedPoints = 0;
    let totalPoints = 0;
    let correctCount = 0;

    for (const qid of state.exam.ids) {
      const q = QUESTION_MAP.get(qid);
      const rawAns = state.exam.answers.get(qid);
      const val = rawAns instanceof Set ? Array.from(rawAns) : rawAns || "";
      const hasAns = Array.isArray(val) ? val.length > 0 : Boolean(val);
      const res = gradeQuestion(q, val);
      const isOk = hasAns && res.correct;
      const pts = breakdown[q.type].pts;
      breakdown[q.type].total += 1;
      totalPoints += pts;
      if (isOk) {
        breakdown[q.type].correct += 1;
        earnedPoints += pts;
        correctCount += 1;
      }
      details.push({ q, hasAns, result: res, isOk });
    }

    const accuracy = state.exam.ids.length ? Math.round((correctCount / state.exam.ids.length) * 100) : 0;
    const report = {
      at: endedAt,
      elapsedSec,
      totalCount: state.exam.ids.length,
      correctCount,
      accuracy,
      earnedPoints,
      totalPoints,
      breakdown,
      details,
    };

    state.exam.stage = "report";
    state.exam.endedAt = endedAt;
    state.exam.report = report;

    state.examHistory.unshift({
      at: report.at,
      totalCount: report.totalCount,
      correctCount: report.correctCount,
      accuracy: report.accuracy,
      earnedPoints: report.earnedPoints,
      totalPoints: report.totalPoints,
      elapsedSec: report.elapsedSec,
    });
    state.examHistory = state.examHistory.slice(0, 20);
    saveState();

    renderCurrentView();
    renderSheet();
  }

  function renderExamReport(container) {
    const r = state.exam.report;
    const wrongDetails = r.details.filter((d) => !d.isOk);

    const card = el("section", { className: "card exam-report-card" });
    card.appendChild(
      el("div", { className: "score-hero" }, [
        el("div", { className: "score-circle" }, [
          el("strong", { text: `${r.accuracy}%` }),
          el("span", { text: "正确率" }),
        ]),
        el("div", { className: "report-stats-grid" }, [
          reportBox("得分", `${r.earnedPoints} / ${r.totalPoints}`),
          reportBox("答对 / 总题", `${r.correctCount} / ${r.totalCount}`),
          reportBox("单选正确率", r.breakdown.single.total ? `${r.breakdown.single.correct}/${r.breakdown.single.total}` : "—"),
          reportBox("多选正确率", r.breakdown.multiple.total ? `${r.breakdown.multiple.correct}/${r.breakdown.multiple.total}` : "—"),
          reportBox("判断正确率", r.breakdown.judge.total ? `${r.breakdown.judge.correct}/${r.breakdown.judge.total}` : "—"),
          reportBox("用时", formatDuration(r.elapsedSec)),
        ]),
      ])
    );

    card.appendChild(
      el("div", { className: "btn-row" }, [
        el("button", {
          type: "button",
          className: "btn btn-danger",
          disabled: wrongDetails.length === 0,
          text: `一键将错题/未答加入错题本（${wrongDetails.length} 题）`,
          onClick: () => {
            for (const d of wrongDetails) {
              updateRecord(d.q.id, (rec) => ({
                ...rec,
                attempts: rec.attempts + 1,
                wrongCount: rec.wrongCount + 1,
                streak: 0,
                inWrongBook: true,
                reviewDue: true,
                mastery: 1,
                lastAnswer: d.result.userAnswer,
                lastCorrect: false,
              }));
            }
            updateStats();
            renderSheet();
            showToast(`已将 ${wrongDetails.length} 题加入错题本`);
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-amber",
          disabled: wrongDetails.length === 0,
          text: "重考错题",
          onClick: () => startExamFromConfig(wrongDetails.map((d) => d.q.id)),
        }),
        el("button", {
          type: "button",
          className: "btn btn-primary",
          text: "再考一套",
          onClick: () => {
            state.exam.stage = "config";
            renderCurrentView();
            renderSheet();
          },
        }),
      ])
    );

    card.appendChild(
      el("div", { className: "segmented", style: "align-self:flex-start;" }, [
        el("button", {
          type: "button",
          className: state.exam.reviewFilter === "all" ? "active" : "",
          text: `全部题目（${r.details.length}）`,
          onClick: () => {
            state.exam.reviewFilter = "all";
            renderCurrentView();
          },
        }),
        el("button", {
          type: "button",
          className: state.exam.reviewFilter === "wrong" ? "active" : "",
          text: `仅看错题与未答（${wrongDetails.length}）`,
          onClick: () => {
            state.exam.reviewFilter = "wrong";
            renderCurrentView();
          },
        }),
      ])
    );
    container.appendChild(card);

    const shown = state.exam.reviewFilter === "wrong" ? wrongDetails : r.details;
    const listWrap = el("div", { className: "scan-list" });
    for (let i = 0; i < shown.length; i += 1) {
      const d = shown[i];
      const item = el("article", { className: "card scan-item", id: `exam-review-${d.q.id}` });
      item.appendChild(buildQuestionHeader(d.q, d.isOk ? "✓ 正确" : d.hasAns ? "✕ 错误" : "未作答", { showActions: true }));
      item.appendChild(renderStemNode(d.q, { compact: true }));
      if (d.q.type === "judge") {
        item.appendChild(
          el("div", { className: "feedback-detail", style: "font-size:13.5px;" }, [
            el("strong", { style: "color:var(--green);", text: `正确答案：${d.q.answer}` }),
            el("span", { style: `color:${d.isOk ? "var(--green)" : "var(--red)"};`, text: `你的作答：${d.hasAns ? d.result.userAnswer : "未答"}` }),
          ])
        );
      } else {
        const orderKeys = getOptionOrderFor(d.q.id, state.exam.config.shuffleOptions, state.exam.optOrderMap);
        const ordered = getOrderedOptions(d.q, orderKeys);
        const optGrid = el("div", { className: "scan-options" });
        const ansSet = new Set(normalizeAnswerKeys(d.q.answer));
        for (const opt of ordered) {
          const isAns = ansSet.has(opt.origKey);
          const st = d.result.optionStates[opt.origKey];
          const extraStyle = !isAns && st === "wrong-selected" ? "background:var(--red-soft);color:var(--red);border:1px solid rgba(179,38,30,0.28);" : "";
          optGrid.appendChild(
            el("div", { className: `scan-opt ${isAns ? "is-answer" : ""}`, style: extraStyle }, [
              el("strong", { text: `${opt.displayKey}.` }),
              el("span", { text: opt.text }),
              opt.displayKey !== opt.origKey ? el("span", { className: "opt-tag opt-tag-orig", text: `原${opt.origKey}` }) : null,
            ])
          );
        }
        item.appendChild(optGrid);
        item.appendChild(
          el("div", { className: "feedback-detail", style: "font-size:13px;" }, [
            el("strong", { style: "color:var(--green);", text: `正确答案：${d.q.answer}` }),
            el("span", { style: `color:${d.isOk ? "var(--green)" : "var(--red)"};`, text: `你的作答：${d.hasAns ? d.result.userAnswer : "未答"}` }),
          ])
        );
      }
      listWrap.appendChild(item);
    }
    container.appendChild(listWrap);
  }

  function reportBox(label, value) {
    return el("div", { className: "report-stat-box" }, [
      el("span", { text: label }),
      el("strong", { text: value }),
    ]);
  }

  /* -------------------- Empty Filter State -------------------- */

  function buildEmptyFilterState() {
    return el("div", { className: "card empty-state" }, [
      el("h3", { text: "没有符合当前筛选条件的题目" }),
      el("p", { text: "可以尝试清空搜索词、切换状态或重置页码分段。" }),
      el("button", {
        type: "button",
        className: "btn btn-primary",
        text: "重置所有筛选",
        onClick: () => resetFilters(),
      }),
    ]);
  }

  /* -------------------- Answer Sheet Sidebar -------------------- */

  const subjectiveHost = {
    getSettings: () => state.subjectiveSettings,
    setSettings: (next) => {
      state.subjectiveSettings = next;
      saveState();
    },
    getProgress: (tid) => state.subjectiveProgress[tid] || null,
    getAllProgress: () => state.subjectiveProgress,
    setProgress: (tid, nextRec) => {
      state.subjectiveProgress[tid] = nextRec;
      saveState();
    },
    onProgressChange: () => {
      updateStats();
    },
    rerender: () => {
      renderCurrentView();
      renderSheet();
    },
    toast: (msg) => showToast(msg),
    closeMobileSheet: () => closeMobileSheet(),
  };

  function renderSheet() {
    const body = $("sheetBody");
    clearEl(body);

    if (state.mode === "subjective" && window.MAOGAI_SUBJECTIVE_UI) {
      window.MAOGAI_SUBJECTIVE_UI.renderSheet(body, $("sheetTitle"), subjectiveHost);
      return;
    }

    if (state.mode === "exam" && (state.exam.stage === "active" || state.exam.stage === "report")) {
      $("sheetTitle").textContent = state.exam.stage === "active" ? "本卷答题卡" : "成绩答题卡";
      const grid = el("div", { className: "sheet-grid" });
      for (let i = 0; i < state.exam.ids.length; i += 1) {
        const qid = state.exam.ids[i];
        const q = QUESTION_MAP.get(qid);
        const cls = ["sheet-cell"];
        if (state.exam.stage === "active") {
          const ans = state.exam.answers.get(qid);
          const hasAns = ans instanceof Set ? ans.size > 0 : Boolean(ans);
          if (hasAns) cls.push("is-answered");
          if (i === state.exam.currentIndex) cls.push("is-current");
          if (state.exam.flagged.has(qid)) cls.push("has-star");
        } else {
          const detail = state.exam.report?.details[i];
          if (detail) cls.push(detail.isOk ? "is-correct" : "is-wrong");
        }
        grid.appendChild(
          el("button", {
            type: "button",
            className: cls.join(" "),
            title: `${TYPE_SHORT[q.type]}#${q.num}`,
            text: String(i + 1),
            onClick: () => {
              if (state.exam.stage === "active") {
                state.exam.currentIndex = i;
                renderCurrentView();
                renderSheet();
              } else {
                const target = document.getElementById(`exam-review-${qid}`);
                if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
              }
              closeMobileSheet();
            },
          })
        );
      }
      body.appendChild(el("div", {}, [
        el("div", { className: "sheet-group-title" }, [el("span", { text: `试卷题目` }), el("span", { text: `${state.exam.ids.length} 题` })]),
        grid,
      ]));
      return;
    }

    const isChapterScoped = state.filters.chapter !== "all" && CHAPTER_MAP.has(String(state.filters.chapter)) && (state.mode === "practice" || state.mode === "recite") && !state.customQueue;
    const activeChapter = isChapterScoped ? CHAPTER_MAP.get(String(state.filters.chapter)) : null;
    $("sheetTitle").textContent = activeChapter ? `${activeChapter.name} · 答题卡` : "全题库答题卡";
    const activeSet = new Set(state.queueIds);
    const currentId = state.queueIds[state.currentIndex] || null;
    const sheetPool = activeChapter ? QUESTIONS.filter((q) => q.chapterIndex === activeChapter.index) : QUESTIONS;

    for (const type of TYPE_ORDER) {
      const qs = sheetPool.filter((q) => q.type === type);
      if (qs.length === 0) continue;
      const doneCount = qs.filter((q) => getRecord(q.id).attempts > 0).length;
      const groupWrap = el("div");
      groupWrap.appendChild(
        el("div", { className: "sheet-group-title" }, [
          el("span", { text: TYPE_LABELS[type] }),
          el("span", { text: `${doneCount} / ${qs.length}` }),
        ])
      );
      const grid = el("div", { className: "sheet-grid" });
      for (const q of qs) {
        const rec = getRecord(q.id);
        const cls = ["sheet-cell"];
        if (rec.inWrongBook) cls.push("is-wrong");
        else if (rec.reviewDue) cls.push("is-review");
        else if (rec.lastCorrect === true || rec.mastery >= 3) cls.push("is-correct");

        if (q.id === currentId && (state.mode === "practice" || state.mode === "recite")) cls.push("is-current");
        if (rec.bookmarked) cls.push("has-star");
        if (!activeSet.has(q.id) && (state.mode === "practice" || state.mode === "recite")) cls.push("is-dimmed");

        grid.appendChild(
          el("button", {
            type: "button",
            className: cls.join(" "),
            title: `${TYPE_SHORT[q.type]}#${q.num}${q.page ? `（${q.page}）` : ""}`,
            text: String(q.num),
            onClick: () => {
              const targetMode = state.mode === "recite" ? "recite" : "practice";
              jumpToQuestion(q.id, targetMode);
              closeMobileSheet();
            },
          })
        );
      }
      groupWrap.appendChild(grid);
      body.appendChild(groupWrap);
    }
  }

  /* -------------------- Navigation Helpers -------------------- */

  function setMode(mode) {
    clearTimeout(state.autoNextTimer);
    if (mode !== "exam") clearExamTimer();
    state.mode = mode;

    for (const btn of document.querySelectorAll(".mode-tab")) {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    }

    const showFilter = mode === "practice" || mode === "recite";
    $("filterPanel").classList.toggle("hidden", !showFilter);

    saveState();
    rebuildQueue({ preserveCurrentId: true });
    renderCurrentView();
    renderSheet();
  }

  function startCustomQueue(label, ids, mode, reciteSub = null) {
    state.customQueue = { label, ids };
    state.sessionGraded.clear();
    state.sessionMultiDraft.clear();
    state.flashRevealed.clear();
    if (reciteSub) state.settings.reciteSubMode = reciteSub;
    state.currentIndex = 0;
    setMode(mode);
    rebuildQueue({ preserveCurrentId: false });
    renderCurrentView();
    renderSheet();
    showToast(`已进入：${label}`);
  }

  function jumpToQuestion(qid, mode = "practice") {
    if (!QUESTION_MAP.has(qid)) return;
    if (state.mode !== mode) {
      state.mode = mode;
      for (const btn of document.querySelectorAll(".mode-tab")) {
        const isActive = btn.dataset.mode === mode;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      }
      $("filterPanel").classList.toggle("hidden", mode !== "practice" && mode !== "recite");
    }

    let idx = state.queueIds.indexOf(qid);
    if (idx === -1) {
      state.customQueue = null;
      resetFiltersStateOnly();
      syncFilterControlsFromState();
      rebuildQueue({ preserveCurrentId: false });
      idx = state.queueIds.indexOf(qid);
      showToast("已自动重置筛选以定位该题");
    }
    state.currentIndex = Math.max(0, idx);
    saveState();
    renderCurrentView();
    renderSheet();
    if (state.mode === "recite" && state.settings.reciteSubMode === "scan" && state.settings.scanViewMode === "list") {
      const node = document.querySelector(`[data-qid="${qid}"]`);
      if (node) node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function moveQuestion(delta) {
    clearTimeout(state.autoNextTimer);
    if (state.queueIds.length === 0) return;
    const next = state.currentIndex + delta;
    if (next < 0 || next >= state.queueIds.length) return;
    state.currentIndex = next;
    saveState();
    renderCurrentView();
    renderSheet();
  }

  function toggleBookmark(qid) {
    const rec = updateRecord(qid, (r) => ({ ...r, bookmarked: !r.bookmarked }));
    updateStats();
    renderSheet();
    renderCurrentView();
    showToast(rec.bookmarked ? "已收藏本题" : "已取消收藏");
  }

  function resetFiltersStateOnly() {
    state.filters = {
      chapter: "all",
      type: "all",
      status: "all",
      pagePreset: "all",
      pageMin: null,
      pageMax: null,
      keyword: "",
    };
  }

  function resetFilters() {
    state.customQueue = null;
    resetFiltersStateOnly();
    syncFilterControlsFromState();
    rebuildQueue({ preserveCurrentId: false });
    renderCurrentView();
    renderSheet();
  }

  function syncFilterControlsFromState() {
    populateChapterFilter();
    for (const c of document.querySelectorAll("#typeFilterGroup .chip")) {
      c.classList.toggle("active", c.dataset.type === state.filters.type);
    }
    for (const c of document.querySelectorAll("#pagePresetGroup .chip")) {
      c.classList.toggle("active", c.dataset.range === state.filters.pagePreset);
    }
    const chSel = $("chapterFilter");
    if (chSel) chSel.value = String(state.filters.chapter || "all");
    $("statusFilter").value = state.filters.status;
    $("searchInput").value = state.filters.keyword;
    $("pageMinInput").value = state.filters.pageMin ?? "";
    $("pageMaxInput").value = state.filters.pageMax ?? "";
  }

  function renderCurrentView() {
    populateChapterFilter();
    const container = $("viewContainer");
    clearEl(container);
    if (state.mode === "chapters") renderChaptersView(container);
    else if (state.mode === "practice") renderPracticeView(container);
    else if (state.mode === "recite") renderReciteView(container);
    else if (state.mode === "wrong") renderWrongView(container);
    else if (state.mode === "subjective" && window.MAOGAI_SUBJECTIVE_UI) {
      window.MAOGAI_SUBJECTIVE_UI.render(container, subjectiveHost);
    } else renderExamView(container);
  }

  /* -------------------- Modals & Drawer -------------------- */

  function openModal(id) {
    $(id).classList.remove("hidden");
  }

  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function closeAllModals() {
    closeModal("settingsModal");
    closeModal("shortcutModal");
  }

  function closeMobileSheet() {
    $("sheetSidebar").classList.remove("drawer-open");
    $("sidebarBackdrop").classList.remove("open");
  }

  function bindEvents() {
    // Mode tabs
    for (const tab of document.querySelectorAll(".mode-tab")) {
      tab.addEventListener("click", () => setMode(tab.dataset.mode));
    }

    // Topbar actions
    $("themeToggleBtn").addEventListener("click", () => {
      state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
      applyTheme();
      saveState();
    });

    $("sheetToggleBtn").addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        const open = $("sheetSidebar").classList.toggle("drawer-open");
        $("sidebarBackdrop").classList.toggle("open", open);
      } else {
        document.querySelector(".workspace").classList.toggle("sheet-collapsed");
      }
    });
    $("sheetCloseBtn").addEventListener("click", closeMobileSheet);
    $("sidebarBackdrop").addEventListener("click", closeMobileSheet);

    $("shortcutBtn").addEventListener("click", () => openModal("shortcutModal"));
    $("settingsBtn").addEventListener("click", () => {
      syncSettingsModal();
      openModal("settingsModal");
    });

    for (const btn of document.querySelectorAll("[data-close-modal]")) {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    }
    for (const ov of document.querySelectorAll(".modal-overlay")) {
      ov.addEventListener("click", (e) => {
        if (e.target === ov) ov.classList.add("hidden");
      });
    }

    // Settings modal inputs
    $("optShuffleQuestions").addEventListener("change", (e) => {
      state.settings.shuffleQuestions = e.target.checked;
      saveState();
      rebuildQueue({ preserveCurrentId: true, forceReshuffle: true });
      renderCurrentView();
      renderSheet();
    });
    $("optShuffleOptions").addEventListener("change", (e) => {
      state.settings.shuffleOptions = e.target.checked;
      state.optOrderMap.clear();
      saveState();
      renderCurrentView();
    });
    $("optAutoNext").addEventListener("change", (e) => {
      state.settings.autoNextOnCorrect = e.target.checked;
      saveState();
    });
    $("optWrongRemoveRule").addEventListener("change", (e) => {
      state.settings.wrongRemoveRule = e.target.value;
      saveState();
    });

    $("exportDataBtn").addEventListener("click", () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        source: BANK.meta.sourceFile,
        settings: state.settings,
        progress: state.progress,
        subjectiveProgress: state.subjectiveProgress,
        subjectiveSettings: state.subjectiveSettings,
        examHistory: state.examHistory,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `maogai-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("已导出进度 JSON 文件");
    });

    $("importDataInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (!parsed || typeof parsed !== "object" || typeof parsed.progress !== "object") {
            throw new Error("invalid schema");
          }
          state.progress = parsed.progress;
          if (parsed.subjectiveProgress && typeof parsed.subjectiveProgress === "object") {
            state.subjectiveProgress = parsed.subjectiveProgress;
          }
          if (parsed.subjectiveSettings && typeof parsed.subjectiveSettings === "object") {
            state.subjectiveSettings = parsed.subjectiveSettings;
          }
          if (parsed.settings && typeof parsed.settings === "object") {
            state.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
          }
          if (Array.isArray(parsed.examHistory)) {
            state.examHistory = parsed.examHistory.slice(0, 20);
          }
          applyTheme();
          saveState();
          updateStats();
          rebuildQueue({ preserveCurrentId: true });
          renderCurrentView();
          renderSheet();
          showToast("进度恢复成功");
        } catch {
          showToast("导入失败：JSON 文件格式不正确");
        }
      };
      reader.readAsText(file, "utf-8");
      e.target.value = "";
    });

    $("resetProgressBtn").addEventListener("click", () => {
      const btn = $("resetProgressBtn");
      if (!state.resetConfirmArmed) {
        state.resetConfirmArmed = true;
        btn.textContent = "再次点击确认清空全部记录";
        clearTimeout(state.resetConfirmTimer);
        state.resetConfirmTimer = setTimeout(() => {
          state.resetConfirmArmed = false;
          btn.textContent = "重置全部学习记录";
        }, 4500);
        return;
      }
      clearTimeout(state.resetConfirmTimer);
      state.resetConfirmArmed = false;
      btn.textContent = "重置全部学习记录";
      state.progress = {};
      state.subjectiveProgress = {};
      state.subjectiveSettings = {};
      state.examHistory = [];
      state.sessionGraded.clear();
      state.sessionMultiDraft.clear();
      state.flashRevealed.clear();
      state.customQueue = null;
      saveState();
      updateStats();
      rebuildQueue({ preserveCurrentId: false });
      renderCurrentView();
      renderSheet();
      closeModal("settingsModal");
      showToast("已清空全部学习记录");
    });

    // Filters
    const backBtn = $("backToChaptersBtn");
    if (backBtn) {
      backBtn.addEventListener("click", () => setMode("chapters"));
    }
    const chSel = $("chapterFilter");
    if (chSel) {
      chSel.addEventListener("change", (e) => {
        state.customQueue = null;
        state.filters.chapter = e.target.value;
        rebuildQueue({ preserveCurrentId: false });
        renderCurrentView();
        renderSheet();
      });
    }

    for (const chip of document.querySelectorAll("#typeFilterGroup .chip")) {
      chip.addEventListener("click", () => {
        state.customQueue = null;
        state.filters.type = chip.dataset.type;
        syncFilterControlsFromState();
        rebuildQueue({ preserveCurrentId: false });
        renderCurrentView();
        renderSheet();
      });
    }

    $("statusFilter").addEventListener("change", (e) => {
      state.customQueue = null;
      state.filters.status = e.target.value;
      rebuildQueue({ preserveCurrentId: false });
      renderCurrentView();
      renderSheet();
    });

    let searchTimer = null;
    $("searchInput").addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.customQueue = null;
        state.filters.keyword = e.target.value;
        rebuildQueue({ preserveCurrentId: false });
        renderCurrentView();
        renderSheet();
      }, 150);
    });

    for (const chip of document.querySelectorAll("#pagePresetGroup .chip")) {
      chip.addEventListener("click", () => {
        state.customQueue = null;
        state.filters.pagePreset = chip.dataset.range;
        state.filters.pageMin = null;
        state.filters.pageMax = null;
        syncFilterControlsFromState();
        rebuildQueue({ preserveCurrentId: false });
        renderCurrentView();
        renderSheet();
      });
    }

    const onCustomPageChange = () => {
      state.customQueue = null;
      const minV = $("pageMinInput").value.trim();
      const maxV = $("pageMaxInput").value.trim();
      state.filters.pageMin = minV ? parseInt(minV, 10) : null;
      state.filters.pageMax = maxV ? parseInt(maxV, 10) : null;
      if (state.filters.pageMin !== null || state.filters.pageMax !== null) {
        state.filters.pagePreset = "all";
      }
      syncFilterControlsFromState();
      rebuildQueue({ preserveCurrentId: false });
      renderCurrentView();
      renderSheet();
    };
    $("pageMinInput").addEventListener("input", onCustomPageChange);
    $("pageMaxInput").addEventListener("input", onCustomPageChange);

    $("resetFiltersBtn").addEventListener("click", resetFilters);

    // Global keyboard shortcuts
    window.addEventListener("keydown", handleKeyDown);
  }

  function syncSettingsModal() {
    $("optShuffleQuestions").checked = Boolean(state.settings.shuffleQuestions);
    $("optShuffleOptions").checked = Boolean(state.settings.shuffleOptions);
    $("optAutoNext").checked = Boolean(state.settings.autoNextOnCorrect);
    $("optWrongRemoveRule").value = state.settings.wrongRemoveRule;
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      closeAllModals();
      closeMobileSheet();
      return;
    }

    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
      return;
    }
    if (!$("settingsModal").classList.contains("hidden") || !$("shortcutModal").classList.contains("hidden")) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const k = e.key.toLowerCase();
    if (k === "?" || (e.shiftKey && k === "/")) {
      e.preventDefault();
      openModal("shortcutModal");
      return;
    }

    // Active Exam shortcuts
    if (state.mode === "exam" && state.exam.stage === "active") {
      const qid = state.exam.ids[state.exam.currentIndex];
      const q = QUESTION_MAP.get(qid);
      if (!q) return;
      if (e.key === "ArrowLeft" && state.exam.currentIndex > 0) {
        e.preventDefault();
        state.exam.currentIndex -= 1;
        renderCurrentView();
        renderSheet();
      } else if (e.key === "ArrowRight" && state.exam.currentIndex < state.exam.ids.length - 1) {
        e.preventDefault();
        state.exam.currentIndex += 1;
        renderCurrentView();
        renderSheet();
      } else if (k === "s") {
        e.preventDefault();
        if (state.exam.flagged.has(q.id)) state.exam.flagged.delete(q.id);
        else state.exam.flagged.add(q.id);
        renderCurrentView();
        renderSheet();
      } else {
        handleExamChoiceKey(q, k, e);
      }
      return;
    }

    if (state.mode === "subjective" && window.MAOGAI_SUBJECTIVE_UI) {
      window.MAOGAI_SUBJECTIVE_UI.handleKeyDown(e, subjectiveHost);
      return;
    }

    if (state.mode !== "practice" && state.mode !== "recite") return;
    if (state.queueIds.length === 0) return;

    const qid = state.queueIds[state.currentIndex];
    const q = QUESTION_MAP.get(qid);
    if (!q) return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveQuestion(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      moveQuestion(1);
    } else if (k === "s") {
      e.preventDefault();
      toggleBookmark(qid);
    } else if (e.key === " " && state.mode === "recite" && state.settings.reciteSubMode === "flashcard") {
      e.preventDefault();
      if (state.flashRevealed.has(qid)) state.flashRevealed.delete(qid);
      else state.flashRevealed.add(qid);
      renderCurrentView();
    } else if (state.mode === "practice") {
      const graded = state.sessionGraded.get(qid);
      if (e.key === "Enter") {
        e.preventDefault();
        if (graded) {
          moveQuestion(1);
        } else if (q.type === "multiple") {
          const draft = state.sessionMultiDraft.get(qid);
          if (draft && draft.size > 0) submitPracticeAnswer(q, Array.from(draft));
        }
        return;
      }
      if (!graded) {
        handlePracticeChoiceKey(q, k, e);
      }
    }
  }

  function mapKeyToIndex(k) {
    const map = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : -1;
  }

  function handlePracticeChoiceKey(q, k, e) {
    if (q.type === "judge") {
      if (k === "1" || k === "t") {
        e.preventDefault();
        submitPracticeAnswer(q, "√");
      } else if (k === "2" || k === "f") {
        e.preventDefault();
        submitPracticeAnswer(q, "×");
      }
      return;
    }
    const idx = mapKeyToIndex(k);
    if (idx < 0) return;
    const orderKeys = getOptionOrderFor(q.id, state.settings.shuffleOptions, state.optOrderMap);
    const ordered = getOrderedOptions(q, orderKeys);
    if (idx >= ordered.length) return;
    e.preventDefault();
    const target = ordered[idx];
    if (q.type === "single") submitPracticeAnswer(q, target.origKey);
    else toggleMultiDraft(q.id, target.origKey);
  }

  function handleExamChoiceKey(q, k, e) {
    if (q.type === "judge") {
      if (k === "1" || k === "t") {
        e.preventDefault();
        state.exam.answers.set(q.id, "√");
        renderCurrentView();
        renderSheet();
      } else if (k === "2" || k === "f") {
        e.preventDefault();
        state.exam.answers.set(q.id, "×");
        renderCurrentView();
        renderSheet();
      }
      return;
    }
    const idx = mapKeyToIndex(k);
    if (idx < 0) return;
    const orderKeys = getOptionOrderFor(q.id, state.exam.config.shuffleOptions, state.exam.optOrderMap);
    const ordered = getOrderedOptions(q, orderKeys);
    if (idx >= ordered.length) return;
    e.preventDefault();
    const target = ordered[idx];
    if (q.type === "single") {
      state.exam.answers.set(q.id, target.origKey);
    } else {
      const cur = state.exam.answers.get(q.id);
      const next = cur instanceof Set ? new Set(cur) : new Set();
      if (next.has(target.origKey)) next.delete(target.origKey);
      else next.add(target.origKey);
      state.exam.answers.set(q.id, next);
    }
    renderCurrentView();
    renderSheet();
  }

  /* -------------------- Init -------------------- */

  function init() {
    $("brandSub").textContent = `${BANK.meta.edition}配套题库 · 单选 ${BANK.meta.counts.single} / 多选 ${BANK.meta.counts.multiple} / 判断 ${BANK.meta.counts.judge} · 共 ${BANK.meta.total} 题`;
    applyTheme();
    syncFilterControlsFromState();
    bindEvents();

    // Restore active mode and last viewed question
    for (const tab of document.querySelectorAll(".mode-tab")) {
      const isActive = tab.dataset.mode === state.mode;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    }
    $("filterPanel").classList.toggle("hidden", state.mode !== "practice" && state.mode !== "recite");

    rebuildQueue({ preserveCurrentId: false });
    const lastId = persisted?.lastState?.currentId;
    if (lastId) {
      const idx = state.queueIds.indexOf(lastId);
      if (idx >= 0) state.currentIndex = idx;
    }

    updateStats();
    renderCurrentView();
    renderSheet();
  }

  init();
})();
