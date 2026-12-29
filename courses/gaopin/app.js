/* 高频电子线路期末快速复习站 — 全部前端交互逻辑
 * 零外网依赖；支持局域网 /api/state 多端同步 + localStorage 离线兜底
 */
(() => {
  "use strict";

  const STORAGE_KEY = "hf_review_state_v1";
  const THEME_KEY = "hf_review_theme_v1";
  const STUDY = window.STUDY_CONTENT;

  let DATA = null; // Loaded from data/questions.json
  let serverSyncAvailable = false;
  let saveTimer = null;

  // Persistent state
  let state = {
    masteredSyllabus: [], // [1, 2, ...]
    wrongIds: [],         // ["q_001", ...]
    doneMap: {},          // { "q_001": { choice: "A", ok: true } }
    bookmarkedImgs: [],   // ["assets/hf_doc_imgs/hf_page_01.png", ...]
    examHistory: []       // [{ time, score, total, mcqOk, tfOk }]
  };

  // Quiz runtime state
  let quizMode = "practice"; // practice | memorize | wrong | exam
  let quizList = [];
  let quizIndex = 0;
  let memorizeReveal = false;

  // Exam runtime state
  let examChoices = {}; // { qid: choice }
  let examSubmitted = false;
  let examStartTs = 0;
  let examTimerHandle = null;

  // Gallery runtime state
  let galleryKey = "hf_doc_imgs";
  let galleryIdx = 0;

  // Lightbox runtime state
  let lbItems = []; // [{ src, caption }]
  let lbIdx = 0;
  let lbRotate = 0;
  let lbZoom = 1;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 2000);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return state;
    return {
      masteredSyllabus: Array.isArray(raw.masteredSyllabus) ? raw.masteredSyllabus : [],
      wrongIds: Array.isArray(raw.wrongIds) ? raw.wrongIds : [],
      doneMap: raw.doneMap && typeof raw.doneMap === "object" ? raw.doneMap : {},
      bookmarkedImgs: Array.isArray(raw.bookmarkedImgs) ? raw.bookmarkedImgs : [],
      examHistory: Array.isArray(raw.examHistory) ? raw.examHistory.slice(0, 20) : []
    };
  }

  async function loadState() {
    // Load localStorage first as fallback
    try {
      const local = localStorage.getItem(STORAGE_KEY);
      if (local) state = normalizeState(JSON.parse(local));
    } catch (_) {}

    // Try server sync
    if (location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          serverSyncAvailable = true;
          const serverData = await res.json();
          if (serverData && Object.keys(serverData).length > 0) {
            state = normalizeState(serverData);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
          }
          $("#sync-status").textContent = "局域网同步已连接 · 进度实时保存";
          return;
        }
      } catch (_) {}
    }
    $("#sync-status").textContent = "本地浏览器保存 · 仅使用当前课程资料";
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    updateTopStats();
    if (!serverSyncAvailable) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await fetch("/api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state)
        });
      } catch (_) {}
    }, 250);
  }

  function updateTopStats() {
    const m = state.masteredSyllabus.length;
    const totalS = STUDY.syllabus.length;
    $("#top-mastered").textContent = `${m}/${totalS}`;
    $("#top-wrong").textContent = `${state.wrongIds.length}`;
    const wb = $("#wrong-count-badge");
    if (wb) wb.textContent = `${state.wrongIds.length}`;
    const bc = $("#bm-count");
    if (bc) bc.textContent = `${state.bookmarkedImgs.length}`;
    const pct = totalS ? Math.round((m / totalS) * 100) : 0;
    $("#syllabus-progress-text").textContent = `${m} / ${totalS}（${pct}%）`;
    $("#syllabus-progress-bar").style.width = `${pct}%`;
  }

  /* ================= THEME ================= */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.setAttribute("data-theme", "dark");
      $("#btn-theme").textContent = "☀️";
    }
    $("#btn-theme").addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem(THEME_KEY, "light");
        $("#btn-theme").textContent = "🌙";
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem(THEME_KEY, "dark");
        $("#btn-theme").textContent = "☀️";
      }
    });
  }

  /* ================= EXPORT / IMPORT ================= */
  function initImportExport() {
    $("#btn-export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `高频复习进度_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("已导出复习进度 JSON");
    });
    $("#input-import").addEventListener("change", (ev) => {
      const file = ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = normalizeState(JSON.parse(reader.result));
          saveState();
          renderSyllabus();
          rebuildQuizList(true);
          renderGallery();
          renderExamHistory();
          showToast("进度导入成功");
        } catch (err) {
          showToast("导入失败：JSON 格式不正确");
        }
      };
      reader.readAsText(file, "utf-8");
      ev.target.value = "";
    });
  }

  /* ================= TABS ================= */
  function initTabs() {
    $$(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        $$(".nav-tab").forEach((b) => b.classList.toggle("active", b === btn));
        $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    $$("#problems-subtabs .subtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = btn.dataset.sub;
        $$("#problems-subtabs .subtab").forEach((b) => b.classList.toggle("active", b === btn));
        $$("#tab-problems .sub-panel").forEach((p) => p.classList.toggle("active", p.id === `sub-${sub}`));
      });
    });
  }

  /* ================= LIGHTBOX ================= */
  function openLightbox(items, startIdx = 0) {
    lbItems = items.map((it) => (typeof it === "string" ? { src: it, caption: "" } : it));
    lbIdx = Math.max(0, Math.min(startIdx, lbItems.length - 1));
    lbRotate = 0;
    lbZoom = 1;
    updateLightbox();
    $("#lightbox").classList.remove("hidden");
  }

  function updateLightbox() {
    const it = lbItems[lbIdx];
    if (!it) return;
    const img = $("#lb-img");
    img.src = it.src;
    img.style.transform = `rotate(${lbRotate}deg) scale(${lbZoom})`;
    $("#lb-caption").textContent = it.caption
      ? `${it.caption} (${lbIdx + 1}/${lbItems.length})`
      : `图片 ${lbIdx + 1} / ${lbItems.length}`;
    $("#lb-prev").disabled = lbItems.length <= 1;
    $("#lb-next").disabled = lbItems.length <= 1;
  }

  function initLightbox() {
    $("#lb-close").addEventListener("click", () => $("#lightbox").classList.add("hidden"));
    $("#lb-body").addEventListener("click", (e) => {
      if (e.target === $("#lb-body")) $("#lightbox").classList.add("hidden");
    });
    $("#lb-rotate").addEventListener("click", () => {
      lbRotate = (lbRotate + 90) % 360;
      updateLightbox();
    });
    $("#lb-zoom-in").addEventListener("click", () => {
      lbZoom = Math.min(3.5, +(lbZoom + 0.35).toFixed(2));
      updateLightbox();
    });
    $("#lb-zoom-out").addEventListener("click", () => {
      lbZoom = Math.max(0.5, +(lbZoom - 0.35).toFixed(2));
      updateLightbox();
    });
    $("#lb-prev").addEventListener("click", () => {
      lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length;
      lbRotate = 0; lbZoom = 1;
      updateLightbox();
    });
    $("#lb-next").addEventListener("click", () => {
      lbIdx = (lbIdx + 1) % lbItems.length;
      lbRotate = 0; lbZoom = 1;
      updateLightbox();
    });
  }

  /* ================= TAB 1: SYLLABUS ================= */
  let syllabusChFilter = "all";

  function renderExamScoreGrid() {
    const grid = $("#exam-score-grid");
    grid.innerHTML = STUDY.examInfo.items.map((it) => `
      <div class="score-box">
        <div class="s-top">
          <span class="s-label">${escapeHtml(it.label)}</span>
          <span class="s-num">${it.score} 分</span>
        </div>
        <div class="s-detail">${escapeHtml(it.detail)}</div>
      </div>
    `).join("");
  }

  function renderSyllabus() {
    const list = $("#syllabus-list");
    const items = STUDY.syllabus.filter((s) => syllabusChFilter === "all" || s.chapter === syllabusChFilter);
    list.innerHTML = items.map((s) => {
      const mastered = state.masteredSyllabus.includes(s.id);
      return `
        <article class="study-card ${mastered ? "mastered" : ""}" data-sid="${s.id}">
          <div class="study-card-head">
            <div class="study-title-wrap">
              <span class="idx-badge">${s.id}</span>
              <span class="study-title">${escapeHtml(s.title)}</span>
            </div>
            <div class="study-tags">
              <span class="tag tag-blue">${escapeHtml(s.chapterName)}</span>
              <span class="tag tag-warn">${escapeHtml(s.typeTag)}</span>
              <button class="master-toggle ${mastered ? "checked" : ""}" data-master="${s.id}" type="button">
                ${mastered ? "✓ 已掌握" : "标记掌握"}
              </button>
            </div>
          </div>
          <div class="study-card-body">
            <div class="formula-banner">${escapeHtml(s.keyFormula)}</div>
            <ul class="bullet-list">
              ${s.points.map((p) => `<li>${p}</li>`).join("")}
            </ul>
            ${s.svg ? `<div class="diagram-wrap">${s.svg}</div>` : ""}
            ${s.tips ? `<div class="tip-box"><strong>考场提示：</strong>${s.tips}</div>` : ""}
          </div>
        </article>
      `;
    }).join("");

    // Bind events
    $$("#syllabus-list .study-card-head").forEach((head) => {
      head.addEventListener("click", (e) => {
        if (e.target.closest("[data-master]")) return;
        head.closest(".study-card").classList.toggle("open");
      });
    });
    $$("#syllabus-list [data-master]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.master);
        const idx = state.masteredSyllabus.indexOf(id);
        if (idx >= 0) state.masteredSyllabus.splice(idx, 1);
        else state.masteredSyllabus.push(id);
        saveState();
        const card = btn.closest(".study-card");
        const isM = idx < 0;
        card.classList.toggle("mastered", isM);
        btn.classList.toggle("checked", isM);
        btn.textContent = isM ? "✓ 已掌握" : "标记掌握";
      });
    });
  }

  function initSyllabus() {
    renderExamScoreGrid();
    renderSyllabus();
    $("#btn-view-syllabus-img").addEventListener("click", () => {
      openLightbox([{ src: "assets/exam_syllabus.png", caption: "信工高频考纲 15 条重点与分值原图" }], 0);
    });
    $$("#syllabus-ch-filter .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        syllabusChFilter = btn.dataset.ch;
        $$("#syllabus-ch-filter .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderSyllabus();
      });
    });
    $("#btn-expand-all").addEventListener("click", () => {
      $$("#syllabus-list .study-card").forEach((c) => c.classList.add("open"));
    });
    $("#btn-collapse-all").addEventListener("click", () => {
      $$("#syllabus-list .study-card").forEach((c) => c.classList.remove("open"));
    });
  }

  /* ================= TAB 2: QUIZ ================= */
  function startExamTimer() {
    clearInterval(examTimerHandle);
    examStartTs = Date.now();
    const tick = () => {
      const sec = Math.floor((Date.now() - examStartTs) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      $("#exam-timer").textContent = `${m}:${s}`;
    };
    tick();
    examTimerHandle = setInterval(tick, 1000);
  }

  function stopExamTimer() {
    clearInterval(examTimerHandle);
    examTimerHandle = null;
  }

  function generateExamSet() {
    const allMcq = DATA.objective.filter((q) => q.type === "mcq");
    const allTf = DATA.objective.filter((q) => q.type === "tf");
    const pickMcq = shuffleArray(allMcq).slice(0, 15);
    const pickTf = shuffleArray(allTf).slice(0, 10);
    quizList = [...pickMcq, ...pickTf];
    quizIndex = 0;
    examChoices = {};
    examSubmitted = false;
    $("#exam-result-card").classList.add("hidden");
    $("#exam-banner").classList.remove("hidden");
    $("#exam-answered").textContent = "0";
    startExamTimer();
    renderQuiz();
  }

  function rebuildQuizList(keepIdx = false) {
    if (!DATA) return;
    if (quizMode === "exam") {
      if (!quizList.length) generateExamSet();
      else renderQuiz();
      return;
    }

    stopExamTimer();
    $("#exam-banner").classList.add("hidden");
    $("#exam-result-card").classList.add("hidden");

    const ch = $("#filter-chapter").value;
    const tp = $("#filter-type").value;
    const src = $("#filter-source").value;
    const kw = $("#filter-search").value.trim().toLowerCase();

    let pool = DATA.objective.slice();
    if (quizMode === "wrong") {
      const ws = new Set(state.wrongIds);
      pool = pool.filter((q) => ws.has(q.id));
    }
    if (ch !== "all") pool = pool.filter((q) => q.chapter === ch);
    if (tp === "mcq") pool = pool.filter((q) => q.type === "mcq");
    else if (tp === "tf") pool = pool.filter((q) => q.type === "tf");
    else if (tp === "img") pool = pool.filter((q) => q.images && q.images.length > 0);
    if (src !== "all") pool = pool.filter((q) => q.source === src);
    if (kw) {
      pool = pool.filter((q) =>
        q.stem.toLowerCase().includes(kw) ||
        q.options.some((o) => o.toLowerCase().includes(kw))
      );
    }

    quizList = pool;
    if (!keepIdx) quizIndex = 0;
    if (quizIndex >= quizList.length) quizIndex = Math.max(0, quizList.length - 1);
    memorizeReveal = quizMode === "memorize";
    renderQuiz();
  }

  function getOptionKey(q, idx) {
    if (q.type === "tf") return idx === 0 ? "对" : "错";
    return ["A", "B", "C", "D"][idx];
  }

  function handleOptionPick(q, key) {
    if (quizMode === "memorize") return;
    if (quizMode === "exam") {
      if (examSubmitted) return;
      examChoices[q.id] = key;
      $("#exam-answered").textContent = String(Object.keys(examChoices).length);
      renderQuiz();
      return;
    }

    const ok = key === q.answer;
    state.doneMap[q.id] = { choice: key, ok };
    if (!ok) {
      if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
    }
    saveState();
    renderQuiz();
  }

  function renderQuiz() {
    const card = $("#quiz-card");
    const posEl = $("#quiz-pos");
    const prevBtn = $("#btn-prev-q");
    const nextBtn = $("#btn-next-q");

    if (!quizList.length) {
      const msg = quizMode === "wrong"
        ? "错题本目前是空的，太棒了！去做几道题检验一下吧。"
        : "没有符合当前筛选条件的题目。";
      card.innerHTML = `<div class="empty-state">${msg}</div>`;
      posEl.textContent = "0 / 0";
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      $("#answer-sheet").innerHTML = "";
      $("#sheet-summary").textContent = "0 题";
      $("#sheet-stats").innerHTML = "";
      return;
    }

    const q = quizList[quizIndex];
    const chLabel = DATA.meta.chapters[q.chapter] || q.chapter;
    const isWrong = state.wrongIds.includes(q.id);
    const done = quizMode === "exam" ? null : state.doneMap[q.id];
    const examPick = quizMode === "exam" ? examChoices[q.id] : null;
    const showAnswer = (quizMode === "memorize" && memorizeReveal) ||
      (quizMode !== "exam" && quizMode !== "memorize" && !!done) ||
      (quizMode === "exam" && examSubmitted);

    const imgsHtml = (q.images && q.images.length)
      ? `<div class="q-images">${q.images.map((src, i) => `<img src="${src}" data-qimg="${i}" alt="题目配图 ${i + 1}" />`).join("")}</div>`
      : "";

    const optsHtml = q.options.map((optText, idx) => {
      const key = getOptionKey(q, idx);
      const cls = ["opt-btn"];
      if (quizMode === "exam" && !examSubmitted && examPick === key) cls.push("selected");
      if (showAnswer) {
        if (key === q.answer) cls.push("correct");
        else if ((quizMode === "exam" && examPick === key) || (done && done.choice === key)) cls.push("wrong");
      }
      const label = q.type === "tf" ? (idx === 0 ? "√" : "×") : key;
      const bodyText = q.type === "tf" ? optText : (optText === key ? `选项 ${key}（见图）` : optText);
      return `
        <button class="${cls.join(" ")}" data-opt="${key}" ${quizMode === "memorize" ? "disabled" : ""}>
          <span class="opt-letter">${label}</span>
          <span>${escapeHtml(bodyText)}</span>
        </button>
      `;
    }).join("");

    let feedbackHtml = "";
    if (quizMode === "memorize") {
      feedbackHtml = `
        <div class="q-feedback info">
          <span>${memorizeReveal ? `参考答案：<strong>${q.answer}</strong>` : "答案已隐藏（点击下方或按空格显示）"}</span>
          <button class="btn btn-sm btn-outline" id="btn-toggle-mem">${memorizeReveal ? "隐藏答案" : "显示答案"}</button>
        </div>`;
    } else if (quizMode === "exam" && examSubmitted) {
      const ok = examPick === q.answer;
      feedbackHtml = `
        <div class="q-feedback ${ok ? "ok" : "bad"}">
          <span>${ok ? "✓ 回答正确" : `✕ 答错了 · 你的选择：${examPick || "未答"} · 正确答案：${q.answer}`}</span>
        </div>`;
    } else if (done) {
      feedbackHtml = `
        <div class="q-feedback ${done.ok ? "ok" : "bad"}">
          <span>${done.ok ? `✓ 回答正确（${q.answer}）` : `✕ 回答错误 · 你的选择：${done.choice} · 正确答案：${q.answer}`}</span>
          <div>
            ${isWrong ? `<button class="btn btn-sm btn-outline" id="btn-rm-wrong">移出错题本</button>` : `<button class="btn btn-sm btn-ghost" id="btn-add-wrong">加入错题本</button>`}
            <button class="btn btn-sm btn-ghost" id="btn-retry-q">重做本题</button>
          </div>
        </div>`;
    }

    card.innerHTML = `
      <div class="q-meta">
        <div class="q-meta-left">
          <span class="tag tag-blue">${escapeHtml(chLabel)}</span>
          <span class="tag">${q.type === "mcq" ? "单选题" : "判断题"}</span>
          <span class="tag">${escapeHtml(q.section)}</span>
          <span class="tag">${escapeHtml(q.source)}</span>
        </div>
        ${isWrong && quizMode !== "exam" ? `<span class="tag tag-warn">错题本中</span>` : ""}
      </div>
      <p class="q-stem">${quizIndex + 1}. ${escapeHtml(q.stem)}</p>
      ${imgsHtml}
      <div class="options-list">${optsHtml}</div>
      ${feedbackHtml}
    `;

    // Bind option clicks
    $$("#quiz-card .opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleOptionPick(q, btn.dataset.opt));
    });
    // Bind image lightbox
    $$("#quiz-card [data-qimg]").forEach((imgEl) => {
      imgEl.addEventListener("click", () => {
        openLightbox(q.images.map((s, i) => ({ src: s, caption: `题目配图 ${i + 1}` })), Number(imgEl.dataset.qimg));
      });
    });
    const memBtn = $("#btn-toggle-mem");
    if (memBtn) memBtn.addEventListener("click", () => { memorizeReveal = !memorizeReveal; renderQuiz(); });
    const rmWrongBtn = $("#btn-rm-wrong");
    if (rmWrongBtn) rmWrongBtn.addEventListener("click", () => {
      state.wrongIds = state.wrongIds.filter((id) => id !== q.id);
      saveState();
      if (quizMode === "wrong") rebuildQuizList(true);
      else renderQuiz();
      showToast("已移出错题本");
    });
    const addWrongBtn = $("#btn-add-wrong");
    if (addWrongBtn) addWrongBtn.addEventListener("click", () => {
      if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
      saveState();
      renderQuiz();
      showToast("已加入错题本");
    });
    const retryBtn = $("#btn-retry-q");
    if (retryBtn) retryBtn.addEventListener("click", () => {
      delete state.doneMap[q.id];
      saveState();
      renderQuiz();
    });

    posEl.textContent = `${quizIndex + 1} / ${quizList.length}`;
    prevBtn.disabled = quizIndex <= 0;
    nextBtn.disabled = quizIndex >= quizList.length - 1;

    renderAnswerSheet();
  }

  function renderAnswerSheet() {
    const sheet = $("#answer-sheet");
    $("#sheet-summary").textContent = `${quizList.length} 题`;
    let okCnt = 0, badCnt = 0;
    const html = quizList.map((q, idx) => {
      const cls = ["sheet-dot"];
      if (idx === quizIndex) cls.push("current");
      if (quizMode === "exam") {
        const pick = examChoices[q.id];
        if (examSubmitted) {
          if (pick === q.answer) { cls.push("ok"); okCnt++; }
          else { cls.push("bad"); badCnt++; }
        } else if (pick) {
          cls.push("picked");
        }
      } else {
        const d = state.doneMap[q.id];
        if (d) {
          if (d.ok) { cls.push("ok"); okCnt++; }
          else { cls.push("bad"); badCnt++; }
        }
      }
      return `<button class="${cls.join(" ")}" data-goto="${idx}">${idx + 1}</button>`;
    }).join("");
    sheet.innerHTML = html;
    $("#sheet-stats").innerHTML = `<span>对 ${okCnt}</span><span>错 ${badCnt}</span><span>未答 ${quizList.length - okCnt - badCnt}</span>`;
    $$("#answer-sheet .sheet-dot").forEach((b) => {
      b.addEventListener("click", () => {
        quizIndex = Number(b.dataset.goto);
        renderQuiz();
      });
    });
  }

  function submitExam() {
    if (examSubmitted || quizMode !== "exam") return;
    stopExamTimer();
    examSubmitted = true;
    let mcqOk = 0, tfOk = 0, score = 0;
    quizList.forEach((q) => {
      const pick = examChoices[q.id];
      const ok = pick === q.answer;
      if (ok) {
        if (q.type === "mcq") { mcqOk++; score += 2; }
        else { tfOk++; score += 1; }
      } else {
        if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
      }
    });
    const elapsed = $("#exam-timer").textContent;
    state.examHistory.unshift({
      time: new Date().toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
      score,
      total: 40,
      mcqOk,
      tfOk,
      elapsed
    });
    state.examHistory = state.examHistory.slice(0, 10);
    saveState();

    const rc = $("#exam-result-card");
    rc.innerHTML = `
      <div>
        <div class="muted">本次客观题模拟成绩（错题已自动加入错题本）</div>
        <div class="exam-score-big">${score} / 40 分</div>
        <div class="muted">单选对 ${mcqOk}/15（${mcqOk * 2}分） · 判断对 ${tfOk}/10（${tfOk}分） · 用时 ${elapsed}</div>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-outline" id="btn-review-wrong">去刷错题本</button>
        <button class="btn btn-primary" id="btn-exam-again">再测一套</button>
      </div>
    `;
    rc.classList.remove("hidden");
    $("#btn-review-wrong").addEventListener("click", () => switchQuizMode("wrong"));
    $("#btn-exam-again").addEventListener("click", generateExamSet);
    renderExamHistory();
    renderQuiz();
  }

  function renderExamHistory() {
    const card = $("#exam-history-card");
    const ul = $("#exam-history-list");
    if (!state.examHistory.length) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    ul.innerHTML = state.examHistory.map((h) => `
      <li>
        <span>${escapeHtml(h.time)}</span>
        <strong>${h.score}/${h.total} 分</strong>
      </li>
    `).join("");
  }

  function switchQuizMode(mode) {
    quizMode = mode;
    $$(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    $("#quiz-filters").classList.toggle("hidden", mode === "exam");
    if (mode === "exam") {
      quizList = [];
      generateExamSet();
    } else {
      rebuildQuizList(false);
    }
  }

  function initQuiz() {
    $$(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchQuizMode(btn.dataset.mode));
    });
    ["#filter-chapter", "#filter-type", "#filter-source"].forEach((sel) => {
      $(sel).addEventListener("change", () => rebuildQuizList(false));
    });
    $("#filter-search").addEventListener("input", () => rebuildQuizList(false));
    $("#btn-shuffle").addEventListener("click", () => {
      quizList = shuffleArray(quizList);
      quizIndex = 0;
      renderQuiz();
      showToast("已随机打乱当前题目");
    });
    $("#btn-reset-done").addEventListener("click", () => {
      if (!confirm("确定清空当前已作答记录吗？（不会清空错题本和考纲进度）")) return;
      state.doneMap = {};
      saveState();
      renderQuiz();
      showToast("已清空作答记录");
    });
    $("#btn-prev-q").addEventListener("click", () => {
      if (quizIndex > 0) { quizIndex--; renderQuiz(); }
    });
    $("#btn-next-q").addEventListener("click", () => {
      if (quizIndex < quizList.length - 1) { quizIndex++; renderQuiz(); }
    });
    $("#btn-submit-exam").addEventListener("click", submitExam);
    $("#btn-new-exam").addEventListener("click", generateExamSet);

    renderExamHistory();
    rebuildQuizList(false);
  }

  /* ================= TAB 3: PROBLEMS & CALCULATORS ================= */
  function renderRetestExam() {
    const rx = STUDY.retestExamA;
    if (!rx) return;
    const wrap = $("#sub-retest");
    const pagesHtml = rx.pages.map((p, idx) => `
      <div class="retest-page-tile" data-rxpage="${idx}" title="${escapeHtml(p.label)}">
        <img src="${p.src}" loading="lazy" alt="${escapeHtml(p.label)}" />
        <span>${escapeHtml(p.label)}</span>
      </div>
    `).join("");

    const mcqRows = rx.mcq.map((m) => `
      <tr>
        <td style="text-align:center;">${m.no}</td>
        <td>${escapeHtml(m.stem)}</td>
        <td class="ans-cell">${escapeHtml(m.ans)}</td>
        <td><strong>${escapeHtml(m.text)}</strong></td>
        <td class="${m.note.includes("⚠") ? "note-bad" : "muted"}">${escapeHtml(m.note)}</td>
      </tr>
    `).join("");

    const tfRows = rx.tf.map((t) => `
      <tr>
        <td style="text-align:center;">${t.no}</td>
        <td>${escapeHtml(t.stem)}</td>
        <td class="ans-cell ${t.ans === "对" ? "ans-ok" : "ans-bad"}">${escapeHtml(t.ans)}</td>
        <td class="muted">${escapeHtml(t.note)}</td>
      </tr>
    `).join("");

    const qaCards = rx.qa.map((q) => `
      <div style="border-top:1px solid var(--border);padding:12px 0;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
          <span class="idx-badge">${q.no}</span>
          <strong>${escapeHtml(q.title)}</strong>
          <span class="tag tag-blue">${escapeHtml(q.syllabusRef)}</span>
        </div>
        <p style="margin:6px 0 0 38px;font-size:0.93rem;">${q.answer}</p>
        ${q.pitfall ? `<div class="pitfall-box" style="margin-left:38px;">${q.pitfall}</div>` : ""}
      </div>
    `).join("");

    const compCards = rx.comprehensive.map((c) => `
      <div style="border-top:1px solid var(--border);padding:12px 0;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
          <span class="idx-badge">${c.no}</span>
          <strong>${escapeHtml(c.title)}</strong>
          <span class="tag tag-warn">${escapeHtml(c.syllabusRef)}</span>
        </div>
        <ul class="bullet-list" style="margin-left:22px;">
          ${c.steps.map((s) => `<li>${s}</li>`).join("")}
        </ul>
        ${c.pitfall ? `<div class="pitfall-box" style="margin-left:38px;">${c.pitfall}</div>` : ""}
      </div>
    `).join("");

    wrap.innerHTML = `
      <div class="hero-card">
        <div class="hero-head">
          <div>
            <h2>${escapeHtml(rx.title)}</h2>
            <p class="muted">${escapeHtml(rx.warning)}</p>
          </div>
          <button class="btn btn-outline btn-sm" id="btn-rx-view-all">查看大图翻页</button>
        </div>
        <div class="retest-strip">${pagesHtml}</div>
      </div>

      <div class="card-stack">
        <article class="study-card open">
          <div class="study-card-head">
            <div class="study-title-wrap"><span class="idx-badge">一</span><span class="study-title">单项选择题 15 题纠偏速查表（30 分）</span></div>
            <span class="tag tag-warn">已标出卷面错题</span>
          </div>
          <div class="study-card-body">
            <div class="table-wrap">
              <table>
                <thead><tr><th>题号</th><th>题干摘要</th><th>答案</th><th>正确选项内容（背这个）</th><th>原卷备注</th></tr></thead>
                <tbody>${mcqRows}</tbody>
              </table>
            </div>
          </div>
        </article>

        <article class="study-card open">
          <div class="study-card-head">
            <div class="study-title-wrap"><span class="idx-badge">二</span><span class="study-title">判断题 15 题纠偏速查表（15 分）</span></div>
            <span class="tag tag-blue">15/15 题库原话</span>
          </div>
          <div class="study-card-body">
            <div class="table-wrap">
              <table>
                <thead><tr><th>题号</th><th>题干</th><th>答案</th><th>核心简析</th></tr></thead>
                <tbody>${tfRows}</tbody>
              </table>
            </div>
          </div>
        </article>

        <article class="study-card open">
          <div class="study-card-head">
            <div class="study-title-wrap"><span class="idx-badge">三</span><span class="study-title">问答与画图题 5 题完整标准答案（25 分）</span></div>
            <span class="tag tag-warn">含三-3重点纠偏</span>
          </div>
          <div class="study-card-body">${qaCards}</div>
        </article>

        <article class="study-card open">
          <div class="study-card-head">
            <div class="study-title-wrap"><span class="idx-badge">四</span><span class="study-title">综合计算与电路分析 3 题纠偏精解（30 分）</span></div>
            <span class="tag tag-warn">含四-1/四-2纠偏</span>
          </div>
          <div class="study-card-body">${compCards}</div>
        </article>
      </div>
    `;

    $$("#sub-retest .study-card-head").forEach((h) => {
      h.addEventListener("click", () => h.closest(".study-card").classList.toggle("open"));
    });
    const openRxLb = (i) => openLightbox(rx.pages.map((p) => ({ src: p.src, caption: p.label })), i);
    $("#btn-rx-view-all").addEventListener("click", () => openRxLb(0));
    $$("#sub-retest [data-rxpage]").forEach((tile) => {
      tile.addEventListener("click", () => openRxLb(Number(tile.dataset.rxpage)));
    });
  }

  function renderHandwrittenNotes() {
    const notes = STUDY.handwrittenNotes || [];
    const wrap = $("#sub-notes");
    wrap.innerHTML = notes.map((n, idx) => `
      <article class="paper-card">
        <div class="paper-grid">
          <div class="paper-photo-box">
            <img src="${n.img}" loading="lazy" alt="${escapeHtml(n.title)}" data-note-idx="${idx}" />
            <p class="muted" style="text-align:center;margin:6px 0 0;">点击放大/旋转查看清晰手写原图</p>
          </div>
          <div class="paper-content">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="tag tag-blue">${escapeHtml(n.syllabusRef)}</span>
              <span class="tag tag-green">精选必看</span>
            </div>
            <h3>${escapeHtml(n.title)}</h3>
            <ul class="bullet-list" style="margin-top:8px;">
              ${n.highlights.map((h) => `<li>${h}</li>`).join("")}
            </ul>
          </div>
        </div>
      </article>
    `).join("");

    $$("#sub-notes [data-note-idx]").forEach((img) => {
      img.addEventListener("click", () => {
        openLightbox(notes.map((n) => ({ src: n.img, caption: n.title })), Number(img.dataset.noteIdx));
      });
    });
  }

  function renderPaperProblems() {
    const wrap = $("#sub-paper");
    wrap.innerHTML = STUDY.paperProblems.map((p, idx) => `
      <article class="paper-card">
        <div class="paper-grid">
          <div class="paper-photo-box">
            <img src="${p.img}" alt="${escapeHtml(p.title)}" data-paper-idx="${idx}" />
            <p class="muted" style="text-align:center;margin:6px 0 0;">点击图片可放大与旋转</p>
          </div>
          <div class="paper-content">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="tag tag-blue">${escapeHtml(p.badge)}</span>
              <span class="tag tag-warn">${escapeHtml(p.scoreTag)}</span>
            </div>
            <h3>${escapeHtml(p.title)}</h3>
            <p class="muted" style="margin:0 0 10px;">${escapeHtml(p.summary)}</p>
            <button class="btn btn-sm btn-primary" data-toggle-paper="${p.id}">展开标准答题解析</button>
            <div class="paper-analysis hidden" id="pa-${p.id}" style="margin-top:12px;">
              <ul class="bullet-list">
                ${p.analysis.map((line) => `<li>${line}</li>`).join("")}
              </ul>
            </div>
          </div>
        </div>
      </article>
    `).join("");

    $$("#sub-paper [data-toggle-paper]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const box = $(`#pa-${btn.dataset.togglePaper}`);
        const hidden = box.classList.toggle("hidden");
        btn.textContent = hidden ? "展开标准答题解析" : "收起解析";
      });
    });
    $$("#sub-paper [data-paper-idx]").forEach((img) => {
      img.addEventListener("click", () => {
        openLightbox(STUDY.paperProblems.map((p) => ({ src: p.img, caption: p.title })), Number(img.dataset.paperIdx));
      });
    });
  }

  function renderCalcTemplates() {
    const wrap = $("#sub-calc");
    wrap.innerHTML = STUDY.calcTemplates.map((c) => `
      <article class="study-card open" style="margin-bottom:14px;">
        <div class="study-card-head">
          <div class="study-title-wrap">
            <span class="idx-badge">算</span>
            <span class="study-title">${escapeHtml(c.title)}</span>
          </div>
          <span class="tag tag-warn">10 分母题</span>
        </div>
        <div class="study-card-body">
          <p style="margin:0 0 10px;"><strong>题目：</strong>${escapeHtml(c.problem)}</p>
          <button class="btn btn-sm btn-outline" data-toggle-calc="${c.id}">收起/展开步骤</button>
          <div id="cs-steps-${c.id}" style="margin-top:10px;">
            <ul class="bullet-list">
              ${c.steps.map((s) => `<li>${s}</li>`).join("")}
            </ul>
          </div>
          ${c.calculator === "tank" ? buildTankCalculatorHtml() : ""}
          ${c.calculator === "pa" ? buildPaCalculatorHtml() : ""}
        </div>
      </article>
    `).join("");

    $$("#sub-calc .study-card-head").forEach((h) => {
      h.addEventListener("click", () => h.closest(".study-card").classList.toggle("open"));
    });
    $$("#sub-calc [data-toggle-calc]").forEach((b) => {
      b.addEventListener("click", () => $(`#cs-steps-${b.dataset.toggleCalc}`).classList.toggle("hidden"));
    });

    bindTankCalculator();
    bindPaCalculator();
  }

  function buildTankCalculatorHtml() {
    return `
      <div class="calc-box">
        <h4>🧮 并联谐振回路 即时验算器</h4>
        <div class="calc-inputs">
          <label class="calc-field">L (μH)<input id="t-L" type="number" step="any" value="180" /></label>
          <label class="calc-field">C (pF)<input id="t-C" type="number" step="any" value="140" /></label>
          <label class="calc-field">线圈损耗 r (Ω)<input id="t-r" type="number" step="any" value="10" /></label>
          <label class="calc-field">Rₛ (kΩ)<input id="t-Rs" type="number" step="any" value="10" /></label>
          <label class="calc-field">p₁<input id="t-p1" type="number" step="any" value="0.5" /></label>
          <label class="calc-field">Rₗ (kΩ)<input id="t-RL" type="number" step="any" value="5" /></label>
          <label class="calc-field">p₂<input id="t-p2" type="number" step="any" value="0.2" /></label>
        </div>
        <div class="calc-out" id="t-out"></div>
      </div>`;
  }

  function bindTankCalculator() {
    const update = () => {
      const L = Number($("#t-L").value) * 1e-6;
      const C = Number($("#t-C").value) * 1e-12;
      const r = Number($("#t-r").value);
      const Rs = Number($("#t-Rs").value) * 1e3;
      const p1 = Number($("#t-p1").value);
      const RL = Number($("#t-RL").value) * 1e3;
      const p2 = Number($("#t-p2").value);
      if (!(L > 0 && C > 0 && r > 0 && Rs > 0 && RL > 0)) {
        $("#t-out").innerHTML = `<span class="muted">请输入大于 0 的参数</span>`;
        return;
      }
      const w0 = 1 / Math.sqrt(L * C);
      const f0 = w0 / (2 * Math.PI);
      const Q0 = (w0 * L) / r;
      const Rp = Q0 * w0 * L;
      const gSum = 1 / Rp + (p1 * p1) / Rs + (p2 * p2) / RL;
      const QL = 1 / (w0 * L * gSum);
      const B = f0 / QL;
      $("#t-out").innerHTML = `
        <div class="calc-chip">f₀ = <strong>${(f0 / 1e6).toFixed(4)} MHz</strong></div>
        <div class="calc-chip">Q₀ = <strong>${Q0.toFixed(2)}</strong></div>
        <div class="calc-chip">Rₚ = <strong>${(Rp / 1e3).toFixed(2)} kΩ</strong></div>
        <div class="calc-chip">Q_L = <strong>${QL.toFixed(2)}</strong></div>
        <div class="calc-chip">B₀.₇ = <strong>${(B / 1e3).toFixed(2)} kHz</strong></div>
      `;
    };
    ["#t-L", "#t-C", "#t-r", "#t-Rs", "#t-p1", "#t-RL", "#t-p2"].forEach((s) => $(s).addEventListener("input", update));
    update();
  }

  function buildPaCalculatorHtml() {
    return `
      <div class="calc-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <h4 style="margin:0;">🧮 高频功放导通角与电流分解 验算器</h4>
          <button class="btn btn-sm btn-outline" id="btn-pa-preset-retest" type="button">填入重修真卷四-2数据</button>
        </div>
        <div class="calc-inputs">
          <label class="calc-field">g_c (A/V)<input id="pa-gc" type="number" step="any" value="0.4" /></label>
          <label class="calc-field">U_BZ (V)<input id="pa-ubz" type="number" step="any" value="0.6" /></label>
          <label class="calc-field">V_BB (V, 反偏为负)<input id="pa-vbb" type="number" step="any" value="-1.4" /></label>
          <label class="calc-field">U_bm (V)<input id="pa-ubm" type="number" step="any" value="4.0" /></label>
          <label class="calc-field">V_CC (V)<input id="pa-vcc" type="number" step="any" value="12" /></label>
          <label class="calc-field">ξ (利用系数)<input id="pa-xi" type="number" step="any" value="0.9" /></label>
        </div>
        <div class="calc-out" id="pa-out"></div>
      </div>`;
  }

  function bindPaCalculator() {
    const update = () => {
      const gc = Number($("#pa-gc").value);
      const ubz = Number($("#pa-ubz").value);
      const vbb = Number($("#pa-vbb").value);
      const ubm = Number($("#pa-ubm").value);
      const vcc = Number($("#pa-vcc").value);
      const xi = Number($("#pa-xi").value);
      if (!(ubm > 0 && gc > 0)) {
        $("#pa-out").innerHTML = `<span class="muted">请输入有效的 g_c 和 U_bm</span>`;
        return;
      }
      const cosT = (ubz - vbb) / ubm;
      if (cosT >= 1) {
        $("#pa-out").innerHTML = `<span class="muted">晶体管全程截止（cosθ = ${cosT.toFixed(3)} ≥ 1）</span>`;
        return;
      }
      let theta = Math.PI;
      let a0 = 0.5, a1 = 0.5;
      if (cosT > -1) {
        theta = Math.acos(cosT);
        const denom = Math.PI * (1 - cosT);
        a0 = (Math.sin(theta) - theta * cosT) / denom;
        a1 = (theta - Math.sin(theta) * cosT) / denom;
      }
      const deg = (theta * 180) / Math.PI;
      const icmax = gc * (ubm + vbb - ubz);
      const Ic0 = icmax * a0;
      const Icm1 = icmax * a1;
      const g1 = a1 / a0;
      const Po = 0.5 * Icm1 * xi * vcc;
      const PD = vcc * Ic0;
      const eta = PD > 0 ? (Po / PD) * 100 : 0;
      $("#pa-out").innerHTML = `
        <div class="calc-chip">θ = <strong>${deg.toFixed(1)}°</strong></div>
        <div class="calc-chip">i_cmax = <strong>${icmax.toFixed(3)} A</strong></div>
        <div class="calc-chip">α₀ = <strong>${a0.toFixed(3)}</strong></div>
        <div class="calc-chip">α₁ = <strong>${a1.toFixed(3)}</strong></div>
        <div class="calc-chip">I_c0 = <strong>${Ic0.toFixed(3)} A</strong></div>
        <div class="calc-chip">I_cm1 = <strong>${Icm1.toFixed(3)} A</strong></div>
        <div class="calc-chip">P_o = <strong>${Po.toFixed(2)} W</strong></div>
        <div class="calc-chip">η_c = <strong>${eta.toFixed(1)}%</strong></div>
      `;
    };
    ["#pa-gc", "#pa-ubz", "#pa-vbb", "#pa-ubm", "#pa-vcc", "#pa-xi"].forEach((s) => $(s).addEventListener("input", update));
    const presetBtn = $("#btn-pa-preset-retest");
    if (presetBtn) {
      presetBtn.addEventListener("click", () => {
        $("#pa-gc").value = "1";
        $("#pa-ubz").value = "0.6";
        $("#pa-vbb").value = "0.3";
        $("#pa-ubm").value = "0.9";
        $("#pa-vcc").value = "12";
        $("#pa-xi").value = "0.9";
        update();
        showToast("已填入重修真卷 A 四-2 数据（θ≈70.5°, i_c1m≈0.263A）");
      });
    }
    update();
  }

  let shortChFilter = "all";
  function renderShortText() {
    if (!DATA) return;
    const kw = $("#short-search").value.trim().toLowerCase();
    const items = DATA.short_questions.filter((s) => {
      if (shortChFilter !== "all" && s.chapter !== shortChFilter) return false;
      if (kw && !s.stem.toLowerCase().includes(kw) && !s.answer.toLowerCase().includes(kw)) return false;
      return true;
    });
    const list = $("#short-text-list");
    if (!items.length) {
      list.innerHTML = `<div class="empty-state">没有匹配的简答/填空题</div>`;
      return;
    }
    list.innerHTML = items.map((s, idx) => `
      <article class="study-card">
        <div class="study-card-head">
          <div class="study-title-wrap">
            <span class="idx-badge">${idx + 1}</span>
            <span class="study-title">${escapeHtml(s.stem)}</span>
          </div>
          <span class="tag tag-blue">${escapeHtml(DATA.meta.chapters[s.chapter] || s.chapter)}</span>
        </div>
        <div class="study-card-body">
          <div class="formula-banner" style="font-family:inherit;font-weight:500;"><strong>参考答案：</strong>${escapeHtml(s.answer)}</div>
        </div>
      </article>
    `).join("");
    $$("#short-text-list .study-card-head").forEach((h) => {
      h.addEventListener("click", () => h.closest(".study-card").classList.toggle("open"));
    });
  }

  function renderShortImages() {
    if (!DATA) return;
    const imgs = DATA.galleries.short_answers || [];
    $("#short-img-grid").innerHTML = imgs.map((src, i) => `
      <div class="img-tile" data-simg="${i}">
        <img src="${src}" loading="lazy" alt="简答题图 ${i + 1}" />
        <div class="img-tile-cap">简答题原图 #${i + 1}</div>
      </div>
    `).join("");
    $$("#short-img-grid .img-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        openLightbox(imgs.map((s, i) => ({ src: s, caption: `高频电子线路简答题原图 #${i + 1}` })), Number(tile.dataset.simg));
      });
    });
  }

  function initProblems() {
    renderRetestExam();
    renderHandwrittenNotes();
    renderPaperProblems();
    renderCalcTemplates();
    renderShortText();
    renderShortImages();
    $$("#short-ch-filter .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        shortChFilter = btn.dataset.ch;
        $$("#short-ch-filter .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderShortText();
      });
    });
    $("#short-search").addEventListener("input", renderShortText);
  }

  /* ================= TAB 4: CHEAT SHEET ================= */
  let csFilter = "all";
  function renderCheatSheet() {
    const items = STUDY.cheatSheets.filter((c) => csFilter === "all" || c.chapter === csFilter);
    $("#cheatsheet-list").innerHTML = items.map((c) => `
      <div class="cs-card">
        <h3>${escapeHtml(c.title)}</h3>
        <div class="table-wrap">
          <table>
            <thead><tr>${c.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
            <tbody>
              ${c.rows.map((r) => `<tr>${r.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `).join("");
  }

  function initCheatSheet() {
    renderCheatSheet();
    $$("#cs-ch-filter .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        csFilter = btn.dataset.ch;
        $$("#cs-ch-filter .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderCheatSheet();
      });
    });
  }

  /* ================= TAB 5: GALLERY ================= */
  function getGalleryList() {
    if (!DATA) return [];
    if (galleryKey === "bookmarked") return state.bookmarkedImgs.slice();
    return DATA.galleries[galleryKey] || [];
  }

  function renderGallery() {
    const list = getGalleryList();
    const viewer = $("#gallery-viewer");
    const thumbs = $("#gallery-thumbs");
    if (!list.length) {
      viewer.classList.add("hidden");
      thumbs.innerHTML = `<div class="empty-state">${galleryKey === "bookmarked" ? "还没有收藏任何图片，浏览时点击“☆ 收藏”即可加入。" : "暂无图片"}</div>`;
      $("#gallery-pager-info").textContent = "0 张";
      return;
    }
    viewer.classList.remove("hidden");
    if (galleryIdx >= list.length) galleryIdx = list.length - 1;
    if (galleryIdx < 0) galleryIdx = 0;

    const src = list[galleryIdx];
    $("#g-img").src = src;
    $("#g-page-input").value = String(galleryIdx + 1);
    $("#g-page-input").max = String(list.length);
    $("#g-total").textContent = `/ ${list.length} 张`;
    $("#gallery-pager-info").textContent = `当前第 ${galleryIdx + 1} / ${list.length} 张`;

    const isBm = state.bookmarkedImgs.includes(src);
    $("#g-bookmark").textContent = isBm ? "★ 已收藏" : "☆ 收藏";
    $("#g-prev").disabled = galleryIdx <= 0;
    $("#g-next").disabled = galleryIdx >= list.length - 1;

    thumbs.innerHTML = list.map((s, i) => `
      <img src="${s}" loading="lazy" class="thumb-item ${i === galleryIdx ? "active" : ""}" data-tidx="${i}" alt="缩略图 ${i + 1}" />
    `).join("");
    $$("#gallery-thumbs .thumb-item").forEach((el) => {
      el.addEventListener("click", () => {
        galleryIdx = Number(el.dataset.tidx);
        renderGallery();
      });
    });
    const activeThumb = thumbs.querySelector(".thumb-item.active");
    if (activeThumb) activeThumb.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function initGallery() {
    $$("#gallery-source-tabs .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        galleryKey = btn.dataset.g;
        galleryIdx = 0;
        $$("#gallery-source-tabs .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderGallery();
      });
    });
    $("#g-prev").addEventListener("click", () => { if (galleryIdx > 0) { galleryIdx--; renderGallery(); } });
    $("#g-next").addEventListener("click", () => {
      const len = getGalleryList().length;
      if (galleryIdx < len - 1) { galleryIdx++; renderGallery(); }
    });
    $("#g-page-input").addEventListener("change", () => {
      const n = Number($("#g-page-input").value);
      const len = getGalleryList().length;
      if (n >= 1 && n <= len) { galleryIdx = n - 1; renderGallery(); }
    });
    $("#g-bookmark").addEventListener("click", () => {
      const list = getGalleryList();
      const src = list[galleryIdx];
      if (!src) return;
      const idx = state.bookmarkedImgs.indexOf(src);
      if (idx >= 0) {
        state.bookmarkedImgs.splice(idx, 1);
        showToast("已取消收藏");
      } else {
        state.bookmarkedImgs.push(src);
        showToast("已收藏到原题图库");
      }
      saveState();
      renderGallery();
    });
    const openG = () => {
      const list = getGalleryList();
      if (!list.length) return;
      openLightbox(list.map((s, i) => ({ src: s, caption: `${galleryKey} #${i + 1}` })), galleryIdx);
    };
    $("#g-zoom").addEventListener("click", openG);
    $("#g-img").addEventListener("click", openG);
    renderGallery();
  }

  /* ================= KEYBOARD SHORTCUTS ================= */
  function initShortcuts() {
    document.addEventListener("keydown", (e) => {
      // Lightbox active
      if (!$("#lightbox").classList.contains("hidden")) {
        if (e.key === "Escape") $("#lightbox").classList.add("hidden");
        else if (e.key === "ArrowLeft") $("#lb-prev").click();
        else if (e.key === "ArrowRight") $("#lb-next").click();
        else if (e.key.toLowerCase() === "r") $("#lb-rotate").click();
        return;
      }

      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;

      // Quiz shortcuts when quiz tab is active
      if ($("#tab-quiz").classList.contains("active") && quizList.length) {
        const q = quizList[quizIndex];
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (quizIndex > 0) { quizIndex--; renderQuiz(); }
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (quizIndex < quizList.length - 1) { quizIndex++; renderQuiz(); }
        } else if (e.key === " " && quizMode === "memorize") {
          e.preventDefault();
          memorizeReveal = !memorizeReveal;
          renderQuiz();
        } else if (q) {
          const mapNum = { "1": 0, "2": 1, "3": 2, "4": 3 };
          const mapLet = { a: 0, b: 1, c: 2, d: 3 };
          let idx = mapNum[e.key];
          if (idx === undefined) idx = mapLet[e.key.toLowerCase()];
          if (idx !== undefined && idx < q.options.length) {
            e.preventDefault();
            handleOptionPick(q, getOptionKey(q, idx));
          }
        }
      }
    });
  }

  /* ================= BOOT ================= */
  async function boot() {
    initTheme();
    initTabs();
    initLightbox();
    initImportExport();
    await loadState();
    initSyllabus();
    initCheatSheet();
    initShortcuts();
    updateTopStats();

    try {
      const res = await fetch("data/questions.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      DATA = await res.json();
    } catch (err) {
      $("#quiz-card").innerHTML = `<div class="empty-state">加载题库失败（${escapeHtml(err.message)}）。请使用 <code>./start.sh</code> 启动本地服务后访问。</div>`;
      return;
    }

    initQuiz();
    initProblems();
    initGallery();
    updateTopStats();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
