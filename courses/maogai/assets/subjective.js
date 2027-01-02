(() => {
  "use strict";

  /* -------------------- Pure Helpers (testable) -------------------- */

  function normalizeForMatch(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[\s\u3000，。、；：！？“”‘’（）()《》【】—·,.!?;:'"`~\-]/g, "");
  }

  function segmentTextWithKeywords(text, keywords) {
    const src = String(text || "");
    if (!src || !Array.isArray(keywords) || keywords.length === 0) {
      return src ? [{ type: "text", value: src }] : [];
    }

    const uniqueKws = Array.from(
      new Set(
        keywords
          .map((k) => String(k || "").trim())
          .filter(Boolean)
      )
    ).sort((a, b) => b.length - a.length);

    if (uniqueKws.length === 0) {
      return [{ type: "text", value: src }];
    }

    const matches = [];
    const occupied = new Array(src.length).fill(false);

    for (const kw of uniqueKws) {
      let from = 0;
      while (from <= src.length - kw.length) {
        const idx = src.indexOf(kw, from);
        if (idx === -1) break;
        let overlaps = false;
        for (let i = idx; i < idx + kw.length; i += 1) {
          if (occupied[i]) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) {
          for (let i = idx; i < idx + kw.length; i += 1) occupied[i] = true;
          matches.push({ start: idx, end: idx + kw.length, value: kw });
        }
        from = idx + kw.length;
      }
    }

    if (matches.length === 0) {
      return [{ type: "text", value: src }];
    }

    matches.sort((a, b) => a.start - b.start);
    const out = [];
    let cursor = 0;
    for (const m of matches) {
      if (m.start > cursor) {
        out.push({ type: "text", value: src.slice(cursor, m.start) });
      }
      out.push({ type: "kw", value: m.value });
      cursor = m.end;
    }
    if (cursor < src.length) {
      out.push({ type: "text", value: src.slice(cursor) });
    }
    return out;
  }

  function getUniqueKeywords(topic) {
    const set = new Set();
    if (!topic || !Array.isArray(topic.points)) return [];
    for (const p of topic.points) {
      if (!Array.isArray(p.keywords)) continue;
      for (const kw of p.keywords) {
        const t = String(kw || "").trim();
        if (t) set.add(t);
      }
    }
    return Array.from(set);
  }

  function evaluateRecallDraft(topic, draftText) {
    const kws = getUniqueKeywords(topic);
    const normDraft = normalizeForMatch(draftText);
    const hit = [];
    const missed = [];
    for (const kw of kws) {
      const normKw = normalizeForMatch(kw);
      if (normKw && normDraft.includes(normKw)) hit.push(kw);
      else missed.push(kw);
    }
    const total = kws.length;
    const coverage = total > 0 ? Math.round((hit.length / total) * 100) : 0;
    return { total, hit, missed, coverage };
  }

  if (typeof window !== "undefined") {
    window.__MAOGAI_SUBJ_HELPERS__ = {
      normalizeForMatch,
      segmentTextWithKeywords,
      getUniqueKeywords,
      evaluateRecallDraft,
    };
  }

  if (typeof document === "undefined" || !window.MAOGAI_SUBJECTIVE) {
    return;
  }

  /* -------------------- DOM Helpers (Zero inner HTML) -------------------- */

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

  /* -------------------- Data & Session State -------------------- */

  const SUBJ = window.MAOGAI_SUBJECTIVE;
  const TOPICS = Array.isArray(SUBJ.topics) ? SUBJ.topics : [];
  const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
  const GROUPS = Array.from(new Set(TOPICS.map((t) => t.group).filter(Boolean)));

  const DEFAULT_SUBJ_SETTINGS = {
    subMode: "outline", // outline | cloze | recall | write
    viewLayout: "overview", // overview | detail
    skeletonOnly: false,
    showMnemonic: true,
    clozeHeadingOnly: false,
    autoAdvanceOnRate: true,
  };

  const MASTERY_META = {
    0: { label: "未背", cls: "is-unseen", badge: "subj-m0" },
    1: { label: "待巩固", cls: "is-wrong", badge: "subj-m1" },
    2: { label: "待复习", cls: "is-review", badge: "subj-m2" },
    3: { label: "已掌握", cls: "is-correct", badge: "subj-m3" },
  };

  const runtime = {
    currentTopicId: TOPICS[0]?.id || null,
    filterStatus: "all", // all | unseen | weak | review | mastered | bookmarked
    filterGroup: "all",
    keyword: "",
    // Per-topic transient UI states
    collapsedPoints: new Map(), // topicId -> Set<pointIdx>
    revealedCloze: new Map(), // topicId -> Set<clozeTokenKey>
    revealedRecallCount: new Map(), // topicId -> number of revealed points
    recallShowAll: new Set(),
    recallPeekMnemonic: new Set(),
    writeDrafts: new Map(), // topicId -> string
    writeShowAnswer: new Set(),
    openNotes: new Set(),
    focusDraftWriteId: null,
  };

  function getSettings(host) {
    return { ...DEFAULT_SUBJ_SETTINGS, ...(host.getSettings() || {}) };
  }

  function updateSettings(host, patch) {
    const next = { ...getSettings(host), ...patch };
    host.setSettings(next);
  }

  function getTopicRec(host, tid) {
    const raw = host.getProgress(tid);
    return {
      mastery: 0,
      bookmarked: false,
      reviewCount: 0,
      note: "",
      updatedAt: 0,
      ...(raw || {}),
    };
  }

  function updateTopicRec(host, tid, patchOrFn) {
    const cur = getTopicRec(host, tid);
    const next = typeof patchOrFn === "function" ? patchOrFn(cur) : { ...cur, ...patchOrFn };
    next.updatedAt = Date.now();
    host.setProgress(tid, next);
    return next;
  }

  function getStats(progressMap) {
    const total = TOPICS.length;
    let mastered = 0;
    let review = 0;
    let weak = 0;
    let bookmarked = 0;
    let started = 0;
    for (const t of TOPICS) {
      const r = (progressMap && progressMap[t.id]) || {};
      const m = r.mastery || 0;
      if (m > 0) started += 1;
      if (m === 3) mastered += 1;
      else if (m === 2) review += 1;
      else if (m === 1) weak += 1;
      if (r.bookmarked) bookmarked += 1;
    }
    return { total, started, mastered, review, weak, bookmarked };
  }

  function getFilteredTopics(host) {
    const kw = runtime.keyword.trim().toLowerCase();
    return TOPICS.filter((t) => {
      if (runtime.filterGroup !== "all" && t.group !== runtime.filterGroup) return false;
      const rec = getTopicRec(host, t.id);
      if (runtime.filterStatus === "unseen" && rec.mastery !== 0) return false;
      if (runtime.filterStatus === "weak" && rec.mastery !== 1) return false;
      if (runtime.filterStatus === "review" && rec.mastery !== 2) return false;
      if (runtime.filterStatus === "mastered" && rec.mastery !== 3) return false;
      if (runtime.filterStatus === "bookmarked" && !rec.bookmarked) return false;
      if (kw) {
        const hay = [
          t.id,
          t.cnNum,
          String(t.num),
          t.title,
          t.group,
          t.mnemonic || "",
          (t.lead || []).join(" "),
          (t.summary || []).join(" "),
          t.points.map((p) => `${p.label} ${p.heading} ${(p.body || []).join(" ")}`).join(" "),
          rec.note || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function ensureCurrentTopic(filtered) {
    if (filtered.length === 0) return null;
    if (!runtime.currentTopicId || !filtered.some((t) => t.id === runtime.currentTopicId)) {
      runtime.currentTopicId = filtered[0].id;
    }
    return TOPIC_MAP.get(runtime.currentTopicId) || filtered[0];
  }

  /* -------------------- Rich Text Rendering -------------------- */

  function renderHighlightedParagraph(text, keywords, tagName = "p", className = "") {
    const node = el(tagName, { className });
    const parts = segmentTextWithKeywords(text, keywords);
    for (const seg of parts) {
      if (seg.type === "kw") {
        node.appendChild(el("mark", { className: "subj-kw-mark", text: seg.value }));
      } else {
        node.appendChild(document.createTextNode(seg.value));
      }
    }
    return node;
  }

  function renderClozeParagraph(topicId, scopeKey, text, keywords, tagName, className, host) {
    const node = el(tagName, { className });
    const parts = segmentTextWithKeywords(text, keywords);
    let revealedSet = runtime.revealedCloze.get(topicId);
    if (!revealedSet) {
      revealedSet = new Set();
      runtime.revealedCloze.set(topicId, revealedSet);
    }

    let kwIdx = 0;
    for (const seg of parts) {
      if (seg.type === "kw") {
        const tokenKey = `${scopeKey}-${kwIdx}`;
        kwIdx += 1;
        const isOpen = revealedSet.has(tokenKey);
        const btn = el("button", {
          type: "button",
          className: `subj-cloze-pill ${isOpen ? "is-open" : "is-hidden"}`,
          title: isOpen ? "点击重新遮盖" : "点击查看关键词",
          text: seg.value,
          onClick: () => {
            if (revealedSet.has(tokenKey)) revealedSet.delete(tokenKey);
            else revealedSet.add(tokenKey);
            host.rerender();
          },
        });
        node.appendChild(btn);
      } else {
        node.appendChild(document.createTextNode(seg.value));
      }
    }
    return node;
  }

  function collectClozeTokenKeys(topic, headingOnly) {
    const keys = [];
    topic.points.forEach((p, pi) => {
      const hSegs = segmentTextWithKeywords(p.heading, p.keywords);
      let hi = 0;
      for (const s of hSegs) {
        if (s.type === "kw") {
          keys.push(`p${pi}h-${hi}`);
          hi += 1;
        }
      }
      if (!headingOnly && Array.isArray(p.body)) {
        p.body.forEach((para, bi) => {
          const bSegs = segmentTextWithKeywords(para, p.keywords);
          let ki = 0;
          for (const s of bSegs) {
            if (s.type === "kw") {
              keys.push(`p${pi}b${bi}-${ki}`);
              ki += 1;
            }
          }
        });
      }
    });
    return keys;
  }

  function collectPointClozeKeys(topic, pi, headingOnly) {
    const p = topic.points[pi];
    if (!p) return [];
    const keys = [];
    let hi = 0;
    for (const s of segmentTextWithKeywords(p.heading, p.keywords)) {
      if (s.type === "kw") {
        keys.push(`p${pi}h-${hi}`);
        hi += 1;
      }
    }
    if (!headingOnly && Array.isArray(p.body)) {
      p.body.forEach((para, bi) => {
        let ki = 0;
        for (const s of segmentTextWithKeywords(para, p.keywords)) {
          if (s.type === "kw") {
            keys.push(`p${pi}b${bi}-${ki}`);
            ki += 1;
          }
        }
      });
    }
    return keys;
  }

  /* -------------------- View Builders -------------------- */

  function renderTopToolbar(host, settings, filtered) {
    const stats = getStats(host.getAllProgress());
    const isOverview = settings.viewLayout === "overview";

    const bar = el("section", { className: "card subj-toolbar" });

    // Row 1: Submode tabs + overview switch
    const subTabs = el("div", { className: "segmented subj-subtabs", role: "tablist", "aria-label": "主观题背诵方式" });
    const modes = [
      { id: "outline", label: "提纲精读" },
      { id: "cloze", label: "关键词挖空" },
      { id: "recall", label: "遮盖抽背" },
      { id: "write", label: "默写自检" },
    ];
    for (const m of modes) {
      subTabs.appendChild(
        el("button", {
          type: "button",
          className: !isOverview && settings.subMode === m.id ? "active" : "",
          text: m.label,
          onClick: () => {
            updateSettings(host, { subMode: m.id, viewLayout: "detail" });
            host.rerender();
          },
        })
      );
    }

    const rightControls = el("div", { className: "toolbar-group" }, [
      el("span", {
        className: "subj-mini-stat",
        text: `已掌握 ${stats.mastered}/${stats.total} · 待复习 ${stats.review} · 待巩固 ${stats.weak}`,
      }),
      el("button", {
        type: "button",
        className: `btn btn-sm ${isOverview ? "btn-primary" : ""}`,
        text: isOverview ? "进入精背" : "16题总览",
        onClick: () => {
          updateSettings(host, { viewLayout: isOverview ? "detail" : "overview" });
          host.rerender();
        },
      }),
    ]);

    bar.appendChild(el("div", { className: "subj-toolbar-row" }, [subTabs, rightControls]));

    // Row 2: Filters & search
    const statusSel = el("select", { className: "select-input", "aria-label": "掌握状态筛选" }, [
      el("option", { value: "all", text: "状态：全部" }),
      el("option", { value: "unseen", text: "状态：未背" }),
      el("option", { value: "weak", text: "状态：待巩固" }),
      el("option", { value: "review", text: "状态：待复习" }),
      el("option", { value: "mastered", text: "状态：已掌握" }),
      el("option", { value: "bookmarked", text: "状态：已收藏" }),
    ]);
    statusSel.value = runtime.filterStatus;
    statusSel.addEventListener("change", () => {
      runtime.filterStatus = statusSel.value;
      host.rerender();
    });

    const groupSel = el("select", { className: "select-input", "aria-label": "专题分组筛选" }, [
      el("option", { value: "all", text: "专题：全部" }),
      ...GROUPS.map((g) => el("option", { value: g, text: `专题：${g}` })),
    ]);
    groupSel.value = runtime.filterGroup;
    groupSel.addEventListener("change", () => {
      runtime.filterGroup = groupSel.value;
      host.rerender();
    });

    const searchInput = el("input", {
      type: "search",
      className: "text-input",
      placeholder: "搜专题 / 正文 / 速记骨架 / 笔记...",
      value: runtime.keyword,
    });
    let t = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        runtime.keyword = searchInput.value;
        host.rerender();
      }, 150);
    });

    const filterRow = el("div", { className: "filter-row subj-filter-row" }, [
      statusSel,
      groupSel,
      el("div", { className: "search-wrap" }, [searchInput]),
      el("span", { className: "match-count", text: `匹配 ${filtered.length} / ${TOPICS.length} 题` }),
      el("button", {
        type: "button",
        className: "ghost-btn",
        text: "重置",
        onClick: () => {
          runtime.filterStatus = "all";
          runtime.filterGroup = "all";
          runtime.keyword = "";
          host.rerender();
        },
      }),
    ]);
    bar.appendChild(filterRow);
    return bar;
  }

  function renderOverviewGrid(host, filtered, settings) {
    const wrap = el("div", { className: "subj-overview-grid" });
    for (const t of filtered) {
      const rec = getTopicRec(host, t.id);
      const m = MASTERY_META[rec.mastery] || MASTERY_META[0];
      const isCur = t.id === runtime.currentTopicId;
      const card = el(
        "article",
        {
          className: `card subj-overview-card ${isCur ? "is-current" : ""}`,
          onClick: () => {
            runtime.currentTopicId = t.id;
            updateSettings(host, { viewLayout: "detail" });
            host.rerender();
          },
        },
        [
          el("div", { className: "subj-ov-top" }, [
            el("div", { className: "q-badges" }, [
              el("span", { className: "badge badge-page", text: t.pdfPages }),
              el("span", { className: "badge badge-single", text: t.group }),
            ]),
            el("div", { className: "q-badges" }, [
              rec.bookmarked ? el("span", { className: "subj-star-inline", text: "★" }) : null,
              el("span", { className: `badge ${m.badge}`, text: m.label }),
            ]),
          ]),
          el("h3", { className: "subj-ov-title", text: `${t.cnNum}、${t.title}` }),
          t.mnemonic ? el("p", { className: "subj-ov-mnemonic", text: `速记：${t.mnemonic}` }) : null,
          el("div", { className: "subj-ov-foot" }, [
            el("span", { text: `${t.points.length} 个采分点 · ${getUniqueKeywords(t).length} 关键词` }),
            el("span", { className: "subj-ov-enter", text: "开始背诵 →" }),
          ]),
        ]
      );
      wrap.appendChild(card);
    }
    return wrap;
  }

  function renderTopicHeader(topic, posLabel, host) {
    const rec = getTopicRec(host, topic.id);
    const m = MASTERY_META[rec.mastery] || MASTERY_META[0];

    const badges = el("div", { className: "q-badges" }, [
      el("span", { className: "badge badge-single", text: topic.group }),
      el("span", { className: "badge badge-page", text: `原稿 ${topic.pdfPages}` }),
      el("span", { className: "badge badge-pos", text: `${topic.points.length} 个采分点` }),
      el("span", { className: "badge badge-pos", text: posLabel }),
      el("span", { className: `badge ${m.badge}`, text: m.label }),
    ]);

    const actions = el("div", { className: "q-actions" }, [
      el("button", {
        type: "button",
        className: `q-action-btn ${rec.bookmarked ? "active-star" : ""}`,
        title: "快捷键 S",
        text: rec.bookmarked ? "★ 已收藏" : "☆ 收藏",
        onClick: () => toggleBookmark(host, topic.id),
      }),
    ]);

    return el("div", { className: "q-header" }, [badges, actions]);
  }

  function renderMnemonicBox(topic, settings, forceShow = false) {
    if (!topic.mnemonic) return null;
    if (!forceShow && !settings.showMnemonic) return null;
    return el("div", { className: "subj-mnemonic-box" }, [
      el("span", { className: "subj-mnemonic-tag", text: "辅助速记骨架" }),
      el("span", { className: "subj-mnemonic-text", text: topic.mnemonic }),
    ]);
  }

  function renderRateBar(topic, host, filtered, settings) {
    const rec = getTopicRec(host, topic.id);
    const applyRate = (level, toastText) => {
      updateTopicRec(host, topic.id, (r) => ({
        ...r,
        mastery: level,
        reviewCount: (r.reviewCount || 0) + 1,
      }));
      host.onProgressChange();
      host.toast(toastText);
      if (settings.autoAdvanceOnRate) {
        const idx = filtered.findIndex((x) => x.id === topic.id);
        if (idx >= 0 && idx < filtered.length - 1) {
          runtime.currentTopicId = filtered[idx + 1].id;
        }
      }
      host.rerender();
    };

    return el("div", { className: "subj-rate-wrap" }, [
      el("div", { className: "subj-rate-head" }, [
        el("span", { className: "mini-label", text: "自评掌握度（快捷键 1 / 2 / 3）：" }),
        el("span", { className: "mini-label", text: `已复习 ${rec.reviewCount || 0} 次` }),
      ]),
      el("div", { className: "self-rate-row" }, [
        el("button", {
          type: "button",
          className: `btn btn-danger ${rec.mastery === 1 ? "subj-rate-active" : ""}`,
          onClick: () => applyRate(1, `已标为「待巩固」`),
        }, [el("strong", { text: "忘了（1）" }), el("span", { className: "rate-sub", text: "标待巩固" })]),
        el("button", {
          type: "button",
          className: `btn btn-amber ${rec.mastery === 2 ? "subj-rate-active" : ""}`,
          onClick: () => applyRate(2, `已标为「待复习」`),
        }, [el("strong", { text: "模糊（2）" }), el("span", { className: "rate-sub", text: "标待复习" })]),
        el("button", {
          type: "button",
          className: `btn btn-success ${rec.mastery === 3 ? "subj-rate-active" : ""}`,
          onClick: () => applyRate(3, `已标为「已掌握」`),
        }, [el("strong", { text: "已掌握（3）" }), el("span", { className: "rate-sub", text: "记牢采分点" })]),
      ]),
    ]);
  }

  function renderNoteBlock(topic, host) {
    const rec = getTopicRec(host, topic.id);
    const hasNote = Boolean(rec.note && rec.note.trim());
    const isOpen = runtime.openNotes.has(topic.id);

    const wrap = el("div", { className: "note-block" });
    wrap.appendChild(
      el("button", {
        type: "button",
        className: "note-toggle",
        text: `${isOpen ? "▾" : "▸"} 我的背诵口诀 / 笔记${hasNote ? "（已记录）" : ""}`,
        onClick: () => {
          if (runtime.openNotes.has(topic.id)) runtime.openNotes.delete(topic.id);
          else runtime.openNotes.add(topic.id);
          host.rerender();
        },
      })
    );

    if (isOpen) {
      const ta = el("textarea", {
        className: "textarea-input",
        placeholder: "写下你自己的串联记忆法、易混点提示（自动保存到本地）...",
      });
      ta.value = rec.note || "";
      let saveTimer = null;
      ta.addEventListener("input", () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          updateTopicRec(host, topic.id, (r) => ({ ...r, note: ta.value }));
        }, 250);
      });
      wrap.appendChild(el("div", { className: "note-editor" }, [
        ta,
        el("span", { className: "note-hint", text: "提示：输入框聚焦时自动禁用键盘快捷键。" }),
      ]));
    } else if (hasNote) {
      wrap.appendChild(el("div", { className: "subj-note-preview", text: rec.note }));
    }
    return wrap;
  }

  function renderLeadAndSummary(paragraphs, label, className = "subj-para-block") {
    if (!Array.isArray(paragraphs) || paragraphs.length === 0) return null;
    return el("div", { className }, [
      label ? el("span", { className: "subj-section-tag", text: label }) : null,
      ...paragraphs.map((p) => el("p", { className: "subj-body-text", text: p })),
    ]);
  }

  function makeToggle(label, checked, onChange) {
    const input = el("input", { type: "checkbox" });
    input.checked = Boolean(checked);
    input.addEventListener("change", () => onChange(input.checked));
    return el("label", { className: "switch-pill" }, [input, label]);
  }

  function renderOutlineBody(topic, settings, host) {
    const frag = document.createDocumentFragment();
    frag.appendChild(
      el("div", { className: "subj-mode-controls" }, [
        makeToggle("仅看采分点主干（骨架模式）", settings.skeletonOnly, (c) => {
          updateSettings(host, { skeletonOnly: c });
          host.rerender();
        }),
        makeToggle("显示辅助速记骨架", settings.showMnemonic, (c) => {
          updateSettings(host, { showMnemonic: c });
          host.rerender();
        }),
      ])
    );

    const mn = renderMnemonicBox(topic, settings);
    if (mn) frag.appendChild(mn);

    if (!settings.skeletonOnly) {
      const lead = renderLeadAndSummary(topic.lead, "导语 / 引出");
      if (lead) frag.appendChild(lead);
    }

    let collapsedSet = runtime.collapsedPoints.get(topic.id);
    if (!collapsedSet) {
      collapsedSet = new Set();
      runtime.collapsedPoints.set(topic.id, collapsedSet);
    }

    const list = el("div", { className: "subj-points-list" });
    topic.points.forEach((p, pi) => {
      const hasBody = Array.isArray(p.body) && p.body.length > 0;
      const isCollapsed = collapsedSet.has(pi);
      const showBody = hasBody && !settings.skeletonOnly && !isCollapsed;

      const head = el("div", { className: "subj-point-head" }, [
        el("span", { className: "subj-point-label", text: p.label }),
        renderHighlightedParagraph(p.heading, p.keywords, "div", "subj-point-heading"),
        hasBody && !settings.skeletonOnly
          ? el("button", {
              type: "button",
              className: "ghost-btn subj-point-fold",
              text: isCollapsed ? "展开" : "收起",
              onClick: () => {
                if (collapsedSet.has(pi)) collapsedSet.delete(pi);
                else collapsedSet.add(pi);
                host.rerender();
              },
            })
          : null,
      ]);

      const card = el("div", { className: "subj-point-card" }, [head]);
      if (showBody) {
        const bodyWrap = el("div", { className: "subj-point-body" });
        for (const para of p.body) {
          bodyWrap.appendChild(renderHighlightedParagraph(para, p.keywords, "p", "subj-body-text"));
        }
        card.appendChild(bodyWrap);
      }
      list.appendChild(card);
    });
    frag.appendChild(list);

    if (!settings.skeletonOnly) {
      const sum = renderLeadAndSummary(topic.summary, "总结 / 补充");
      if (sum) frag.appendChild(sum);
    }

    return frag;
  }

  function renderClozeBody(topic, settings, host) {
    const frag = document.createDocumentFragment();
    let revealedSet = runtime.revealedCloze.get(topic.id);
    if (!revealedSet) {
      revealedSet = new Set();
      runtime.revealedCloze.set(topic.id, revealedSet);
    }
    const allKeys = collectClozeTokenKeys(topic, settings.clozeHeadingOnly);
    const revealedCount = allKeys.filter((k) => revealedSet.has(k)).length;

    frag.appendChild(
      el("div", { className: "subj-mode-controls" }, [
        makeToggle("仅挖空主干句", settings.clozeHeadingOnly, (c) => {
          updateSettings(host, { clozeHeadingOnly: c });
          host.rerender();
        }),
        el("span", { className: "mini-label", text: `已揭晓 ${revealedCount} / ${allKeys.length} 处` }),
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: "全部显示",
          onClick: () => {
            allKeys.forEach((k) => revealedSet.add(k));
            host.rerender();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: "全部遮盖",
          onClick: () => {
            revealedSet.clear();
            host.rerender();
          },
        }),
      ])
    );

    if (!settings.clozeHeadingOnly) {
      const lead = renderLeadAndSummary(topic.lead, "导语 / 引出");
      if (lead) frag.appendChild(lead);
    }

    const list = el("div", { className: "subj-points-list" });
    topic.points.forEach((p, pi) => {
      const ptKeys = collectPointClozeKeys(topic, pi, settings.clozeHeadingOnly);
      const ptAllOpen = ptKeys.length > 0 && ptKeys.every((k) => revealedSet.has(k));

      const card = el("div", { className: "subj-point-card" }, [
        el("div", { className: "subj-point-head" }, [
          el("span", { className: "subj-point-label", text: p.label }),
          renderClozeParagraph(topic.id, `p${pi}h`, p.heading, p.keywords, "div", "subj-point-heading", host),
          ptKeys.length > 0
            ? el("button", {
                type: "button",
                className: "ghost-btn subj-point-fold",
                text: ptAllOpen ? "遮本点" : "显本点",
                onClick: () => {
                  if (ptAllOpen) ptKeys.forEach((k) => revealedSet.delete(k));
                  else ptKeys.forEach((k) => revealedSet.add(k));
                  host.rerender();
                },
              })
            : null,
        ]),
      ]);

      if (!settings.clozeHeadingOnly && Array.isArray(p.body) && p.body.length > 0) {
        const bodyWrap = el("div", { className: "subj-point-body" });
        p.body.forEach((para, bi) => {
          bodyWrap.appendChild(renderClozeParagraph(topic.id, `p${pi}b${bi}`, para, p.keywords, "p", "subj-body-text", host));
        });
        card.appendChild(bodyWrap);
      }
      list.appendChild(card);
    });
    frag.appendChild(list);

    if (!settings.clozeHeadingOnly) {
      const sum = renderLeadAndSummary(topic.summary, "总结 / 补充");
      if (sum) frag.appendChild(sum);
    }

    return frag;
  }

  function renderRecallBody(topic, settings, host) {
    const frag = document.createDocumentFragment();
    const totalPts = topic.points.length;
    const showAll = runtime.recallShowAll.has(topic.id);
    const revealedCount = showAll ? totalPts : Math.min(totalPts, runtime.revealedRecallCount.get(topic.id) || 0);
    const peekMnemonic = runtime.recallPeekMnemonic.has(topic.id);

    frag.appendChild(
      el("div", { className: "subj-mode-controls" }, [
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: peekMnemonic ? "隐藏速记骨架" : "偷看速记骨架",
          onClick: () => {
            if (peekMnemonic) runtime.recallPeekMnemonic.delete(topic.id);
            else runtime.recallPeekMnemonic.add(topic.id);
            host.rerender();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-sm btn-primary",
          disabled: revealedCount >= totalPts,
          text: revealedCount < totalPts ? `逐点揭晓（${revealedCount}/${totalPts}）` : `已全部揭晓（${totalPts}/${totalPts}）`,
          onClick: () => {
            runtime.revealedRecallCount.set(topic.id, revealedCount + 1);
            if (revealedCount + 1 >= totalPts) runtime.recallShowAll.add(topic.id);
            host.rerender();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-sm",
          text: revealedCount >= totalPts ? "重新遮盖" : "一键展开全部",
          onClick: () => {
            if (revealedCount >= totalPts) {
              runtime.recallShowAll.delete(topic.id);
              runtime.revealedRecallCount.set(topic.id, 0);
            } else {
              runtime.recallShowAll.add(topic.id);
              runtime.revealedRecallCount.set(topic.id, totalPts);
            }
            host.rerender();
          },
        }),
      ])
    );

    if (peekMnemonic) {
      const mn = renderMnemonicBox(topic, settings, true);
      if (mn) frag.appendChild(mn);
    }

    if (revealedCount === 0) {
      frag.appendChild(
        el("div", { className: "flashcard-cover" }, [
          el("p", { text: `先在心里默背本题（共 ${totalPts} 个采分点，${getUniqueKeywords(topic).length} 个核心关键词）` }),
          el("div", { className: "btn-row" }, [
            el("button", {
              type: "button",
              className: "btn btn-primary",
              text: "揭晓第 1 点（Space）",
              onClick: () => {
                runtime.revealedRecallCount.set(topic.id, 1);
                if (totalPts <= 1) runtime.recallShowAll.add(topic.id);
                host.rerender();
              },
            }),
            el("button", {
              type: "button",
              className: "btn",
              text: "展开全部",
              onClick: () => {
                runtime.recallShowAll.add(topic.id);
                runtime.revealedRecallCount.set(topic.id, totalPts);
                host.rerender();
              },
            }),
          ]),
        ])
      );
      return frag;
    }

    if (revealedCount >= totalPts) {
      const lead = renderLeadAndSummary(topic.lead, "导语 / 引出");
      if (lead) frag.appendChild(lead);
    }

    const list = el("div", { className: "subj-points-list" });
    topic.points.forEach((p, pi) => {
      if (pi < revealedCount) {
        const card = el("div", { className: "subj-point-card" }, [
          el("div", { className: "subj-point-head" }, [
            el("span", { className: "subj-point-label", text: p.label }),
            renderHighlightedParagraph(p.heading, p.keywords, "div", "subj-point-heading"),
          ]),
        ]);
        if (Array.isArray(p.body) && p.body.length > 0) {
          const bodyWrap = el("div", { className: "subj-point-body" });
          for (const para of p.body) {
            bodyWrap.appendChild(renderHighlightedParagraph(para, p.keywords, "p", "subj-body-text"));
          }
          card.appendChild(bodyWrap);
        }
        list.appendChild(card);
      } else {
        list.appendChild(
          el("div", { className: "subj-point-card subj-point-masked" }, [
            el("div", { className: "subj-point-head" }, [
              el("span", { className: "subj-point-label", text: p.label }),
              el("span", { className: "mini-label", text: "（未揭晓 — 点击「逐点揭晓」或按 Space）" }),
            ]),
          ])
        );
      }
    });
    frag.appendChild(list);

    if (revealedCount >= totalPts) {
      const sum = renderLeadAndSummary(topic.summary, "总结 / 补充");
      if (sum) frag.appendChild(sum);
    }

    return frag;
  }

  function renderWriteBody(topic, settings, host) {
    const frag = document.createDocumentFragment();
    const draft = runtime.writeDrafts.get(topic.id) || "";
    const showAns = runtime.writeShowAnswer.has(topic.id);

    const ta = el("textarea", {
      className: "textarea-input subj-write-area",
      placeholder: "在这里凭记忆默写要点与关键词，系统将实时检测核心采分关键词命中率……",
    });
    ta.value = draft;

    const evalContainer = el("div", { className: "subj-eval-panel" });
    const updateEval = (val) => {
      clearEl(evalContainer);
      const res = evaluateRecallDraft(topic, val);
      evalContainer.appendChild(
        el("div", { className: "subj-eval-head" }, [
          el("strong", { text: `关键词命中：${res.hit.length} / ${res.total} 词（${res.coverage}%）` }),
          el("div", { className: "subj-eval-bar" }, [
            el("div", { className: "subj-eval-bar-fill", style: `width:${res.coverage}%` }),
          ]),
        ])
      );
      if (res.hit.length > 0) {
        evalContainer.appendChild(
          el("div", { className: "subj-kw-group" }, [
            el("span", { className: "subj-kw-group-label is-hit", text: "已命中：" }),
            ...res.hit.map((kw) => el("span", { className: "subj-kw-chip is-hit", text: kw })),
          ])
        );
      }
      if (res.missed.length > 0) {
        evalContainer.appendChild(
          el("div", { className: "subj-kw-group" }, [
            el("span", { className: "subj-kw-group-label is-miss", text: "待补充：" }),
            ...res.missed.map((kw) => el("span", { className: "subj-kw-chip is-miss", text: kw })),
          ])
        );
      }
    };

    ta.addEventListener("input", () => {
      runtime.writeDrafts.set(topic.id, ta.value);
      updateEval(ta.value);
    });

    frag.appendChild(ta);
    updateEval(draft);
    frag.appendChild(evalContainer);

    frag.appendChild(
      el("div", { className: "btn-row" }, [
        el("button", {
          type: "button",
          className: "btn btn-primary btn-sm",
          text: showAns ? "隐藏原稿对照" : "展开原稿分点对照",
          onClick: () => {
            if (showAns) runtime.writeShowAnswer.delete(topic.id);
            else runtime.writeShowAnswer.add(topic.id);
            host.rerender();
          },
        }),
        el("button", {
          type: "button",
          className: "btn btn-sm",
          disabled: !draft,
          text: "清空默写",
          onClick: () => {
            runtime.writeDrafts.set(topic.id, "");
            host.rerender();
          },
        }),
      ])
    );

    if (showAns) {
      const refBox = el("div", { className: "subj-ref-box" }, [
        el("div", { className: "subj-section-tag", text: "原稿对照批改" }),
      ]);
      const mn = renderMnemonicBox(topic, settings, true);
      if (mn) refBox.appendChild(mn);
      const lead = renderLeadAndSummary(topic.lead, "导语 / 引出");
      if (lead) refBox.appendChild(lead);
      const list = el("div", { className: "subj-points-list" });
      topic.points.forEach((p) => {
        const card = el("div", { className: "subj-point-card" }, [
          el("div", { className: "subj-point-head" }, [
            el("span", { className: "subj-point-label", text: p.label }),
            renderHighlightedParagraph(p.heading, p.keywords, "div", "subj-point-heading"),
          ]),
        ]);
        if (Array.isArray(p.body) && p.body.length > 0) {
          const bw = el("div", { className: "subj-point-body" });
          for (const para of p.body) {
            bw.appendChild(renderHighlightedParagraph(para, p.keywords, "p", "subj-body-text"));
          }
          card.appendChild(bw);
        }
        list.appendChild(card);
      });
      refBox.appendChild(list);
      const sum = renderLeadAndSummary(topic.summary, "总结 / 补充");
      if (sum) refBox.appendChild(sum);
      frag.appendChild(refBox);
    }

    return frag;
  }

  function renderDetailCard(topic, filtered, settings, host) {
    const idx = filtered.findIndex((t) => t.id === topic.id);
    const card = el("article", { className: "card question-card subj-detail-card" });
    card.appendChild(renderTopicHeader(topic, `${idx + 1} / ${filtered.length}`, host));
    card.appendChild(el("h2", { className: "subj-topic-title", text: `${topic.cnNum}、${topic.title}` }));

    if (topic.sourceNote) {
      card.appendChild(el("div", { className: "source-note", text: `原稿说明：${topic.sourceNote}` }));
    }

    if (settings.subMode === "outline") card.appendChild(renderOutlineBody(topic, settings, host));
    else if (settings.subMode === "cloze") card.appendChild(renderClozeBody(topic, settings, host));
    else if (settings.subMode === "recall") card.appendChild(renderRecallBody(topic, settings, host));
    else card.appendChild(renderWriteBody(topic, settings, host));

    card.appendChild(renderRateBar(topic, host, filtered, settings));
    card.appendChild(renderNoteBlock(topic, host));

    const nav = el("div", { className: "q-nav" }, [
      el("button", {
        type: "button",
        className: "btn",
        disabled: idx <= 0,
        text: "← 上一题",
        onClick: () => moveTopic(-1, filtered, host),
      }),
      el("button", {
        type: "button",
        className: "btn btn-sm",
        text: "返回 16 题总览",
        onClick: () => {
          updateSettings(host, { viewLayout: "overview" });
          host.rerender();
        },
      }),
      el("button", {
        type: "button",
        className: "btn btn-primary",
        disabled: idx >= filtered.length - 1,
        text: "下一题 →",
        onClick: () => moveTopic(1, filtered, host),
      }),
    ]);
    card.appendChild(nav);
    return card;
  }

  function moveTopic(delta, filtered, host) {
    if (filtered.length === 0) return;
    const idx = filtered.findIndex((t) => t.id === runtime.currentTopicId);
    const next = idx + delta;
    if (next < 0 || next >= filtered.length) return;
    runtime.currentTopicId = filtered[next].id;
    host.rerender();
  }

  function toggleBookmark(host, tid) {
    const next = updateTopicRec(host, tid, (r) => ({ ...r, bookmarked: !r.bookmarked }));
    host.onProgressChange();
    host.toast(next.bookmarked ? "已收藏该主观题" : "已取消收藏");
    host.rerender();
  }

  /* -------------------- Public Module Interface -------------------- */

  function render(container, host) {
    const settings = getSettings(host);
    const filtered = getFilteredTopics(host);
    container.appendChild(renderTopToolbar(host, settings, filtered));

    if (filtered.length === 0) {
      container.appendChild(
        el("div", { className: "card empty-state" }, [
          el("h3", { text: "没有符合当前筛选条件的主观题" }),
          el("p", { text: "请清空搜索关键词或切换状态/专题筛选。" }),
          el("button", {
            type: "button",
            className: "btn btn-primary",
            text: "重置筛选",
            onClick: () => {
              runtime.filterStatus = "all";
              runtime.filterGroup = "all";
              runtime.keyword = "";
              host.rerender();
            },
          }),
        ])
      );
      return;
    }

    if (settings.viewLayout === "overview") {
      container.appendChild(renderOverviewGrid(host, filtered, settings));
    } else {
      const topic = ensureCurrentTopic(filtered);
      if (topic) {
        container.appendChild(renderDetailCard(topic, filtered, settings, host));
      }
    }
  }

  function renderSheet(sheetBody, sheetTitleEl, host) {
    sheetTitleEl.textContent = "主观题目录（16 题）";
    clearEl(sheetBody);
    const filteredSet = new Set(getFilteredTopics(host).map((t) => t.id));
    const list = el("div", { className: "subj-dir-list" });
    for (const t of TOPICS) {
      const rec = getTopicRec(host, t.id);
      const m = MASTERY_META[rec.mastery] || MASTERY_META[0];
      const isCur = t.id === runtime.currentTopicId;
      const item = el(
        "button",
        {
          type: "button",
          className: `subj-dir-item ${isCur ? "is-current" : ""} ${!filteredSet.has(t.id) ? "is-dimmed" : ""}`,
          onClick: () => {
            runtime.currentTopicId = t.id;
            if (!filteredSet.has(t.id)) {
              runtime.filterStatus = "all";
              runtime.filterGroup = "all";
              runtime.keyword = "";
            }
            updateSettings(host, { viewLayout: "detail" });
            host.closeMobileSheet();
            host.rerender();
          },
        },
        [
          el("span", { className: `subj-dir-dot ${m.cls}` }),
          el("span", { className: "subj-dir-text", text: `${t.cnNum}、${t.title}` }),
          rec.bookmarked ? el("span", { className: "subj-star-inline", text: "★" }) : null,
        ]
      );
      list.appendChild(item);
    }
    sheetBody.appendChild(list);
  }

  function handleKeyDown(e, host) {
    const settings = getSettings(host);
    if (settings.viewLayout !== "detail") return false;
    const filtered = getFilteredTopics(host);
    const topic = ensureCurrentTopic(filtered);
    if (!topic) return false;

    const k = e.key.toLowerCase();
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveTopic(-1, filtered, host);
      return true;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveTopic(1, filtered, host);
      return true;
    }
    if (k === "s") {
      e.preventDefault();
      toggleBookmark(host, topic.id);
      return true;
    }
    if (k === "1" || k === "2" || k === "3") {
      e.preventDefault();
      const level = Number(k);
      const labels = { 1: "待巩固", 2: "待复习", 3: "已掌握" };
      updateTopicRec(host, topic.id, (r) => ({
        ...r,
        mastery: level,
        reviewCount: (r.reviewCount || 0) + 1,
      }));
      host.onProgressChange();
      host.toast(`已标为「${labels[level]}」`);
      if (settings.autoAdvanceOnRate) moveTopic(1, filtered, host);
      else host.rerender();
      return true;
    }
    if (e.key === " ") {
      if (settings.subMode === "cloze") {
        e.preventDefault();
        let set = runtime.revealedCloze.get(topic.id);
        if (!set) {
          set = new Set();
          runtime.revealedCloze.set(topic.id, set);
        }
        const allKeys = collectClozeTokenKeys(topic, settings.clozeHeadingOnly);
        const allOpen = allKeys.length > 0 && allKeys.every((tk) => set.has(tk));
        if (allOpen) set.clear();
        else allKeys.forEach((tk) => set.add(tk));
        host.rerender();
        return true;
      }
      if (settings.subMode === "recall") {
        e.preventDefault();
        const totalPts = topic.points.length;
        const cur = runtime.recallShowAll.has(topic.id) ? totalPts : (runtime.revealedRecallCount.get(topic.id) || 0);
        if (cur < totalPts) {
          runtime.revealedRecallCount.set(topic.id, cur + 1);
          if (cur + 1 >= totalPts) runtime.recallShowAll.add(topic.id);
        } else {
          runtime.recallShowAll.delete(topic.id);
          runtime.revealedRecallCount.set(topic.id, 0);
        }
        host.rerender();
        return true;
      }
    }
    return false;
  }

  window.MAOGAI_SUBJECTIVE_UI = {
    render,
    renderSheet,
    handleKeyDown,
    getStats,
    getTotal: () => TOPICS.length,
  };
})();
