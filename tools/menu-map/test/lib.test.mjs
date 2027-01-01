import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildOutputs,
  collectStats,
  findOutputDrift,
  flattenNodes,
  renderHtml,
  renderMarkdown,
  validateMap,
  writeOutputs,
} from "../lib.mjs";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, "../../..");

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createFixture(t) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "carekey-menu-map-"));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(rootDir, "source.md"), "第一行\n第二行\n第三行\n", "utf8");
  const data = {
    schemaVersion: 1,
    project: {
      name: "测试项目",
      repository: "example/test",
      branch: "main",
      version: "1.0.0",
      commit: "0123456789abcdef",
      capturedAt: "2026-12-31",
      summary: "用于测试的菜单需求地图样本。",
    },
    tree: {
      id: "app",
      title: "测试项目",
      kind: "app",
      status: "implemented",
      reachability: "launcher",
      summary: "根节点说明。",
      evidence: [{ path: "source.md", lineStart: 1, lineEnd: 2, note: "根证据" }],
      requirements: [
        {
          id: "REQ-APP-01",
          title: "启动项目",
          detail: "用户打开后能看到首页。",
          status: "implemented",
          priority: "must",
          evidence: [{ path: "source.md", lineStart: 2, lineEnd: 3 }],
        },
      ],
      children: [
        {
          id: "child-page",
          title: "子页面",
          kind: "page",
          status: "planned",
          reachability: "planned",
          summary: "子节点说明。",
          evidence: [{ path: "source.md", lineStart: 3 }],
          requirements: [
            {
              id: "REQ-CHILD-01",
              title: "计划中的行为",
              detail: "尚未实现，但已记录边界。",
              status: "planned",
              priority: "should",
              evidence: [{ path: "source.md", note: "规划记录" }],
            },
          ],
          children: [],
        },
      ],
    },
  };
  return { rootDir, data };
}

test("flattenNodes 计算完整路径、父子关系和需求统计", () => {
  const { rootDir, data } = createFixture({ after() {} });
  try {
    const { entries, byId } = flattenNodes(data.tree);
    assert.equal(entries.length, 2);
    assert.equal(entries[1].pathLabel, "测试项目 / 子页面");
    assert.equal(entries[1].depth, 1);
    assert.equal(entries[1].parent.id, "app");
    assert.equal(byId.get("child-page").node.id, "child-page");
    const stats = collectStats(data.tree);
    assert.equal(stats.nodes, 2);
    assert.equal(stats.requirements, 2);
    assert.deepEqual(stats.requirementsByStatus, {
      implemented: 1,
      partial: 0,
      planned: 1,
      legacy: 0,
    });
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test("validateMap 接受合法数据并校验证据行号", (t) => {
  const { rootDir, data } = createFixture(t);
  const result = validateMap(data, { rootDir });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test("validateMap 聚合节点、状态、证据和需求错误", (t) => {
  const { rootDir, data } = createFixture(t);
  const broken = clone(data);
  broken.tree.children[0].id = "app";
  broken.tree.children[0].status = "done";
  broken.tree.children[0].evidence = [];
  broken.tree.children[0].requirements[0].id = "REQ-APP-01";
  broken.tree.evidence[0].lineEnd = 99;
  broken.tree.requirements[0].evidence[0].path = "missing.md";
  const result = validateMap(broken, { rootDir });
  const joined = result.errors.join("\n");
  assert.match(joined, /节点 id 重复/);
  assert.match(joined, /非法 status "done"/);
  assert.match(joined, /至少需要一条证据/);
  assert.match(joined, /需求编号重复/);
  assert.match(joined, /超出 source\.md 的总行数/);
  assert.match(joined, /文件不存在 missing\.md/);
  assert.ok(result.errors.length >= 6);
});

test("validateMap 拒绝缺失树、非法枚举、坏路径与错误需求编号", (t) => {
  const { rootDir, data } = createFixture(t);
  const missingTree = clone(data);
  delete missingTree.tree;
  assert.match(validateMap(missingTree, { rootDir }).errors.join("\n"), /缺少 tree/);

  const badValues = clone(data);
  badValues.tree.kind = "unknown";
  badValues.tree.reachability = "nowhere";
  badValues.tree.requirements[0].priority = "urgent";
  badValues.tree.requirements[0].id = "bad-id";
  badValues.tree.requirements[0].evidence[0].path = "../outside.md";
  const result = validateMap(badValues, { rootDir });
  const joined = result.errors.join("\n");
  assert.match(joined, /非法 kind/);
  assert.match(joined, /非法 reachability/);
  assert.match(joined, /非法 priority/);
  assert.match(joined, /编号必须形如/);
  assert.match(joined, /必须位于仓库内/);
});

test("validateMap 在 checkEvidence=false 时跳过磁盘证据检查", (t) => {
  const { rootDir, data } = createFixture(t);
  const inMemory = clone(data);
  inMemory.tree.evidence[0].path = "does-not-exist.md";
  assert.equal(validateMap(inMemory, { rootDir }).errors.length, 1);
  assert.deepEqual(validateMap(inMemory, { rootDir, checkEvidence: false }).errors, []);
});

test("renderMarkdown 包含路径、状态、优先级和证据链接", (t) => {
  const { data } = createFixture(t);
  const markdown = renderMarkdown(data);
  assert.match(markdown, /测试项目 · 菜单需求地图/);
  assert.match(markdown, /测试项目 \/ 子页面/);
  assert.match(markdown, /REQ-CHILD-01/);
  assert.match(markdown, /计划中的行为/);
  assert.match(markdown, /source\.md:2-3/);
  assert.match(markdown, /\*\*功能需求\*\*/);
  assert.match(markdown, /待规划/);
});

test("renderHtml 内联样式、脚本和数据并转义结束标签", (t) => {
  const { data } = createFixture(t);
  const unsafeData = clone(data);
  unsafeData.project.summary = "测试 <script>alert(1)</script> 摘要";
  const template =
    "<!doctype html><html><head><title>{{TITLE}}</title><style>{{STYLES}}</style></head>" +
    "<body><article>{{TITLE}}</article><script id=\"source\" type=\"application/json\">{{SOURCE_JSON}}</script>" +
    "<script>{{APP_SCRIPT}}</script></body></html>";
  const html = renderHtml(unsafeData, {
    template,
    styles: "body{color:#176c5b}",
    appScript: 'const closing = "</script>";',
  });
  assert.match(html, /<title>测试项目<\/title>/);
  assert.ok(html.includes("<style>body{color:#176c5b}</style>"));
  assert.ok(html.includes('id="source"'));
  assert.ok(!html.includes("{{"));
  assert.ok(!html.includes("<script src="));
  assert.ok(!html.includes("<link rel="));
  assert.ok(html.includes("<\\/script>"));
  assert.ok(!html.includes("测试 <script>alert(1)</script>"));
  assert.ok(html.includes("\\u003cscript\\u003ealert(1)\\u003c/script\\u003e"));
});

test("writeOutputs 与 findOutputDrift 能发现缺失和陈旧生成物", (t) => {
  const { rootDir } = createFixture(t);
  const outputs = [{ relativePath: "docs/demo/out.html", content: "<p>v1</p>\n" }];
  assert.match(findOutputDrift(rootDir, outputs).join("\n"), /尚未生成/);
  writeOutputs(rootDir, outputs);
  assert.deepEqual(findOutputDrift(rootDir, outputs), []);
  outputs[0].content = "<p>v2</p>\n";
  assert.match(findOutputDrift(rootDir, outputs).join("\n"), /不一致/);
});

test("真实项目数据可以构建为单文件离线页面和 Markdown", () => {
  const result = buildOutputs({ rootDir: repoRoot });
  assert.deepEqual(result.errors, []);
  assert.equal(result.outputs.length, 2);
  assert.ok(result.stats.nodes >= 30);
  assert.ok(result.stats.requirements >= 80);
  const html = result.outputs.find((item) => item.relativePath.endsWith("menu-map.html")).content;
  const markdown = result.outputs.find((item) => item.relativePath.endsWith("MENU-MAP.md")).content;
  assert.match(html, /医键住院管理 · 菜单需求地图/);
  assert.match(html, /id="tree"/);
  assert.ok(!html.includes("<script src="));
  assert.ok(!html.includes("<link rel=\"stylesheet\""));
  assert.ok(!html.includes("{{"));
  assert.match(markdown, /## 下一步候选/);
  assert.match(markdown, /REQ-MAP-01/);
});
