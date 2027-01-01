# Proposal

## Why

“医键住院管理”已经迭代到 4.0-test35，但菜单入口、WebView 工作台、历史页面和旧文档之间出现了明显漂移：有些功能只存在于文档，有些页面仍保留源码却已无法从主导航到达。长时间离开项目后，仅靠记忆或 README 已无法可靠地回答“下一级菜单是什么、这个入口已经实现到什么程度、下一步应该实现什么”。

## What Changes

- 新增一个离线可用的“菜单需求地图”工具：以版本化的 JSON 描述任意层级的菜单/功能节点、实现状态、可达性、源码证据和待实现需求。
- 生成一个单文件可直接打开的交互页面，支持树形浏览、搜索、状态筛选、节点详情、源码证据查看，以及浏览器内新增/编辑节点与需求、导入导出草稿。
- 生成 Markdown 版本，便于在 GitHub 上阅读和与 OpenSpec 对照。
- 用该工具对 `medical-record-app-v4` 做首轮盘点：覆盖当前可达菜单、9 类病历文书、历史遗留页面，以及当前代码中确实存在的候选缺口。
- 将当前可从启动器到达的一级/二级菜单和关键行为固化为 `inpatient-navigation` 基线规格，后续功能变更以它为对照。
- 引入项目级 OpenSpec 2.5.0 配置和本变更的 proposal、spec、design、tasks；不修改 Android 业务代码，不推送远端。

## Capabilities

### New Capabilities

- `menu-requirements-map`: 以结构化、可校验、可编辑的方式重建并展示应用多级菜单及其功能需求，同时保留每项判断的源码或文档证据。
- `inpatient-navigation`: 记录 4.0-test35 当前可达的住院患者、病历工作台和设置菜单契约，作为后续增改功能的基线。

### Modified Capabilities

无。本变更只新增开发者工具，不改变 Android 应用的既有行为。

## Impact

- 新增 `tools/menu-map/`、`docs/menu-map/` 和 `docs/OPENSPEC-WORKFLOW.md`。
- 根目录新增 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`，仅用于本地文档/规格工具链，不参与 Android 构建。
- 新增 `openspec/` 与 `.agents/skills/`，由 OpenSpec CLI 生成。
- 不改动 `android/` 下的源码、资源或 APK；不向 GitHub 推送。
