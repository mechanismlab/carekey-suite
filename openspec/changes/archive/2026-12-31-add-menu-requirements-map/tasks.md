# Tasks

## 1. 基础与源数据

- [x] 1.1 安装并初始化 OpenSpec 2.5.0，确认 `openspec status --change add-menu-requirements-map` 能读取本变更
- [x] 1.2 从 `medical-record-app-v4` 的 Activity、布局、Manifest、WebView 和旧文档整理节点与证据，写出 `tools/menu-map/data/menu-map.json`
- [x] 1.3 在源数据中区分当前可达菜单、九类文书、历史未接入页面、候选待办和研发工具，并确保每个节点与需求都有证据

## 2. 构建与生成

- [x] 2.1 实现 `tools/menu-map/lib.mjs` 的结构校验与树遍历，覆盖重复 ID、非法枚举、缺证据、空标题和证据文件/行号
- [x] 2.2 实现 `tools/menu-map/build.mjs`，生成单文件 `docs/menu-map/menu-map.html` 与 `docs/menu-map/MENU-MAP.md`，并支持 `--check`
- [x] 2.3 运行构建与 `--check`，验证生成物存在、离线 HTML 内容无外链依赖且 Markdown 包含全部节点

## 3. 浏览与规划界面

- [x] 3.1 在 `tools/menu-map/web/` 实现树形浏览、全文搜索、状态与可达性筛选、节点详情、展开折叠和移动端布局
- [x] 3.2 实现编辑模式：新增子节点、上下移动、修改与删除节点、增删改需求与证据
- [x] 3.3 实现 localStorage 草稿、JSON 导入导出、恢复源数据和结构校验，确认非法导入不覆盖当前数据
- [x] 3.4 实现 `tools/menu-map/serve.mjs` 本地预览，并验证页面既有统计数字、也显示每个需求的编号、状态与证据

## 4. 验证与说明

- [x] 4.1 用 `node:test` 覆盖合法数据、重复 ID、非法状态、缺证据、证据越界、`--check` 漂移与 HTML 单文件输出
- [x] 4.2 用真实浏览器通过 `file://` 打开生成页，核对树选择、搜索、筛选、编辑草稿和导出下载
- [x] 4.3 编写 `tools/menu-map/README.md` 的构建/检查/写回流程，以及 `docs/OPENSPEC-WORKFLOW.md` 的日常规格工作流
- [x] 4.4 运行 `npm run menu-map:test`、`npm run menu-map:check` 和 `openspec validate --all --strict`，并记录结果

## 5. 集成复核

- [x] 5.1 复核地图中的版本、提交号、菜单路径与证据行号对应当前源码，确认候选待办没有被标为已实现
- [x] 5.2 检查最终差异仅包含工具、文档、OpenSpec 与 Node 配置，确认 `android/` 未被改动

## Workflow follow-up

- 用户审阅后，按 OpenSpec 归档流程归档本变更并同步主规格。
- 用户确认后再提交并推送到 GitHub；本任务不自动执行远端操作。
