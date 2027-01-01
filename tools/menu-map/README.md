# 菜单需求地图（Menu Requirements Map）

这是一个不进入 Android 构建的本地工具：用一份带源码证据的 JSON 重建“医键住院管理”的每一级菜单和功能，并生成一个可直接双击打开的单文件页面，帮助维护者在长时间离开项目后快速恢复上下文、规划下一步功能。

![菜单需求地图页面预览](../../docs/menu-map/preview.png)

## 立即使用

在仓库根目录执行（本项目锁文件使用 pnpm；若使用 npm，把 `pnpm <script>` 换成 `npm run <script>` 即可）：

```bash
pnpm install
pnpm menu-map:build
```

然后任选一种方式打开：

- 双击 `docs/menu-map/menu-map.html`；
- 或运行 `pnpm menu-map:serve`，打开终端提示的本地地址（默认 `http://127.0.0.1:4173/menu-map.html`）。

页面不需要联网，也不会自动修改仓库。可以直接分享单个 HTML 文件。

其他命令：

```bash
pnpm menu-map:check    # 校验数据，并检查 HTML / Markdown 是否为最新
pnpm menu-map:test     # 运行校验、渲染、漂移与真实数据测试
```

Markdown 版本在 `docs/menu-map/MENU-MAP.md`，适合直接在 GitHub 阅读。

## 页面能做什么

- 按树形结构展开/折叠任意层级，查看节点完整路径；
- 按菜单名、需求编号、需求说明或证据说明搜索；
- 按实现状态和可达性筛选；
- 每个节点查看类型、实现状态、可达性、关联 OpenSpec 能力和源码/文档证据；
- 每条需求查看编号、状态、优先级、行为和证据；
- 进入编辑模式后新增子节点、修改/删除/上下移动节点，增删改需求；
- 草稿自动保存在当前浏览器的 `localStorage`；
- 导出 JSON、从 JSON 导入、恢复页面内置的源数据；非法导入不会覆盖当前数据。

> 浏览器里的修改只是本地草稿，不会直接写仓库。请按下面的“写回流程”操作。

## 写回流程

1. 在页面中进入“编辑模式”，新增或修改菜单、需求和证据。
2. 点击“导出 JSON”，得到 `menu-map.json`。
3. 用它覆盖 `tools/menu-map/data/menu-map.json`。
4. 运行 `pnpm menu-map:build` 重新生成 HTML 和 Markdown。
5. 运行 `pnpm menu-map:check`；如果证据路径或行号失效，按报错修正。
6. 运行 `pnpm exec openspec validate --all --strict`，然后提交改动。

如果只是需要临时试验，不必导出；点击“恢复源数据”会清除当前浏览器的草稿。清空浏览器数据也会丢失草稿，所以规划结果记得导出。

## 数据语义

每个节点都同时回答三个问题：

- `status`：行为是否已在源码里存在，可选 `implemented`、`partial`、`planned`、`legacy`；
- `reachability`：当前用户能否从主导航到达，或是否只存在于旧页面/通知/外部工具；
- `evidence`：凭什么这样判断，指向仓库内的文件和行号。

因此，“源码里有页面”与“菜单里能点到”是两回事。例如旧 `MainActivity` 仍保留键盘工具，但当前首页和设置页没有入口，所以它是 `status: implemented` + `reachability: notification` / `legacy-only`，放在“历史遗留页面”下，不算当前一级菜单。

候选待办统一放在“下一步候选”分支，使用 `status: planned` + `reachability: planned`，不代表已经承诺实现，也不是当前功能。

## 数据文件

源文件是 `tools/menu-map/data/menu-map.json`：

```json
{
  "schemaVersion": 1,
  "project": {
    "name": "医键住院管理",
    "repository": "mechanismlab/carekey-suite",
    "branch": "medical-record-app-v4",
    "version": "4.0-test35",
    "commit": "…",
    "capturedAt": "2026-12-31",
    "summary": "…"
  },
  "tree": {
    "id": "app",
    "title": "医键住院管理",
    "kind": "app",
    "status": "implemented",
    "reachability": "launcher",
    "summary": "…",
    "evidence": [
      { "path": "README.md", "lineStart": 1, "lineEnd": 24, "note": "产品定位" }
    ],
    "requirements": [
      {
        "id": "REQ-APP-01",
        "title": "以住院患者列表作为唯一启动入口",
        "detail": "…",
        "status": "implemented",
        "priority": "must",
        "evidence": [
          { "path": "android/app/src/main/AndroidManifest.xml", "lineStart": 47, "lineEnd": 57 }
        ]
      }
    ],
    "children": []
  }
}
```

枚举：

- 节点类型：`app`、`menu`、`page`、`section`、`workflow`、`document`、`legacy`、`backlog`、`tool`。
- 实现状态：`implemented`、`partial`、`planned`、`legacy`。
- 可达性：`launcher`、`navigation`、`notification`、`legacy-only`、`not-linked`、`planned`、`external-tool`。
- 需求优先级：`must`、`should`、`could`。

约束由 `lib.mjs` 严格执行：

- 节点 ID 小写字母、数字、连字符，全树唯一；需求编号形如 `REQ-AREA-01`，全局唯一；
- 节点和需求都至少有一条证据；
- `children`、`requirements` 必须是数组，层级最多 12 层；
- 证据路径必须在仓库内，文件必须存在；指定的行号必须在文件总行数以内；
- 需求必须有标题、行为说明、合法状态和优先级。

构建失败会一次列出全部可定位的错误并返回非零退出码。

## 浏览器里的证据格式

编辑表单里，每行一条证据：

```text
android/app/src/main/AndroidManifest.xml:47-57 | 启动 Activity 声明
README.md | 产品定位
```

规则：`仓库相对路径[:起始行-结束行] | 说明`。行号和说明可省略。浏览器只能校验格式，写回后 `pnpm menu-map:check` 会校验真实文件和行号。

## 当前首轮盘点包含什么

以 `medical-record-app-v4` 的 `4.0-test35`（提交 `164662babd1b12659cc77b6a419fb77d99743d55`）为快照，地图包含：

- 当前入口：住院患者首页、患者表单、WebView 病历工作台、设置；
- 病历工作台：时间线资料、生成配置、九类文书、草稿/保存、输出到终端；
- 设置：连接配置、输出设置、大模型配置、技能配置、关于；
- 历史遗留：旧键盘页、旧病历编辑页、旧终端设置、按键测试、运行日志；
- 下一步候选：补全患者住院档案、恢复出院办理与病区统计、历史入口去留、临床安全治理基线、同步旧文档；
- 研发工具：这个菜单需求地图本身，关联 OpenSpec 能力 `menu-requirements-map`。

源码比旧文档可靠。例如当前页面只编辑姓名/性别/年龄，当前大模型保存动作不会自动先测试连接，当前文书类型是九类而不是旧列表里的查房/会诊/操作记录。地图把这些差异列成“候选待办”，而不是假装旧文档仍然有效。

## 与 OpenSpec 的关系

- OpenSpec 主规格描述“系统必须表现出的可验收行为”；
- 菜单需求地图描述“菜单层级、实现状态、可达性与证据索引”；
- 先用地图选清一个候选，再把它变成 OpenSpec 变更；实现并验证后，更新地图和规格。

日常流程见仓库的 `docs/OPENSPEC-WORKFLOW.md`。首个变更已经完成并归档在 `openspec/changes/archive/2026-12-31-add-menu-requirements-map/`，主规格位于 `openspec/specs/`。

## 文件结构

```text
tools/menu-map/
  data/menu-map.json      单一事实源
  web/template.html       HTML 骨架
  web/styles.css          页面样式
  web/app.js              浏览、筛选、编辑、导入导出逻辑
  lib.mjs                 校验、遍历、渲染、漂移检查
  build.mjs               构建与 --check 命令
  serve.mjs               本地静态预览
  test/                   node:test 测试
docs/menu-map/
  menu-map.html           生成的单文件离线页面（不要手改）
  MENU-MAP.md             生成的 Markdown（不要手改）
```

## 已知限制

- 这是人工核对过的地图，不是从 APK 或运行界面自动抓取；新增隐藏入口时需要人工补证。
- 源码行号会随 Android 改动漂移，构建会报错提醒，但不会自动修复。
- 浏览器导入只校验结构，不检查证据文件是否存在；必须再运行 `pnpm menu-map:check`。
- 单文件 HTML 内联数据、样式和脚本，节点很多时体积会变大。
- 不负责提交或推送 GitHub，当前仓库也没有配置有效的 GitHub 写凭据。
