# Design

## Context

目标是让维护者在离开项目后，不依赖运行 APK 或记住旧文档，也能从源码快照恢复菜单结构。当前项目没有 Node 运行时依赖，也没有规格目录；应用界面由 Android 原生 Activity 与一个内置 WebView 页面共同组成，历史文档与 4.0-test35 的代码状态并不一致。范围与行为契约见 proposal.md 和 specs/。

## Goals / Non-Goals

**Goals:**
- 用一份人类可读的 JSON 描述多级菜单、功能组、文书类型、历史页面和候选待办。
- 生成无需服务器、无需网络、可通过 `file://` 直接打开的单文件浏览/编辑页面，以及易读的 Markdown 报告。
- 每项“已实现/历史/待规划”的判断都能回溯到源码或文档的具体行，并在构建时验证这些证据仍然存在。
- 让用户可在浏览器内继续增补菜单和需求，并导入/导出草稿，之后用一次命令写回仓库。

**Non-Goals:**
- 不替代 OpenSpec 的规范正文；地图负责索引、状态与规划，OpenSpec 负责可验收的行为契约。
- 不读取 APK 或在运行时反射 Activity；首版证据来自源码与文档，并由维护者校对。
- 不在浏览器内直接写仓库文件，不引入数据库、账号或云同步。
- 不修改 Android 应用行为，不实现候选待办中的临床功能。

## Decisions

### 1. 用树形 JSON 而不是从代码自动反推

Activity、XML、WebView 中的按钮并不能完整表达“为什么存在、是否可达、下一步做什么”。自动解析会把历史死代码误当菜单，也无法区分功能分组和导航节点。因此以人工校对过的 `tools/menu-map/data/menu-map.json` 为单一事实源，每项附源码证据，由构建器检查证据是否存在。

### 2. 菜单节点是嵌套树，顺序由数组定义

每个节点包含 `id`、`title`、`kind`、`status`、`reachability`、`summary`、`evidence`、可选 `specRefs`、`requirements` 和 `children`。使用嵌套结构而不是 `parentId` 表，使移动、导出和人工阅读更直接；构建器递归遍历即可，不会出现父节点悬空。列表顺序就是页面和 Markdown 中的顺序。

### 3. 单文件 HTML 使用内联 CSS、JS 和 JSON

生成器把样式、脚本和转义后的源数据嵌入 `docs/menu-map/menu-map.html`。这样浏览器不需要读取旁边文件，避免 `file://` 下的 fetch/CORS 限制，也便于发给别人或归档。代价是 HTML 体积较大、不能直接编辑模板；因此模板、样式和脚本仍拆在 `tools/menu-map/web/`，生成物不手改。

### 4. 编辑采用“浏览器草稿 → 导出 JSON → 写回源文件”流程

浏览器没有仓库写入权限，因此编辑只更新内存并保存到 `localStorage`。用户导出整份 JSON 后覆盖 `tools/menu-map/data/menu-map.json`，再运行构建。导入与新增节点先做浏览器侧结构校验，非法导入保留旧数据；源码证据行号与文件存在性由构建器在写回后严格校验。

### 5. 状态、可达性和证据分开

`status` 回答“行为是否存在”，`reachability` 回答“用户能否从当前应用到达”，`evidence` 回答“凭什么这样判断”。因此“源码存在但无法到达”用 `status: implemented` + `reachability: not-linked` 表示；旧文档描述、当前代码没有的候选功能用 `status: planned` + `reachability: planned`。页面、Markdown 和统计都按这两个维度展示，避免把历史代码算进当前导航。

### 6. 校验用 Node 内置模块，测试用 node:test

除 OpenSpec CLI 外不增加运行时依赖；文件、JSON、测试和 HTTP 预览都使用 Node 标准库。这样工具不会给 Android 构建增加 Gradle 依赖，且离线可运行。`--check` 比较预期输出与磁盘内容，确保用户修改数据后不会忘记重新生成页面。

## Risks / Trade-offs

- [源码行号会随 Android 改动漂移] → 证据绑定到当前快照；构建器对越界行号报错，后续 Android 变更应同步更新地图并重新生成。
- [人工盘点可能漏掉隐藏入口] → 用“可达性”字段和“历史遗留”分支显式暴露不确定性，并在文档中说明来源快照与复核方法，而不是把推断伪装成事实。
- [浏览器导入只能校验结构，不能校验文件存在] → 导出后必须运行 `npm run menu-map:check`；构建器会完成磁盘校验，失败则不生成成功产物。
- [localStorage 草稿可能长期未写回] → 页面明显显示“草稿”和“已修改”状态；命令行检查只能看到文件，文档提醒以导出的 JSON 为准。
- [单文件 HTML 体积随数据增长] → 当前规模只有几十个节点，内联成本可接受；若未来超过数千需求，再拆分为静态站点。

## Migration Plan

1. 安装 Node 依赖并保留 OpenSpec 配置与技能。
2. 构建初始数据、页面和 Markdown，运行测试、`--check` 与 OpenSpec 严格校验。
3. 用户决定采纳后，把改动提交到 `medical-record-app-v4` 分支；本流程不自动推送。
4. 回滚只需删除新增的工具、生成物、Node 配置、OpenSpec 配置与变更目录；Android 源码未改动。
