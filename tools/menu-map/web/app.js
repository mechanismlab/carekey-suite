(() => {
  "use strict";

  const KINDS = ["app", "menu", "page", "section", "workflow", "document", "legacy", "backlog", "tool"];
  const STATUSES = ["implemented", "partial", "planned", "legacy"];
  const REACHABILITIES = [
    "launcher",
    "navigation",
    "notification",
    "legacy-only",
    "not-linked",
    "planned",
    "external-tool"
  ];
  const PRIORITIES = ["must", "should", "could"];
  const LABELS = {
    kind: {
      app: "应用",
      menu: "菜单",
      page: "页面",
      section: "功能分组",
      workflow: "流程",
      document: "文书",
      legacy: "历史遗留",
      backlog: "候选",
      tool: "研发工具"
    },
    status: {
      implemented: "已实现",
      partial: "部分实现",
      planned: "待规划",
      legacy: "历史遗留"
    },
    reachability: {
      launcher: "启动器入口",
      navigation: "界面导航可达",
      notification: "仅通知可打开",
      "legacy-only": "仅旧页面可达",
      "not-linked": "未接入导航",
      planned: "待规划",
      "external-tool": "App 外工具"
    },
    priority: {
      must: "必须",
      should: "应该",
      could: "可以"
    }
  };
  const STORAGE_KEY = "carekey.menu-map.draft.v1";
  const DATA_PATH = "tools/menu-map/data/menu-map.json";
  const $ = (id) => document.getElementById(id);

  const sourceData = JSON.parse($("menu-map-source").textContent);
  const state = {
    data: clone(sourceData),
    selectedId: sourceData.tree.id,
    expanded: new Set(),
    editMode: false,
    query: "",
    status: "all",
    reach: "all",
    draft: false,
    exported: false,
    autoSelectMatch: false,
    openReqEdit: null
  };

  const elements = {
    draftBadge: $("draftBadge"),
    importButton: $("importButton"),
    exportButton: $("exportButton"),
    resetButton: $("resetButton"),
    modeButton: $("modeButton"),
    metaChips: $("metaChips"),
    projectSummary: $("projectSummary"),
    sourceNote: $("sourceNote"),
    statsGrid: $("statsGrid"),
    searchInput: $("searchInput"),
    statusFilter: $("statusFilter"),
    reachFilter: $("reachFilter"),
    resultCount: $("resultCount"),
    tree: $("tree"),
    treeEmpty: $("treeEmpty"),
    treeLegend: $("treeLegend"),
    collapseAllButton: $("collapseAllButton"),
    detail: $("detail"),
    detailContent: $("detailContent"),
    importInput: $("importInput"),
    toast: $("toast")
  };

  let toastTimer = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function asNonEmpty(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function showToast(message, tone = "ok") {
    if (!message) return;
    elements.toast.textContent = message;
    elements.toast.className = `toast show${tone === "error" ? " error" : ""}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      elements.toast.className = "toast";
    }, 3200);
  }

  function flatten(tree) {
    const entries = [];
    const byId = new Map();
    function visit(node, depth, parent, trail) {
      if (!node || typeof node !== "object") return;
      const pathLabels = [...trail, node.title || "(未命名)"];
      const entry = {
        node,
        depth,
        parent,
        pathLabels,
        pathLabel: pathLabels.join(" / "),
        children: Array.isArray(node.children) ? node.children : []
      };
      entries.push(entry);
      if (!byId.has(node.id)) byId.set(node.id, entry);
      entry.children.forEach((child) => visit(child, depth + 1, node, pathLabels));
    }
    visit(tree, 0, null, []);
    return { entries, byId };
  }

  function currentEntry() {
    const { byId, entries } = flatten(state.data.tree);
    return byId.get(state.selectedId) || entries[0];
  }

  function defaultExpanded(data) {
    const { entries } = flatten(data.tree);
    const expanded = new Set();
    for (const entry of entries) {
      if (entry.children.length && entry.depth <= 1) expanded.add(entry.node.id);
    }
    if (entries.some((entry) => entry.node.id === "ws-documents")) {
      expanded.add("ws-documents");
    }
    return expanded;
  }

  function expandAncestors(entry) {
    let parent = entry.parent;
    while (parent) {
      state.expanded.add(parent.id);
      const { byId } = flatten(state.data.tree);
      parent = byId.get(parent.id)?.parent || null;
    }
  }

  function collectStats(tree) {
    const { entries } = flatten(tree);
    const requirements = entries.flatMap(({ node }) =>
      Array.isArray(node.requirements) ? node.requirements : []
    );
    const requirementsByStatus = Object.fromEntries(
      STATUSES.map((status) => [status, requirements.filter((item) => item.status === status).length])
    );
    return {
      nodes: entries.length,
      requirements: requirements.length,
      requirementsByStatus
    };
  }

  function validateBrowserMap(data) {
    const errors = [];
    const nodeIds = new Set();
    const requirementIds = new Set();

    function checkEvidence(list, owner) {
      if (!Array.isArray(list) || list.length === 0) {
        errors.push(`${owner}: 至少需要一条证据`);
        return;
      }
      list.forEach((evidence, index) => {
        const label = `${owner} 的证据[${index}]`;
        if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) {
          errors.push(`${label}: 必须是对象`);
          return;
        }
        if (!asNonEmpty(evidence.path)) {
          errors.push(`${label}: 缺少 path`);
          return;
        }
        const path = evidence.path.trim();
        if (
          path.startsWith("/") ||
          path.startsWith("\\") ||
          /^[A-Za-z]:[\\/]/.test(path) ||
          path.split(/[\\/]/).some((segment) => segment === "..")
        ) {
          errors.push(`${label}: 证据路径必须是仓库内相对路径`);
        }
        for (const field of ["lineStart", "lineEnd"]) {
          if (evidence[field] !== undefined && (!Number.isInteger(evidence[field]) || evidence[field] < 1)) {
            errors.push(`${label}: ${field} 必须是大于 0 的整数`);
          }
        }
        if (evidence.lineStart === undefined && evidence.lineEnd !== undefined) {
          errors.push(`${label}: 指定 lineEnd 时必须同时指定 lineStart`);
        }
        if (
          Number.isInteger(evidence.lineStart) &&
          Number.isInteger(evidence.lineEnd) &&
          evidence.lineEnd < evidence.lineStart
        ) {
          errors.push(`${label}: lineEnd 不能小于 lineStart`);
        }
      });
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { errors: ["文件顶层必须是 JSON 对象"] };
    }
    if (data.schemaVersion !== 1) errors.push("schemaVersion 必须为 1");
    if (!data.project || typeof data.project !== "object" || Array.isArray(data.project)) {
      errors.push("缺少 project 对象");
    } else {
      for (const field of ["name", "repository", "branch", "version", "commit", "capturedAt", "summary"]) {
        if (!asNonEmpty(data.project[field])) errors.push(`project.${field} 必须是非空字符串`);
      }
      if (asNonEmpty(data.project.capturedAt) && !/^\d{4}-\d{2}-\d{2}$/.test(data.project.capturedAt)) {
        errors.push("project.capturedAt 必须使用 YYYY-MM-DD 格式");
      }
    }
    if (!data.tree || typeof data.tree !== "object" || Array.isArray(data.tree)) {
      errors.push("缺少 tree 根节点");
      return { errors };
    }

    function checkNode(node, depth) {
      if (!node || typeof node !== "object" || Array.isArray(node)) {
        errors.push("子节点必须是对象");
        return;
      }
      if (depth > 12) {
        errors.push("节点嵌套超过 12 层");
        return;
      }
      const id = asNonEmpty(node.id) ? node.id : "(缺少 id)";
      const owner = `节点 ${id}`;
      if (!asNonEmpty(node.id)) errors.push("存在缺少 id 的节点");
      else {
        if (!/^[a-z0-9][a-z0-9-]*$/.test(node.id)) errors.push(`${owner}: id 只能用小写字母、数字和连字符`);
        if (nodeIds.has(node.id)) errors.push(`${owner}: 节点 id 重复`);
        nodeIds.add(node.id);
      }
      if (!asNonEmpty(node.title)) errors.push(`${owner}: 缺少 title`);
      if (!KINDS.includes(node.kind)) errors.push(`${owner}: 非法 kind "${node.kind}"`);
      if (!STATUSES.includes(node.status)) errors.push(`${owner}: 非法 status "${node.status}"`);
      if (!REACHABILITIES.includes(node.reachability)) {
        errors.push(`${owner}: 非法 reachability "${node.reachability}"`);
      }
      if (!asNonEmpty(node.summary)) errors.push(`${owner}: 缺少 summary`);
      checkEvidence(node.evidence, owner);
      if (node.specRefs !== undefined) {
        if (!Array.isArray(node.specRefs)) errors.push(`${owner}: specRefs 必须是数组`);
        else {
          node.specRefs.forEach((ref, index) => {
            if (!asNonEmpty(ref) || !/^[a-z0-9][a-z0-9/-]*$/.test(ref)) {
              errors.push(`${owner}: specRefs[${index}] 不合法`);
            }
          });
        }
      }
      if (!Array.isArray(node.requirements)) {
        errors.push(`${owner}: requirements 必须是数组`);
      } else {
        node.requirements.forEach((requirement, index) => {
          const reqOwner = `${owner} 的需求[${index}]`;
          if (!requirement || typeof requirement !== "object" || Array.isArray(requirement)) {
            errors.push(`${reqOwner}: 必须是对象`);
            return;
          }
          const rid = asNonEmpty(requirement.id) ? requirement.id : "(缺少 id)";
          const label = `${owner} 的需求 ${rid}`;
          if (!asNonEmpty(requirement.id)) errors.push(`${reqOwner}: 缺少 id`);
          else {
            if (!/^REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(requirement.id)) {
              errors.push(`${label}: 编号必须形如 REQ-AREA-01`);
            }
            if (requirementIds.has(requirement.id)) errors.push(`${label}: 需求编号重复`);
            requirementIds.add(requirement.id);
          }
          if (!asNonEmpty(requirement.title)) errors.push(`${label}: 缺少 title`);
          if (!asNonEmpty(requirement.detail)) errors.push(`${label}: 缺少 detail`);
          if (!STATUSES.includes(requirement.status)) errors.push(`${label}: 非法 status "${requirement.status}"`);
          if (!PRIORITIES.includes(requirement.priority)) {
            errors.push(`${label}: 非法 priority "${requirement.priority}"`);
          }
          checkEvidence(requirement.evidence, label);
        });
      }
      if (!Array.isArray(node.children)) errors.push(`${owner}: children 必须是数组`);
      else node.children.forEach((child) => checkNode(child, depth + 1));
    }

    checkNode(data.tree, 0);
    return { errors };
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      const { errors } = validateBrowserMap(saved);
      if (errors.length) {
        showToast("检测到损坏的本地草稿，已忽略并保留源数据");
        return false;
      }
      state.data = saved;
      state.draft = true;
      state.exported = false;
      return true;
    } catch {
      showToast("读取本地草稿失败，已使用源数据");
      return false;
    }
  }

  function persistDraft() {
    state.draft = true;
    state.exported = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    } catch (error) {
      showToast(`草稿未能写入浏览器：${error.message}`, "error");
    }
    updateChrome();
  }

  function initFilters() {
    elements.statusFilter.innerHTML = [
      `<option value="all">全部状态</option>`,
      ...STATUSES.map((value) => `<option value="${esc(value)}">${esc(LABELS.status[value])}</option>`)
    ].join("");
    elements.reachFilter.innerHTML = [
      `<option value="all">全部可达性</option>`,
      ...REACHABILITIES.map(
        (value) => `<option value="${esc(value)}">${esc(LABELS.reachability[value])}</option>`
      )
    ].join("");
    elements.treeLegend.innerHTML = [
      { className: "", label: "已实现" },
      { className: "partial", label: "部分实现" },
      { className: "planned", label: "待规划" },
      { className: "legacy", label: "历史遗留" }
    ]
      .map(
        (item) =>
          `<span class="legend-item"><span class="legend-dot ${item.className}"></span>${item.label}</span>`
      )
      .join("");
  }

  function updateChrome() {
    elements.modeButton.textContent = state.editMode ? "退出编辑模式" : "进入编辑模式";
    elements.modeButton.setAttribute("aria-pressed", state.editMode ? "true" : "false");
    elements.draftBadge.textContent = !state.draft
      ? "源数据"
      : state.exported
        ? "本地草稿 · 已导出"
        : "本地草稿 · 尚未导出";
    elements.draftBadge.classList.toggle("draft", state.draft);
    elements.resetButton.disabled = !state.draft && !state.editMode;
  }

  function renderHeader() {
    const project = state.data.project;
    document.title = `${project.name} · 菜单需求地图`;
    $("projectTitle").textContent = project.name;
    elements.metaChips.innerHTML = [
      ["版本", project.version],
      ["分支", project.branch],
      ["应用 ID", project.applicationId || "未记录", true],
      ["提交", String(project.commit || "").slice(0, 10), true],
      ["盘点日期", project.capturedAt]
    ]
      .filter((item) => item[1])
      .map(
        ([label, value, mono]) =>
          `<span class="meta-chip${mono ? " mono" : ""}">${esc(label)}<strong>${esc(value)}</strong></span>`
      )
      .join("");
    elements.projectSummary.textContent = project.summary;
    elements.sourceNote.textContent = project.sourceNote;
    const stats = collectStats(state.data.tree);
    const cards = [
      { label: "结构节点", value: stats.nodes, note: "含菜单、分组、文书与候选项", tone: "" },
      { label: "需求条目", value: stats.requirements, note: "每条都有状态、优先级与证据", tone: "" },
      {
        label: "已实现",
        value: stats.requirementsByStatus.implemented,
        note: "当前源码或界面已存在",
        tone: "implemented"
      },
      {
        label: "部分实现",
        value: stats.requirementsByStatus.partial,
        note: "存在但仍有明确缺口",
        tone: "partial"
      },
      {
        label: "待规划",
        value: stats.requirementsByStatus.planned,
        note: "尚未实现，需先确认范围",
        tone: "planned"
      },
      {
        label: "历史遗留",
        value: stats.requirementsByStatus.legacy,
        note: "源码保留但不属于当前主流程",
        tone: "legacy"
      }
    ];
    elements.statsGrid.innerHTML = cards
      .map(
        (card) =>
          `<div class="stat-card ${card.tone}"><span class="stat-label">${esc(card.label)}</span><strong>${card.value}</strong><span class="stat-note">${esc(card.note)}</span></div>`
      )
      .join("");
  }

  function hasActiveFilters() {
    return Boolean(state.query.trim()) || state.status !== "all" || state.reach !== "all";
  }

  function computeMatches() {
    const { entries, byId } = flatten(state.data.tree);
    const query = state.query.trim().toLowerCase();
    const matches = new Set();
    const queryHits = new Map();
    for (const entry of entries) {
      const node = entry.node;
      const requirements = Array.isArray(node.requirements) ? node.requirements : [];
      let nodeTextHit = false;
      if (query) {
        const haystack = [
          node.id,
          node.title,
          node.summary,
          LABELS.kind[node.kind],
          LABELS.status[node.status],
          LABELS.reachability[node.reachability]
        ]
          .join(" ")
          .toLowerCase();
        nodeTextHit = haystack.includes(query);
      }
      let reqHits = 0;
      for (const requirement of requirements) {
        if (!query) {
          reqHits += 1;
          continue;
        }
        const reqText = `${requirement.id} ${requirement.title} ${requirement.detail}`.toLowerCase();
        const evidenceText = (requirement.evidence || [])
          .map((evidence) => `${evidence.path || ""} ${evidence.note || ""}`)
          .join(" ");
        if (reqText.includes(query) || evidenceText.toLowerCase().includes(query)) reqHits += 1;
        else if (nodeTextHit) reqHits += 1;
      }
      const queryMatch = !query || nodeTextHit || reqHits > 0;
      const statusMatch =
        state.status === "all" ||
        node.status === state.status ||
        requirements.some((requirement) => requirement.status === state.status);
      const reachMatch = state.reach === "all" || node.reachability === state.reach;
      if (queryMatch && statusMatch && reachMatch) {
        matches.add(node.id);
        queryHits.set(node.id, reqHits);
      }
    }
    const visible = new Set(matches);
    for (const id of matches) {
      let parent = byId.get(id)?.parent;
      while (parent) {
        visible.add(parent.id);
        parent = byId.get(parent.id)?.parent || null;
      }
    }
    return { entries, byId, matches, visible, queryHits };
  }

  function renderTree(result) {
    const { byId, matches, visible, queryHits } = result;
    const filtering = hasActiveFilters();
    if (!visible.has(state.selectedId)) {
      const first = result.entries.find((entry) => matches.has(entry.node.id));
      if (first) state.selectedId = first.node.id;
    }

    function renderNode(node) {
      if (!visible.has(node.id)) return "";
      const entry = byId.get(node.id);
      const childHtml = node.children.map(renderNode).filter(Boolean).join("");
      const hasVisibleChildren = Boolean(childHtml);
      const isExpanded = !hasVisibleChildren || state.expanded.has(node.id) || filtering;
      const isSelected = state.selectedId === node.id;
      const isContext = filtering && !matches.has(node.id);
      const requirements = Array.isArray(node.requirements) ? node.requirements : [];
      const countLabel = state.query.trim() && (queryHits.get(node.id) || 0) > 0
        ? `${queryHits.get(node.id)} 条命中`
        : `${requirements.length} 项`;
      let chevron = `<span class="node-chevron placeholder" aria-hidden="true">▸</span>`;
      if (hasVisibleChildren && filtering) {
        chevron = `<span class="node-chevron expanded" aria-hidden="true">▸</span>`;
      } else if (hasVisibleChildren) {
        chevron = `<button class="node-chevron${isExpanded ? " expanded" : ""}" type="button" data-tree-action="toggle" data-node-id="${esc(node.id)}" aria-label="${isExpanded ? "收起" : "展开"} ${esc(node.title)}" aria-expanded="${isExpanded}">▸</button>`;
      }
      return `<li class="${isContext ? "context" : ""}">
        <div class="node-row">
          ${chevron}
          <button class="node-main${isSelected ? " selected" : ""}" type="button" data-tree-action="select" data-node-id="${esc(node.id)}" aria-current="${isSelected ? "true" : "false"}">
            <span class="node-dot status-${esc(node.status)}" aria-hidden="true"></span>
            <span class="node-copy">
              <span class="node-title">${esc(node.title)}</span>
              <span class="node-meta">${esc(LABELS.kind[node.kind] || node.kind)} · ${esc(LABELS.status[node.status] || node.status)}<span class="node-count">${esc(countLabel)}</span></span>
            </span>
          </button>
        </div>
        ${hasVisibleChildren && isExpanded ? `<ul class="tree-children">${childHtml}</ul>` : ""}
      </li>`;
    }

    const html = visible.has(state.data.tree.id) ? renderNode(state.data.tree) : "";
    elements.tree.innerHTML = html ? `<ul>${html}</ul>` : "";
    elements.treeEmpty.hidden = matches.size > 0;
    const stats = collectStats(state.data.tree);
    elements.resultCount.textContent = filtering
      ? `${matches.size} 个节点匹配 · 共 ${stats.nodes} 个节点`
      : `${stats.nodes} 个节点 · ${stats.requirements} 条需求`;
  }

  function formatEvidenceLabel(evidence) {
    if (
      evidence.lineStart &&
      evidence.lineEnd &&
      evidence.lineEnd !== evidence.lineStart
    ) {
      return `${evidence.path}:${evidence.lineStart}-${evidence.lineEnd}`;
    }
    if (evidence.lineStart) return `${evidence.path}:${evidence.lineStart}`;
    return evidence.path;
  }

  function evidenceHref(evidence) {
    try {
      const encoded = evidence.path
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");
      return `../../${encoded}`;
    } catch {
      return "#";
    }
  }

  function formatEvidenceText(evidence) {
    let target = evidence.path;
    if (evidence.lineStart) {
      target += `:${evidence.lineStart}`;
      if (evidence.lineEnd && evidence.lineEnd !== evidence.lineStart) {
        target += `-${evidence.lineEnd}`;
      }
    }
    return evidence.note ? `${target} | ${evidence.note}` : target;
  }

  function parseEvidenceText(text) {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) throw new Error("至少需要一条证据");
    return lines.map((line, index) => {
      const separator = line.indexOf("|");
      const left = (separator >= 0 ? line.slice(0, separator) : line).trim();
      const note = separator >= 0 ? line.slice(separator + 1).trim() : "";
      if (!left) throw new Error(`第 ${index + 1} 行缺少证据路径`);
      const match = left.match(/^(.*?):(\d+)(?:-(\d+))?$/);
      const evidencePath = (match ? match[1] : left).trim();
      if (!evidencePath) throw new Error(`第 ${index + 1} 行缺少证据路径`);
      if (
        evidencePath.startsWith("/") ||
        evidencePath.startsWith("\\") ||
        /^[A-Za-z]:[\\/]/.test(evidencePath) ||
        evidencePath.split(/[\\/]/).some((segment) => segment === "..")
      ) {
        throw new Error(`第 ${index + 1} 行必须使用仓库内相对路径`);
      }
      const evidence = { path: evidencePath };
      if (match) {
        const start = Number(match[2]);
        const end = match[3] ? Number(match[3]) : start;
        if (!Number.isInteger(start) || start < 1) {
          throw new Error(`第 ${index + 1} 行起始行号无效`);
        }
        if (!Number.isInteger(end) || end < start) {
          throw new Error(`第 ${index + 1} 行结束行号无效`);
        }
        evidence.lineStart = start;
        evidence.lineEnd = end;
      }
      if (note) evidence.note = note;
      return evidence;
    });
  }

  function specRefsFromText(text) {
    const refs = Array.from(
      new Set(
        text
          .split(/[\s,，]+/)
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
    for (const ref of refs) {
      if (!/^[a-z0-9][a-z0-9/-]*$/.test(ref)) {
        throw new Error(`OpenSpec 能力路径不合法：${ref}`);
      }
    }
    return refs;
  }

  function statusBadge(status) {
    return `<span class="badge status-${esc(status)}">${esc(LABELS.status[status] || status)}</span>`;
  }

  function reachBadge(reachability) {
    return `<span class="badge reach">${esc(LABELS.reachability[reachability] || reachability)}</span>`;
  }

  function priorityBadge(priority) {
    return `<span class="badge priority-${esc(priority)}">优先级：${esc(LABELS.priority[priority] || priority)}</span>`;
  }

  function renderEvidenceCards(list) {
    return `<div class="evidence-list">${list
      .map((evidence) => {
        const label = formatEvidenceLabel(evidence);
        return `<div class="evidence-card">
          <span class="evidence-icon" aria-hidden="true">Ln</span>
          <div class="evidence-copy">
            <a class="evidence-link" href="${esc(evidenceHref(evidence))}" target="_blank" rel="noopener">${esc(label)}</a>
            ${evidence.note ? `<p class="evidence-note">${esc(evidence.note)}</p>` : ""}
          </div>
        </div>`;
      })
      .join("")}</div>`;
  }

  function renderRequirementEvidence(list) {
    return `<div class="req-evidence">${list
      .map((evidence) => {
        const label = formatEvidenceLabel(evidence);
        return `<div class="req-evidence-line"><a href="${esc(evidenceHref(evidence))}" target="_blank" rel="noopener">${esc(label)}</a>${evidence.note ? ` — ${esc(evidence.note)}` : ""}</div>`;
      })
      .join("")}</div>`;
  }

  function nodeOptions(values, labels, selected) {
    return values
      .map(
        (value) =>
          `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(labels[value] || value)}</option>`
      )
      .join("");
  }

  function renderEditPanel(entry) {
    const node = entry.node;
    return `<details class="edit-panel">
      <summary>编辑节点信息与证据</summary>
      <form class="node-edit-form">
        <div class="form-grid">
          <label class="field">
            <span>节点标题</span>
            <input name="title" type="text" value="${esc(node.title)}" required>
          </label>
          <label class="field">
            <span>节点类型 / 实现状态 / 可达性</span>
            <span class="inline-selects">
              <select name="kind" aria-label="节点类型">${nodeOptions(KINDS, LABELS.kind, node.kind)}</select>
              <select name="status" aria-label="实现状态">${nodeOptions(STATUSES, LABELS.status, node.status)}</select>
              <select name="reachability" aria-label="可达性">${nodeOptions(REACHABILITIES, LABELS.reachability, node.reachability)}</select>
            </span>
          </label>
          <label class="field full">
            <span>说明：这个节点是什么、对谁可见、边界在哪里</span>
            <textarea name="summary" rows="3" required>${esc(node.summary)}</textarea>
          </label>
          <label class="field full">
            <span>源码 / 文档证据（每行一条）</span>
            <textarea name="evidence" rows="4" required>${esc((node.evidence || []).map(formatEvidenceText).join("\n"))}</textarea>
            <small class="field-hint">格式：仓库相对路径:起始行-结束行 | 说明。行号可以省略；写回后由命令行再次校验文件与行号是否存在。</small>
          </label>
          <label class="field full">
            <span>关联 OpenSpec 能力（逗号或空格分隔，可留空）</span>
            <input name="specRefs" type="text" value="${esc((node.specRefs || []).join(", "))}" placeholder="例如：inpatient-navigation">
          </label>
        </div>
        <div class="form-actions">
          <button class="button button-primary button-small" type="button" data-action="save-node">保存节点</button>
          <span class="danger-note">编辑只写入当前浏览器草稿，不会直接改仓库文件。</span>
          <button class="button button-danger button-small" type="button" data-action="delete-node"${entry.parent ? "" : " disabled"}>删除节点</button>
        </div>
      </form>
    </details>`;
  }

  function renderRequirementCard(requirement, index, total) {
    const editOpen = state.openReqEdit === requirement.id ? " open" : "";
    const editForm = state.editMode
      ? `<details class="req-edit" data-req-edit-id="${esc(requirement.id)}"${editOpen}>
          <summary>编辑这项需求</summary>
          <form class="req-edit-form">
            <div class="form-grid">
              <label class="field">
                <span>需求标题</span>
                <input name="title" type="text" value="${esc(requirement.title)}" required>
              </label>
              <label class="field">
                <span>需求编号</span>
                <input name="id" type="text" value="${esc(requirement.id)}" pattern="REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*" required>
              </label>
              <label class="field">
                <span>实现状态</span>
                <select name="status">${nodeOptions(STATUSES, LABELS.status, requirement.status)}</select>
              </label>
              <label class="field">
                <span>优先级</span>
                <select name="priority">${nodeOptions(PRIORITIES, LABELS.priority, requirement.priority)}</select>
              </label>
              <label class="field full">
                <span>行为说明</span>
                <textarea name="detail" rows="3" required>${esc(requirement.detail)}</textarea>
              </label>
              <label class="field full">
                <span>证据（每行一条：仓库相对路径:起始行-结束行 | 说明）</span>
                <textarea name="evidence" rows="3" required>${esc((requirement.evidence || []).map(formatEvidenceText).join("\n"))}</textarea>
              </label>
            </div>
            <div class="form-actions">
              <button class="button button-primary button-small" type="button" data-action="save-req" data-req-id="${esc(requirement.id)}">保存需求</button>
              <span class="danger-note">${index + 1} / ${total}</span>
              <button class="button button-danger button-small" type="button" data-action="delete-req" data-req-id="${esc(requirement.id)}">删除需求</button>
            </div>
          </form>
        </details>`
      : "";
    return `<article class="req-card status-${esc(requirement.status)}" data-requirement-id="${esc(requirement.id)}">
      <div class="req-head">
        <span class="req-id">${esc(requirement.id)}</span>
        ${statusBadge(requirement.status)}
        ${priorityBadge(requirement.priority)}
      </div>
      <h4 class="req-title">${esc(requirement.title)}</h4>
      <p class="req-detail">${esc(requirement.detail)}</p>
      ${renderRequirementEvidence(requirement.evidence || [])}
      ${editForm}
    </article>`;
  }

  function renderDetail(result) {
    const { byId, matches, visible } = result;
    const entry = byId.get(state.selectedId);
    if (!entry || !visible.has(state.selectedId)) {
      elements.detailContent.innerHTML = `<div class="empty-state">
        <strong>当前筛选没有可显示的节点</strong>
        <span>调整搜索词或筛选条件后再试。</span>
      </div>`;
      return;
    }
    const node = entry.node;
    const chain = [];
    let cursor = entry;
    while (cursor) {
      chain.unshift(cursor);
      cursor = cursor.parent ? byId.get(cursor.parent.id) : null;
    }
    const breadcrumbs = chain
      .map((item, index) => {
        const isLast = index === chain.length - 1;
        const separator = index ? `<span class="crumb-separator" aria-hidden="true">/</span>` : "";
        return isLast
          ? `${separator}<span class="crumb current" aria-current="page">${esc(item.node.title)}</span>`
          : `${separator}<button class="crumb" type="button" data-action="select-node" data-node-id="${esc(item.node.id)}">${esc(item.node.title)}</button>`;
      })
      .join("");
    const childIndex = entry.parent
      ? entry.parent.children.findIndex((child) => child.id === node.id)
      : -1;
    const siblings = entry.parent ? entry.parent.children : [];
    const canMoveUp = childIndex > 0;
    const canMoveDown = childIndex >= 0 && childIndex < siblings.length - 1;
    const requirements = Array.isArray(node.requirements) ? node.requirements : [];
    const requirementStats = collectStats({ ...node, children: [] }).requirementsByStatus;
    const actionButtons = [
      `<button class="button button-secondary button-small" type="button" data-action="copy-path">复制路径</button>`,
      state.editMode
        ? `<button class="button button-secondary button-small" type="button" data-action="move-up"${canMoveUp ? "" : " disabled"}>上移</button>
           <button class="button button-secondary button-small" type="button" data-action="move-down"${canMoveDown ? "" : " disabled"}>下移</button>
           <button class="button button-primary button-small" type="button" data-action="add-child">新增子节点</button>`
        : ""
    ].join("");
    const specHtml = Array.isArray(node.specRefs) && node.specRefs.length
      ? `<div class="spec-row"><span>关联 OpenSpec 能力</span>${node.specRefs
          .map(
            (ref) =>
              `<a class="spec-chip" href="../../openspec/specs/${esc(ref)}/spec.md" target="_blank" rel="noopener">${esc(ref)}</a>`
          )
          .join("")}</div>`
      : "";
    const childrenHtml = entry.children.length
      ? `<div class="child-grid">${entry.children
          .map(
            (child) =>
              `<button class="child-card" type="button" data-action="select-node" data-node-id="${esc(child.id)}" data-scroll-detail="true">
                <span class="node-dot status-${esc(child.status)}" aria-hidden="true"></span>
                <span class="child-title">${esc(child.title)}</span>
                <span class="badge status-${esc(child.status)}">${esc(LABELS.status[child.status] || child.status)}</span>
                <span class="child-arrow" aria-hidden="true">›</span>
              </button>`
          )
          .join("")}</div>`
      : `<div class="empty-block">此节点是最末级，没有子节点。</div>`;
    const requirementsHtml = requirements.length
      ? requirements
          .map((requirement, index) =>
            renderRequirementCard(requirement, index, requirements.length)
          )
          .join("")
      : `<div class="empty-block">此节点还没有单独的功能需求。${state.editMode ? "可在下方添加。" : "进入编辑模式可添加。"}</div>`;
    elements.detailContent.innerHTML = `
      <div class="detail-topper">
        <span class="panel-kicker">SELECTED NODE</span>
        <button class="copy-path" type="button" data-action="copy-path">复制完整路径</button>
      </div>
      <nav class="breadcrumbs" aria-label="节点路径">${breadcrumbs}</nav>
      <div class="detail-title-row">
        <div>
          <h2>${esc(node.title)}</h2>
          <div class="badge-row">
            <span class="badge">${esc(LABELS.kind[node.kind] || node.kind)}</span>
            ${statusBadge(node.status)}
            ${reachBadge(node.reachability)}
          </div>
        </div>
        <div class="detail-actions">${actionButtons}</div>
      </div>
      <p class="lead">${esc(node.summary)}</p>
      <div class="meta-grid">
        <div class="meta-card"><span>节点 ID</span><strong>${esc(node.id)}</strong></div>
        <div class="meta-card"><span>层级</span><strong>第 ${entry.depth + 1} 层</strong></div>
        <div class="meta-card"><span>子节点</span><strong>${entry.children.length} 个</strong></div>
        <div class="meta-card"><span>需求</span><strong>${requirements.length} 条${requirements.length ? ` · ${requirements.filter((req) => req.status === "implemented").length} 条已实现` : ""}</strong></div>
      </div>
      ${specHtml}
      ${state.editMode ? `<div class="edit-callout"><span aria-hidden="true">✎</span><span>正在编辑本地草稿。可修改节点、新增子节点与需求；完成后导出 JSON，覆盖 <code>tools/menu-map/data/menu-map.json</code>，再运行 <code>npm run menu-map:build</code>。刷新页面不会丢失草稿，但清空浏览器数据会丢失，所以请及时导出。</span></div>` : ""}
      ${state.editMode ? renderEditPanel(entry) : ""}
      <section class="detail-section">
        <div class="section-heading"><h3>源码与文档证据</h3><span class="section-count">${(node.evidence || []).length} 条 · 点击可查看原文件</span></div>
        ${renderEvidenceCards(node.evidence || [])}
      </section>
      <section class="detail-section">
        <div class="section-heading">
          <h3>功能需求</h3>
          <span class="section-count">${requirements.length} 条${requirements.length ? ` · 已实现 ${requirementStats.implemented} · 部分 ${requirementStats.partial} · 待规划 ${requirementStats.planned} · 历史 ${requirementStats.legacy}` : ""}</span>
        </div>
        <div class="req-list">${requirementsHtml}</div>
        ${state.editMode ? `<div class="form-actions"><button class="button button-secondary button-small" type="button" data-action="add-req">＋ 为这个节点添加需求</button></div>` : ""}
      </section>
      <section class="detail-section">
        <div class="section-heading"><h3>直接子节点</h3><span class="section-count">${entry.children.length} 个</span></div>
        ${childrenHtml}
      </section>`;
  }

  function renderResults() {
    const result = computeMatches();
    if (state.autoSelectMatch) {
      if (hasActiveFilters()) {
        const first = result.entries.find((entry) => result.matches.has(entry.node.id));
        if (first) state.selectedId = first.node.id;
      }
      state.autoSelectMatch = false;
    }
    renderTree(result);
    renderDetail(result);
  }

  function renderAll() {
    renderHeader();
    updateChrome();
    renderResults();
  }

  function selectNode(id, scrollDetail = false) {
    const { byId } = flatten(state.data.tree);
    const entry = byId.get(id);
    if (!entry) return;
    state.selectedId = id;
    expandAncestors(entry);
    renderResults();
    if (scrollDetail && window.innerWidth <= 940) {
      elements.detail.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function uniqueNodeId() {
    const ids = new Set(flatten(state.data.tree).entries.map((entry) => entry.node.id));
    let index = 1;
    while (ids.has(`new-node-${index}`)) index += 1;
    return `new-node-${index}`;
  }

  function uniqueRequirementId() {
    const ids = new Set(
      flatten(state.data.tree).entries.flatMap((entry) =>
        (entry.node.requirements || []).map((requirement) => requirement.id)
      )
    );
    let index = 1;
    while (ids.has(`REQ-NEW-${String(index).padStart(2, "0")}`)) index += 1;
    return `REQ-NEW-${String(index).padStart(2, "0")}`;
  }

  function makePlanningEvidence(note) {
    return [{ path: DATA_PATH, note }];
  }

  function addChildNode() {
    const entry = currentEntry();
    if (!entry) return;
    const id = uniqueNodeId();
    const child = {
      id,
      title: "新菜单 / 新功能节点",
      kind: "page",
      status: "planned",
      reachability: "planned",
      summary: "请说明这个节点的目的、入口位置和实现边界。",
      evidence: makePlanningEvidence("在菜单需求地图中新增的规划节点，待补充实现证据"),
      requirements: [],
      children: []
    };
    entry.node.children.push(child);
    state.expanded.add(entry.node.id);
    state.selectedId = id;
    state.editMode = true;
    performMutation("已新增子节点，请修改标题、说明和需求");
  }

  function addRequirement() {
    const entry = currentEntry();
    if (!entry) return;
    const id = uniqueRequirementId();
    entry.node.requirements.push({
      id,
      title: "新需求（请修改）",
      detail: "请描述用户可观察的行为、边界和验收标准。",
      status: "planned",
      priority: "should",
      evidence: makePlanningEvidence("在菜单需求地图中新增的规划项，待补充实现证据")
    });
    state.openReqEdit = id;
    performMutation("已添加需求，请在展开的表单中填写");
    const editor = document.querySelector(`[data-req-edit-id="${cssEscape(id)}"]`);
    if (editor) {
      editor.open = true;
      editor.scrollIntoView({ behavior: "smooth", block: "center" });
      const titleInput = editor.querySelector('input[name="title"]');
      if (titleInput) titleInput.focus({ preventScroll: true });
    }
    state.openReqEdit = null;
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(value);
    return String(value).replace(/[^a-zA-Z0-9_-]/g, (character) => `\\${character}`);
  }

  function performMutation(message) {
    persistDraft();
    renderResults();
    if (message) showToast(message);
  }

  function saveNode(form) {
    const entry = currentEntry();
    if (!entry) return;
    const title = form.elements.title.value.trim();
    const summary = form.elements.summary.value.trim();
    if (!title) {
      showToast("节点标题不能为空", "error");
      form.elements.title.focus();
      return;
    }
    if (!summary) {
      showToast("节点说明不能为空", "error");
      form.elements.summary.focus();
      return;
    }
    let evidence;
    let specRefs;
    try {
      evidence = parseEvidenceText(form.elements.evidence.value);
      specRefs = specRefsFromText(form.elements.specRefs.value);
    } catch (error) {
      showToast(error.message, "error");
      return;
    }
    Object.assign(entry.node, {
      title,
      summary,
      kind: form.elements.kind.value,
      status: form.elements.status.value,
      reachability: form.elements.reachability.value,
      evidence,
      specRefs
    });
    performMutation("节点已更新到本地草稿");
  }

  function saveRequirement(form, requirementId) {
    const entry = currentEntry();
    const requirement = entry?.node.requirements.find((item) => item.id === requirementId);
    if (!requirement) return;
    const title = form.elements.title.value.trim();
    const detail = form.elements.detail.value.trim();
    const id = form.elements.id.value.trim();
    if (!title) {
      showToast("需求标题不能为空", "error");
      form.elements.title.focus();
      return;
    }
    if (!detail) {
      showToast("行为说明不能为空", "error");
      form.elements.detail.focus();
      return;
    }
    if (!/^REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(id)) {
      showToast("需求编号必须形如 REQ-AREA-01", "error");
      form.elements.id.focus();
      return;
    }
    if (
      id !== requirementId &&
      flatten(state.data.tree).entries.some((candidate) =>
        (candidate.node.requirements || []).some(
          (item) => item !== requirement && item.id === id
        )
      )
    ) {
      showToast(`需求编号 ${id} 已经存在`, "error");
      form.elements.id.focus();
      return;
    }
    let evidence;
    try {
      evidence = parseEvidenceText(form.elements.evidence.value);
    } catch (error) {
      showToast(error.message, "error");
      return;
    }
    Object.assign(requirement, {
      id,
      title,
      detail,
      status: form.elements.status.value,
      priority: form.elements.priority.value,
      evidence
    });
    state.openReqEdit = null;
    performMutation("需求已更新到本地草稿");
  }

  function deleteRequirement(requirementId) {
    const entry = currentEntry();
    const index = entry?.node.requirements.findIndex((item) => item.id === requirementId) ?? -1;
    if (index < 0) return;
    const requirement = entry.node.requirements[index];
    if (!window.confirm(`删除需求 ${requirement.id}「${requirement.title}」？\n此操作只会修改本地草稿。`)) return;
    entry.node.requirements.splice(index, 1);
    performMutation("需求已从本地草稿删除");
  }

  function deleteNode() {
    const entry = currentEntry();
    if (!entry || !entry.parent) return;
    const requirementCount = (entry.node.requirements || []).length;
    const childCount = entry.children.length;
    if (
      !window.confirm(
        `删除节点「${entry.node.title}」？\n它会连同 ${childCount} 个子节点和 ${requirementCount} 条需求一起从草稿移除。`
      )
    ) {
      return;
    }
    const parentEntry = flatten(state.data.tree).byId.get(entry.parent.id);
    const index = parentEntry.node.children.findIndex((child) => child.id === entry.node.id);
    if (index >= 0) parentEntry.node.children.splice(index, 1);
    state.selectedId = parentEntry.node.id;
    performMutation("节点及其下级已从本地草稿删除");
  }

  function moveNode(direction) {
    const entry = currentEntry();
    if (!entry || !entry.parent) return;
    const parentEntry = flatten(state.data.tree).byId.get(entry.parent.id);
    const siblings = parentEntry.node.children;
    const index = siblings.findIndex((child) => child.id === entry.node.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= siblings.length) return;
    [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
    performMutation(direction < 0 ? "节点已上移" : "节点已下移");
  }

  async function exportJson() {
    const text = JSON.stringify(state.data, null, 2) + "\n";
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: "menu-map.json",
          types: [
            {
              description: "菜单需求地图 JSON",
              accept: { "application/json": [".json"] }
            }
          ]
        });
        const writable = await handle.createWritable();
        await writable.write(text);
        await writable.close();
        state.exported = true;
        updateChrome();
        showToast("已保存导出文件；请覆盖 tools/menu-map/data/menu-map.json 后重新构建");
        return;
      } catch (error) {
        if (error && error.name === "AbortError") {
          showToast("已取消导出");
          return;
        }
      }
    }
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "menu-map.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    state.exported = true;
    updateChrome();
    showToast("已发起导出；若浏览器询问下载方式请选择“保存”，再覆盖 tools/menu-map/data/menu-map.json");
  }

  async function importJsonFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const { errors } = validateBrowserMap(parsed);
      if (errors.length) {
        const preview = errors.slice(0, 12).map((error) => `• ${error}`).join("\n");
        const more = errors.length > 12 ? `\n…另有 ${errors.length - 12} 项` : "";
        window.alert(`导入失败，当前草稿保持不变：\n\n${preview}${more}`);
        return;
      }
      state.data = parsed;
      state.selectedId = parsed.tree.id;
      state.expanded = defaultExpanded(parsed);
      state.editMode = false;
      state.query = "";
      state.status = "all";
      state.reach = "all";
      elements.searchInput.value = "";
      elements.statusFilter.value = "all";
      elements.reachFilter.value = "all";
      state.draft = true;
      state.exported = false;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
      } catch (error) {
        showToast(`导入成功，但草稿未能写入浏览器：${error.message}`, "error");
      }
      renderAll();
      showToast("JSON 已导入为本地草稿，请检查后导出并写回仓库");
    } catch (error) {
      window.alert(`导入失败，当前草稿保持不变：\n\n${error.message}`);
    }
  }

  function resetToSource() {
    if (!window.confirm("恢复源数据？\n当前浏览器里的本地草稿会被移除，尚未导出的修改将丢失。")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    state.data = clone(sourceData);
    state.selectedId = sourceData.tree.id;
    state.expanded = defaultExpanded(sourceData);
    state.editMode = false;
    state.query = "";
    state.status = "all";
    state.reach = "all";
    state.draft = false;
    state.exported = false;
    state.autoSelectMatch = false;
    state.openReqEdit = null;
    elements.searchInput.value = "";
    elements.statusFilter.value = "all";
    elements.reachFilter.value = "all";
    renderAll();
    showToast("已恢复为随页面打包的源数据");
  }

  async function copyPath() {
    const entry = currentEntry();
    if (!entry) return;
    const text = entry.pathLabel;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        showToast("已复制完整路径");
        return;
      }
    } catch {}
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      textarea.remove();
      showToast(ok ? "已复制完整路径" : "复制失败，请手动选择路径", ok ? "ok" : "error");
    } catch {
      showToast("复制失败，请手动选择路径", "error");
    }
  }

  elements.tree.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-tree-action]");
    if (!button) return;
    const id = button.dataset.nodeId;
    if (button.dataset.treeAction === "toggle") {
      if (state.expanded.has(id)) state.expanded.delete(id);
      else state.expanded.add(id);
      renderResults();
      return;
    }
    if (button.dataset.treeAction === "select") selectNode(id);
  });

  elements.detail.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "select-node") {
      selectNode(button.dataset.nodeId, button.dataset.scrollDetail === "true");
    } else if (action === "copy-path") {
      copyPath();
    } else if (action === "add-child") {
      addChildNode();
    } else if (action === "add-req") {
      addRequirement();
    } else if (action === "delete-node") {
      deleteNode();
    } else if (action === "move-up") {
      moveNode(-1);
    } else if (action === "move-down") {
      moveNode(1);
    } else if (action === "save-node") {
      saveNode(button.closest("form"));
    } else if (action === "save-req") {
      saveRequirement(button.closest("form"), button.dataset.reqId);
    } else if (action === "delete-req") {
      deleteRequirement(button.dataset.reqId);
    }
  });

  elements.modeButton.addEventListener("click", () => {
    state.editMode = !state.editMode;
    state.openReqEdit = null;
    updateChrome();
    const result = computeMatches();
    renderTree(result);
    renderDetail(result);
    showToast(
      state.editMode
        ? "已进入编辑模式。修改只会写入浏览器草稿，请及时导出 JSON。"
        : "已退出编辑模式，草稿仍然保留在浏览器中"
    );
  });

  elements.exportButton.addEventListener("click", exportJson);
  elements.importButton.addEventListener("click", () => {
    elements.importInput.value = "";
    elements.importInput.click();
  });
  elements.importInput.addEventListener("change", () => {
    importJsonFile(elements.importInput.files?.[0]);
  });
  elements.resetButton.addEventListener("click", resetToSource);
  elements.collapseAllButton.addEventListener("click", () => {
    const { entries } = flatten(state.data.tree);
    state.expanded = new Set(
      entries.filter((entry) => entry.children.length && entry.depth <= 1).map((entry) => entry.node.id)
    );
    renderResults();
    showToast("已折叠到一级菜单");
  });
  elements.searchInput.addEventListener("input", () => {
    state.query = elements.searchInput.value;
    state.autoSelectMatch = true;
    renderResults();
  });
  elements.statusFilter.addEventListener("change", () => {
    state.status = elements.statusFilter.value;
    state.autoSelectMatch = true;
    renderResults();
  });
  elements.reachFilter.addEventListener("change", () => {
    state.reach = elements.reachFilter.value;
    state.autoSelectMatch = true;
    renderResults();
  });

  initFilters();
  loadDraft();
  state.selectedId = state.data.tree.id;
  state.expanded = defaultExpanded(state.data);
  renderAll();
})();
