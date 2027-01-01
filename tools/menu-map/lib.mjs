import fs from "node:fs";
import path from "node:path";

export const SCHEMA_VERSION = 1;
export const KINDS = [
  "app",
  "menu",
  "page",
  "section",
  "workflow",
  "document",
  "legacy",
  "backlog",
  "tool",
];
export const STATUSES = ["implemented", "partial", "planned", "legacy"];
export const REACHABILITIES = [
  "launcher",
  "navigation",
  "notification",
  "legacy-only",
  "not-linked",
  "planned",
  "external-tool",
];
export const PRIORITIES = ["must", "should", "could"];

export const LABELS = {
  kind: {
    app: "应用",
    menu: "菜单",
    page: "页面",
    section: "功能分组",
    workflow: "流程",
    document: "文书",
    legacy: "历史遗留",
    backlog: "候选",
    tool: "研发工具",
  },
  status: {
    implemented: "已实现",
    partial: "部分实现",
    planned: "待规划",
    legacy: "历史遗留",
  },
  reachability: {
    launcher: "启动器入口",
    navigation: "界面导航可达",
    notification: "仅通知可打开",
    "legacy-only": "仅旧页面可达",
    "not-linked": "未接入导航",
    planned: "待规划",
    "external-tool": "App 外工具",
  },
  priority: {
    must: "必须",
    should: "应该",
    could: "可以",
  },
};

const REQUIRED_PROJECT_FIELDS = [
  "name",
  "repository",
  "branch",
  "version",
  "commit",
  "capturedAt",
  "summary",
];

export function flattenNodes(tree) {
  const entries = [];
  const byId = new Map();

  function visit(node, depth, parent, trail) {
    if (!node || typeof node !== "object") return;
    const pathLabels = [...trail, node.title || "(未命名)"];
    const entry = {
      node,
      depth,
      parent: parent || null,
      byId,
      pathLabels,
      pathLabel: pathLabels.join(" / "),
      children: Array.isArray(node.children) ? node.children : [],
    };
    entries.push(entry);
    if (typeof node.id === "string" && !byId.has(node.id)) {
      byId.set(node.id, entry);
    }
    entry.children.forEach((child) => visit(child, depth + 1, node, pathLabels));
  }

  visit(tree, 0, null, []);
  return { entries, byId };
}

export function collectStats(tree) {
  const { entries } = flattenNodes(tree);
  const requirements = entries.flatMap(({ node }) =>
    Array.isArray(node.requirements) ? node.requirements : []
  );
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  const reachability = Object.fromEntries(
    REACHABILITIES.map((value) => [value, 0])
  );
  for (const { node } of entries) {
    if (node.status in byStatus) byStatus[node.status] += 1;
    if (node.reachability in reachability) reachability[node.reachability] += 1;
  }
  return {
    nodes: entries.length,
    requirements: requirements.length,
    requirementsByStatus: Object.fromEntries(
      STATUSES.map((status) => [
        status,
        requirements.filter((item) => item.status === status).length,
      ])
    ),
    nodesByStatus: byStatus,
    nodesByReachability: reachability,
  };
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function makeLineCounter(rootDir) {
  const cache = new Map();
  return (absolutePath) => {
    if (cache.has(absolutePath)) return cache.get(absolutePath);
    const text = fs.readFileSync(absolutePath, "utf8");
    const lines = text.split(/\r?\n/);
    if (lines.length && lines[lines.length - 1] === "") lines.pop();
    const count = lines.length;
    cache.set(absolutePath, count);
    return count;
  };
}

function validateEvidenceList(
  list,
  owner,
  rootDir,
  countLines,
  checkEvidence,
  errors
) {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`${owner}: 至少需要一条证据（evidence）`);
    return;
  }
  list.forEach((evidence, index) => {
    const label = `${owner} 的证据[${index}]`;
    if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) {
      errors.push(`${label}: 必须是对象`);
      return;
    }
    if (!isNonEmptyString(evidence.path)) {
      errors.push(`${label}: 缺少 path`);
      return;
    }
    const abs = path.resolve(rootDir, evidence.path);
    const relative = path.relative(rootDir, abs);
    if (
      path.isAbsolute(evidence.path) ||
      relative.startsWith("..") ||
      path.isAbsolute(relative)
    ) {
      errors.push(`${label}: 证据路径必须位于仓库内，当前为 ${evidence.path}`);
      return;
    }
    const start = evidence.lineStart;
    const end = evidence.lineEnd;
    if (start !== undefined || end !== undefined) {
      const startInvalid = start !== undefined && (!Number.isInteger(start) || start < 1);
      const endInvalid = end !== undefined && (!Number.isInteger(end) || end < 1);
      if (startInvalid) {
        errors.push(`${label}: lineStart 必须是大于 0 的整数`);
      }
      if (endInvalid) {
        errors.push(`${label}: lineEnd 必须是大于 0 的整数`);
      }
      if (start === undefined && end !== undefined) {
        errors.push(`${label}: 指定 lineEnd 时必须同时指定 lineStart`);
      }
      if (
        Number.isInteger(start) &&
        Number.isInteger(end) &&
        end < start
      ) {
        errors.push(`${label}: lineEnd(${end}) 不能小于 lineStart(${start})`);
      }
    }
    if (!checkEvidence) return;
    let stat;
    try {
      stat = fs.statSync(abs);
    } catch {
      errors.push(`${label}: 文件不存在 ${evidence.path}`);
      return;
    }
    if (!stat.isFile()) {
      errors.push(`${label}: 证据不是文件 ${evidence.path}`);
      return;
    }
    if (start === undefined && end === undefined) return;
    let lineCount;
    try {
      lineCount = countLines(abs);
    } catch (error) {
      errors.push(`${label}: 无法读取 ${evidence.path}（${error.message}）`);
      return;
    }
    if (Number.isInteger(start) && start > lineCount) {
      errors.push(
        `${label}: lineStart(${start}) 超出 ${evidence.path} 的总行数 ${lineCount}`
      );
    }
    if (Number.isInteger(end) && end > lineCount) {
      errors.push(
        `${label}: lineEnd(${end}) 超出 ${evidence.path} 的总行数 ${lineCount}`
      );
    }
  });
}

export function validateMap(
  data,
  { rootDir = process.cwd(), checkEvidence = true } = {}
) {
  const errors = [];
  const warnings = [];
  const nodeIds = new Set();
  const requirementIds = new Set();

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      errors: ["根对象必须是 JSON 对象"],
      warnings,
      stats: { nodes: 0, requirements: 0 },
    };
  }
  if (data.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion 必须为 ${SCHEMA_VERSION}`);
  }
  const project = data.project;
  if (!project || typeof project !== "object" || Array.isArray(project)) {
    errors.push("缺少 project 对象");
  } else {
    for (const field of REQUIRED_PROJECT_FIELDS) {
      if (!isNonEmptyString(project[field])) {
        errors.push(`project.${field} 必须是非空字符串`);
      }
    }
    if (
      isNonEmptyString(project.capturedAt) &&
      !/^\d{4}-\d{2}-\d{2}$/.test(project.capturedAt)
    ) {
      errors.push("project.capturedAt 必须使用 YYYY-MM-DD 格式");
    }
  }

  const countLines = makeLineCounter(rootDir);
  const active = new WeakSet();
  const maxDepth = 12;

  function validateNode(node, parentId, depth) {
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      errors.push(`${parentId || "根节点"} 的子节点必须是对象`);
      return;
    }
    if (active.has(node)) {
      errors.push(`节点存在循环引用（父节点 ${parentId || "无"}）`);
      return;
    }
    if (depth > maxDepth) {
      errors.push(`节点嵌套超过 ${maxDepth} 层`);
      return;
    }
    active.add(node);
    const id = isNonEmptyString(node.id) ? node.id.trim() : "(缺少 id)";
    const owner = `节点 ${id}`;
    if (!isNonEmptyString(node.id)) {
      errors.push(`${parentId || "根节点"} 的子节点缺少 id`);
    } else {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(node.id)) {
        errors.push(`${owner}: id 只能使用小写字母、数字和连字符`);
      }
      if (nodeIds.has(node.id)) {
        errors.push(`${owner}: 节点 id 重复`);
      }
      nodeIds.add(node.id);
    }
    if (!isNonEmptyString(node.title)) errors.push(`${owner}: 缺少 title`);
    if (!KINDS.includes(node.kind)) {
      errors.push(`${owner}: 非法 kind "${node.kind}"`);
    }
    if (!STATUSES.includes(node.status)) {
      errors.push(`${owner}: 非法 status "${node.status}"`);
    }
    if (!REACHABILITIES.includes(node.reachability)) {
      errors.push(`${owner}: 非法 reachability "${node.reachability}"`);
    }
    if (!isNonEmptyString(node.summary)) errors.push(`${owner}: 缺少 summary`);
    validateEvidenceList(
      node.evidence,
      owner,
      rootDir,
      countLines,
      checkEvidence,
      errors
    );
    if (node.specRefs !== undefined) {
      if (!Array.isArray(node.specRefs)) {
        errors.push(`${owner}: specRefs 必须是数组`);
      } else {
        node.specRefs.forEach((ref, index) => {
          if (
            !isNonEmptyString(ref) ||
            !/^[a-z0-9][a-z0-9/-]*$/.test(ref)
          ) {
            errors.push(`${owner}: specRefs[${index}] 不是合法能力路径 "${ref}"`);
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
        const rid = isNonEmptyString(requirement.id)
          ? requirement.id.trim()
          : "(缺少 id)";
        const label = `${owner} 的需求 ${rid}`;
        if (!isNonEmptyString(requirement.id)) {
          errors.push(`${reqOwner}: 缺少 id`);
        } else {
          if (!/^REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(requirement.id)) {
            errors.push(
              `${label}: 编号必须形如 REQ-AREA-01（大写字母、数字和连字符）`
            );
          }
          if (requirementIds.has(requirement.id)) {
            errors.push(`${label}: 需求编号重复`);
          }
          requirementIds.add(requirement.id);
        }
        if (!isNonEmptyString(requirement.title)) errors.push(`${label}: 缺少 title`);
        if (!isNonEmptyString(requirement.detail)) errors.push(`${label}: 缺少 detail`);
        if (!STATUSES.includes(requirement.status)) {
          errors.push(`${label}: 非法 status "${requirement.status}"`);
        }
        if (!PRIORITIES.includes(requirement.priority)) {
          errors.push(`${label}: 非法 priority "${requirement.priority}"`);
        }
        validateEvidenceList(
          requirement.evidence,
          label,
          rootDir,
          countLines,
          checkEvidence,
          errors
        );
      });
    }

    if (!Array.isArray(node.children)) {
      errors.push(`${owner}: children 必须是数组`);
    } else {
      node.children.forEach((child) => validateNode(child, node.id, depth + 1));
    }
    active.delete(node);
  }

  if (!data.tree || typeof data.tree !== "object" || Array.isArray(data.tree)) {
    errors.push("缺少 tree 根节点");
  } else {
    validateNode(data.tree, null, 0);
  }

  let stats;
  try {
    stats = collectStats(data.tree);
  } catch {
    stats = { nodes: 0, requirements: 0 };
  }
  return { errors, warnings, stats };
}

export function formatEvidenceLabel(evidence) {
  if (evidence.lineStart && evidence.lineEnd && evidence.lineEnd !== evidence.lineStart) {
    return `${evidence.path}:${evidence.lineStart}-${evidence.lineEnd}`;
  }
  if (evidence.lineStart) return `${evidence.path}:${evidence.lineStart}`;
  return evidence.path;
}

export function evidenceHref(evidence, prefix = "../..") {
  return `${prefix}/${evidence.path}`;
}

function mdCell(value) {
  return String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|");
}

function mdHeading(value) {
  return String(value ?? "").replace(/\r?\n/g, " ").trim();
}

function renderEvidenceLine(evidence) {
  const label = formatEvidenceLabel(evidence);
  const note = evidence.note ? ` — ${mdHeading(evidence.note)}` : "";
  return `  - 证据：[${label}](<../../${evidence.path}>)${note}`;
}

export function renderMarkdown(data) {
  const { entries } = flattenNodes(data.tree);
  const stats = collectStats(data.tree);
  const project = data.project;
  const lines = [];
  lines.push(`# ${mdHeading(project.name)} · 菜单需求地图`);
  lines.push("");
  lines.push(`> ${mdHeading(project.summary)}`);
  lines.push("");
  lines.push("| 项目 | 内容 |");
  lines.push("| --- | --- |");
  lines.push(`| 产品 | ${mdCell(project.product)} |`);
  lines.push(`| 仓库 | \`${mdCell(project.repository)}\` |`);
  lines.push(`| 分支 | \`${mdCell(project.branch)}\` |`);
  lines.push(`| 快照版本 | \`${mdCell(project.version)}\` |`);
  lines.push(`| 提交 | \`${mdCell(project.commit)}\` |`);
  lines.push(`| 盘点日期 | ${mdCell(project.capturedAt)} |`);
  lines.push(`| 节点 / 需求 | ${stats.nodes} / ${stats.requirements} |`);
  lines.push("");
  lines.push("## 阅读规则");
  lines.push("");
  lines.push(`> ${mdHeading(project.sourceNote)}`);
  lines.push("");
  lines.push(
    "- **实现状态**回答“行为在源码里是否已经存在”；**可达性**回答“用户能否从当前应用到达”；两者不能互相替代。"
  );
  lines.push(
    "- “功能分组”和“文书”是工作台内的结构，不一定是可点击菜单；“历史遗留”和“下一步候选”不是当前可用功能。"
  );
  lines.push(
    "- 本文件由 `npm run menu-map:build` 生成，请修改 `tools/menu-map/data/menu-map.json`，不要手改生成物。"
  );
  lines.push("");
  lines.push("## 图例");
  lines.push("");
  lines.push(
    `- 实现状态：${STATUSES.map((value) => `${LABELS.status[value]}（\`${value}\`）`).join("、")}`
  );
  lines.push(
    `- 可达性：${REACHABILITIES.map((value) => `${LABELS.reachability[value]}（\`${value}\`）`).join("、")}`
  );
  lines.push(
    `- 优先级：${PRIORITIES.map((value) => `${LABELS.priority[value]}（\`${value}\`）`).join("、")}`
  );
  lines.push("");
  lines.push("## 统计");
  lines.push("");
  lines.push("| 实现状态 | 节点数 | 需求数 |");
  lines.push("| --- | ---: | ---: |");
  for (const status of STATUSES) {
    lines.push(
      `| ${LABELS.status[status]}（\`${status}\`） | ${stats.nodesByStatus[status] || 0} | ${stats.requirementsByStatus[status] || 0} |`
    );
  }
  lines.push("");

  function renderNode(entry) {
    const { node, depth, pathLabel } = entry;
    const heading = "#".repeat(Math.min(6, depth + 1));
    lines.push(`${heading} ${mdHeading(node.title)}`);
    lines.push("");
    lines.push(`- 路径：${mdHeading(pathLabel)}`);
    lines.push(
      `- 类型：${LABELS.kind[node.kind] || node.kind}（\`${node.kind}\`） · 实现状态：${LABELS.status[node.status] || node.status}（\`${node.status}\`） · 可达性：${LABELS.reachability[node.reachability] || node.reachability}（\`${node.reachability}\`）`
    );
    if (Array.isArray(node.specRefs) && node.specRefs.length) {
      lines.push(
        `- 关联 OpenSpec 能力：${node.specRefs.map((ref) => `\`${ref}\``).join("、")}`
      );
    }
    lines.push("");
    lines.push(mdHeading(node.summary));
    lines.push("");
    lines.push("**证据**");
    lines.push("");
    for (const evidence of node.evidence || []) {
      lines.push(renderEvidenceLine(evidence));
    }
    lines.push("");
    lines.push("**功能需求**");
    lines.push("");
    if (!node.requirements || node.requirements.length === 0) {
      lines.push("- （此节点没有单独需求条目）");
      lines.push("");
    } else {
      for (const requirement of node.requirements) {
        lines.push(
          `- \`${requirement.id}\` **${mdHeading(requirement.title)}** — ${LABELS.status[requirement.status] || requirement.status}（\`${requirement.status}\`） · 优先级 ${LABELS.priority[requirement.priority] || requirement.priority}（\`${requirement.priority}\`）`
        );
        lines.push(`  - ${mdHeading(requirement.detail)}`);
        for (const evidence of requirement.evidence || []) {
          lines.push(renderEvidenceLine(evidence));
        }
      }
      lines.push("");
    }
  }

  for (const entry of entries) renderNode(entry);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function replacePlaceholder(template, token, value) {
  if (!template.includes(token)) {
    throw new Error(`模板缺少占位符 ${token}`);
  }
  return template.split(token).join(value);
}

function jsonForScriptTag(data) {
  return JSON.stringify(data, null, 2)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function renderHtml(data, { template, styles, appScript }) {
  let html = template;
  html = replacePlaceholder(html, "{{TITLE}}", escapeHtml(data.project.name));
  html = replacePlaceholder(html, "{{STYLES}}", styles);
  html = replacePlaceholder(
    html,
    "{{APP_SCRIPT}}",
    appScript.replace(/<\/script/gi, "<\\/script")
  );
  html = replacePlaceholder(html, "{{SOURCE_JSON}}", jsonForScriptTag(data));
  return html;
}

export const SOURCE_PATHS = {
  data: "tools/menu-map/data/menu-map.json",
  template: "tools/menu-map/web/template.html",
  styles: "tools/menu-map/web/styles.css",
  appScript: "tools/menu-map/web/app.js",
  htmlOutput: "docs/menu-map/menu-map.html",
  markdownOutput: "docs/menu-map/MENU-MAP.md",
};

export function buildOutputs({ rootDir = process.cwd(), checkEvidence = true } = {}) {
  const dataPath = path.resolve(rootDir, SOURCE_PATHS.data);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  } catch (error) {
    return {
      errors: [`无法读取或解析 ${SOURCE_PATHS.data}: ${error.message}`],
      warnings: [],
      outputs: null,
      stats: { nodes: 0, requirements: 0 },
    };
  }
  const validation = validateMap(data, { rootDir, checkEvidence });
  if (validation.errors.length) {
    return {
      ...validation,
      outputs: null,
    };
  }
  try {
    const template = fs.readFileSync(path.resolve(rootDir, SOURCE_PATHS.template), "utf8");
    const styles = fs.readFileSync(path.resolve(rootDir, SOURCE_PATHS.styles), "utf8");
    const appScript = fs.readFileSync(path.resolve(rootDir, SOURCE_PATHS.appScript), "utf8");
    const html = renderHtml(data, { template, styles, appScript });
    const markdown = renderMarkdown(data);
    return {
      ...validation,
      outputs: [
        { relativePath: SOURCE_PATHS.htmlOutput, content: html },
        { relativePath: SOURCE_PATHS.markdownOutput, content: markdown },
      ],
    };
  } catch (error) {
    return {
      ...validation,
      errors: [...validation.errors, `生成失败: ${error.message}`],
      outputs: null,
    };
  }
}

export function writeOutputs(rootDir, outputs) {
  for (const output of outputs) {
    const absolute = path.resolve(rootDir, output.relativePath);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, output.content, "utf8");
  }
}

export function findOutputDrift(rootDir, outputs) {
  const mismatches = [];
  for (const output of outputs) {
    const absolute = path.resolve(rootDir, output.relativePath);
    if (!fs.existsSync(absolute)) {
      mismatches.push(`${output.relativePath} 尚未生成`);
      continue;
    }
    const current = fs.readFileSync(absolute, "utf8");
    if (current !== output.content) {
      mismatches.push(`${output.relativePath} 与当前数据/模板不一致`);
    }
  }
  return mismatches;
}
