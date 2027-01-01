# 医键住院管理的 OpenSpec 工作流

这份文档给长时间离开项目后的维护者使用：先恢复上下文，再选一个功能，按 OpenSpec 从“为什么做”走到“怎么验收”，最后更新菜单需求地图，避免再次出现“旧文档说有、代码里其实没有”的漂移。

## 当前基础

- 项目：`mechanismlab/carekey-suite`，分支 `medical-record-app-v4`，本快照 `4.0-test35`；
- OpenSpec CLI：`@fission-ai/openspec@2.5.0`，以项目开发依赖安装；配置在 `openspec/config.yaml`，语言为 `zh-CN`，技能在 `.agents/skills/`；
- 已归档的变更：
  - `openspec/changes/archive/2026-12-31-add-menu-requirements-map/`：菜单需求地图与导航基线；
  - `openspec/changes/archive/2026-12-31-refine-consent-treatment-plans/`：手术同意书治疗方案与三个生成模块；
- 中文 OpenSpec 主规格在归档后位于 `openspec/specs/`：
  - `inpatient-navigation/spec.md`：4.0-test35 当前可达菜单的基线；
  - `menu-requirements-map/spec.md`：菜单需求地图工具的行为契约；
  - `surgical-consent/spec.md`：手术同意书的治疗方案输入、三个模块、长度校验与旧文书兼容；
- 菜单需求地图：`docs/menu-map/menu-map.html` 与 `docs/menu-map/MENU-MAP.md`，由 `tools/menu-map/data/menu-map.json` 生成；
- 手术同意书规则测试：`pnpm consent:test`，说明见 `tools/consent-document/README.md`；
- 与 AI 协作时，可按当前 AI 工具的规则调用 `openspec-propose`、`openspec-continue-change`、`openspec-archive-change` 等技能；也可以只用下列 CLI 命令。

所有 OpenSpec 命令都在仓库根目录执行。本机 Node 不在系统 PATH 时，先把 Node 所在目录加入 `PATH`。

下文以 pnpm 为例；若使用 npm，把 `pnpm <script>` 换成 `npm run <script>`，把 `pnpm exec openspec` 换成 `npx openspec` 即可。

## 第 1 步：恢复上下文（10 分钟）

1. 打开 `docs/menu-map/menu-map.html`，先看统计和“下一步候选”分支；
2. 点击一个候选，读它的说明、证据和需求，确认现状到底在哪里；
3. 读对应的 OpenSpec 主规格（归档后）和 `openspec/config.yaml`；
4. 如果只是要找入口，不要先改代码。先确认该功能是：
   - 当前可达菜单（`reachability: navigation` / `launcher`）；
   - 历史页面（`not-linked` / `legacy-only` / `notification`）；
   - 候选（`planned`）；
   - 还是只是旧文档写过，当前代码没有。

检查当前状态：

```bash
pnpm exec openspec list
pnpm exec openspec list --specs
pnpm exec openspec validate --all --strict
pnpm menu-map:check
pnpm consent:test
```

## 第 2 步：选一个候选，先写变更而不是直接改 Android

以地图里的候选“补全患者住院档案”为例，仅作流程演示，不代表已经决定实现：

```bash
pnpm exec openspec new change restore-patient-profile-fields
```

然后按产物顺序读说明并填写：

```bash
pnpm exec openspec status --change restore-patient-profile-fields --json
pnpm exec openspec instructions proposal --change restore-patient-profile-fields --json
pnpm exec openspec instructions specs --change restore-patient-profile-fields --json
pnpm exec openspec instructions design --change restore-patient-profile-fields --json
pnpm exec openspec instructions tasks --change restore-patient-profile-fields --json
```

四类产物各自的职责：

| 产物 | 必须回答的问题 |
| --- | --- |
| `proposal.md` | 为什么现在做？改什么、不改什么？影响哪些能力和代码？ |
| `specs/<capability>/spec.md` | 用户可观察的行为是什么？至少一个 WHEN/THEN 场景；修改旧能力时使用 `MODIFIED Requirements`，不要新建近似能力 |
| `design.md` | 技术边界、存储兼容、迁移、风险与取舍；实现细节不要写进规格 |
| `tasks.md` | 小到可一次完成的任务，每项写明如何验证 |

本工具已把当前菜单固化为 `inpatient-navigation` 基线。若新功能只是补充现有菜单下的行为，通常修改该能力或新增一个更聚焦的能力；若改变“用户从首页如何到达它”，必须在规格里写出新的导航场景。

## 第 3 步：实现、验证、更新地图

1. 严格按 `tasks.md` 实现，先完成最小可验收行为；
2. 验证：

```bash
pnpm exec openspec validate <change-name> --strict
pnpm menu-map:check
pnpm consent:test
```

3. 如果新增了菜单、页面、按钮或需求，先在浏览器打开 `menu-map.html`：
   - 进入编辑模式；
   - 为对应一级菜单新增子节点或需求；
   - 把状态从 `planned` 改成 `partial` / `implemented`，补源码证据；
   - 导出 JSON，覆盖 `tools/menu-map/data/menu-map.json`；
   - 运行 `pnpm menu-map:build` 和 `pnpm menu-map:check`。

不要只改 HTML：HTML 和 Markdown 都是生成物。也不要把新功能只加到地图而不写 OpenSpec 场景。

## 第 4 步：实现完成后归档

确认任务全部完成、测试通过、文档更新后：

```bash
pnpm exec openspec validate <change-name> --strict
pnpm exec openspec archive <change-name> --yes
pnpm exec openspec validate --all --strict
pnpm consent:test
```

归档会把变更里的 `ADDED` / `MODIFIED` / `REMOVED` 合并到 `openspec/specs/`，并把变更移到 `openspec/changes/archive/`。随后重新运行 `pnpm menu-map:check`，确认地图中的 `specRefs` 路径仍对应已存在的主规格。

## 状态与门槛

- 日志、聊天记录、旧 README 只是线索，不是现状证据；
- “源码里有类”不等于“菜单可达”；地图的可达性字段必须诚实；
- “候选”不等于“承诺”：进入实现前先有已确认的 OpenSpec 变更；
- 不把真实患者身份信息、Token 或病历正文写进公开 Issue、规格或截图；
- 涉及真实临床使用前，先完成机构授权、隐私与安全评估、权限审计和临床验证。

## 常见问题

**应该改哪个规格？**

菜单结构或入口行为改 `inpatient-navigation`；地图工具自身的行为改 `menu-requirements-map`。具体某个临床功能可以另起一个聚焦能力，不要把所有内容都塞进导航规格。

**为什么地图不是 OpenSpec 规格？**

地图适合索引“菜单层级、实现状态、可达性、证据、候选”。OpenSpec 规格适合表达“必须满足的可验收行为”。两者互相链接，但不能用一个替代另一个。

**地图里有旧文档提到的“出院办理”，现在能直接用吗？**

不能。它位于“下一步候选”，当前首页、患者表单和 Repository 都没有完整的出院办理流程。先写 OpenSpec 变更并实现，再把地图状态改为已实现。
