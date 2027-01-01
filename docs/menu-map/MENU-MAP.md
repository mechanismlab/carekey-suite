# 医键住院管理 · 菜单需求地图

> Android 本地住院患者管理与临床病历书写辅助工具。当前主导航由住院患者首页、患者表单、WebView 病历工作台和设置页组成；模型与蓝牙 HID 输出均为显式配置后才工作。

| 项目 | 内容 |
| --- | --- |
| 产品 | CareKey Clinical |
| 仓库 | `mechanismlab/carekey-suite` |
| 分支 | `medical-record-app-v4` |
| 快照版本 | `4.0-test35` |
| 提交 | `164662babd1b12659cc77b6a419fb77d99743d55` |
| 盘点日期 | 2026-12-31 |
| 节点 / 需求 | 38 / 96 |

## 阅读规则

> 本图由源码和文档人工盘点，不以运行中的 APK 或旧版 README 代替事实。每个节点的“实现状态”“可达性”和“证据”分别记录：源码中存在不等于当前用户可达，旧文档写过也不等于当前版本仍实现。

- **实现状态**回答“行为在源码里是否已经存在”；**可达性**回答“用户能否从当前应用到达”；两者不能互相替代。
- “功能分组”和“文书”是工作台内的结构，不一定是可点击菜单；“历史遗留”和“下一步候选”不是当前可用功能。
- 本文件由 `npm run menu-map:build` 生成，请修改 `tools/menu-map/data/menu-map.json`，不要手改生成物。

## 图例

- 实现状态：已实现（`implemented`）、部分实现（`partial`）、待规划（`planned`）、历史遗留（`legacy`）
- 可达性：启动器入口（`launcher`）、界面导航可达（`navigation`）、仅通知可打开（`notification`）、仅旧页面可达（`legacy-only`）、未接入导航（`not-linked`）、待规划（`planned`）、App 外工具（`external-tool`）
- 优先级：必须（`must`）、应该（`should`）、可以（`could`）

## 统计

| 实现状态 | 节点数 | 需求数 |
| --- | ---: | ---: |
| 已实现（`implemented`） | 31 | 81 |
| 部分实现（`partial`） | 0 | 1 |
| 待规划（`planned`） | 6 | 6 |
| 历史遗留（`legacy`） | 1 | 8 |

# 医键住院管理

- 路径：医键住院管理
- 类型：应用（`app`） · 实现状态：已实现（`implemented`） · 可达性：启动器入口（`launcher`）
- 关联 OpenSpec 能力：`inpatient-navigation`

当前源码快照 4.0-test35。界面层由 Android 原生 Activity 与一个内置 WebView 工作台组成，数据保存在设备本机。

**证据**

  - 证据：[README.md:1-24](<../../README.md>) — 产品定位与当前功能总览
  - 证据：[android/app/src/main/AndroidManifest.xml:47-57](<../../android/app/src/main/AndroidManifest.xml>) — PatientListActivity 声明为 MAIN/LAUNCHER
  - 证据：[android/app/build.gradle:11-15](<../../android/app/build.gradle>) — applicationId 与当前版本 4.0-test35

**功能需求**

- `REQ-APP-01` **以住院患者列表作为唯一启动入口** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 启动器直接进入住院患者页；旧键盘页不再是启动页。
  - 证据：[android/app/src/main/AndroidManifest.xml:47-57](<../../android/app/src/main/AndroidManifest.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:50-55](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-APP-02` **患者、草稿和文书保存在本机** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 当前实现为本机 SQLite、加密摘要与 WebView localStorage 保存；没有云端同步。
  - 证据：[docs/INPATIENT_APP.md:39-44](<../../docs/INPATIENT_APP.md>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/GeneratedDocumentStore.kt:15-40](<../../android/app/src/main/java/com/hidble/phonekeyboard/GeneratedDocumentStore.kt>)
- `REQ-APP-03` **病历生成必须有可用模型** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 未配置 API Token 或原生桥接不可用时直接阻止生成并提示，不使用演示模板兜底。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:333-388](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1737-1740](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-APP-04` **明确开发原型与临床使用边界** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 界面和文档提示真实临床前需完成机构授权、隐私安全、权限与临床验证；当前不是认证医疗器械。
  - 证据：[README.md:97-101](<../../README.md>)
  - 证据：[android/app/src/main/res/layout/activity_about.xml:151-159](<../../android/app/src/main/res/layout/activity_about.xml>)

## 住院患者（首页）

- 路径：医键住院管理 / 住院患者（首页）
- 类型：菜单（`menu`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

一级首页。用患者卡片代替旧的统计大屏；当前只显示患者总数，不提供旧文档中的病例总数/出院病例数卡片。

**证据**

  - 证据：[android/app/src/main/res/layout/activity_patient_list.xml:119-146](<../../android/app/src/main/res/layout/activity_patient_list.xml>) — 住院患者标题、患者数量与搜索区
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:113-173](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>) — 刷新、过滤和渲染患者卡片

**功能需求**

- `REQ-PAT-01` **显示患者总数和按最近更新排序的患者卡片** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 每张卡片显示姓名首字头像、姓名、性别年龄、状态与已保存文书数量。
  - 证据：[android/app/src/main/res/layout/activity_patient_list.xml:119-145](<../../android/app/src/main/res/layout/activity_patient_list.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:113-160](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-02` **按姓名、性别或年龄即时搜索** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 输入即过滤；无匹配时显示“没有匹配的患者”空状态。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:68-75](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:120-127](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-03` **点击患者卡片直接进入病历工作台** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 当前没有单独的只读患者详情页；点击卡片直接打开 WebView 病历工作台。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:154-183](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-04` **长按患者打开编辑或删除操作** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 底部菜单提供编辑基本信息、彻底删除和取消。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:155-158](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:185-209](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-05` **彻底删除同时清理原生文书与工作台草稿** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 确认后删除患者、已保存文书，并通过隐藏 WebView 清理该患者的输入与文书 localStorage 草稿。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:202-260](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-06` **空列表可载入演示患者** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 仅在没有任何患者时显示“载入演示患者”，提示只用于体验界面。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:87-91](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:162-171](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-07` **顶部显示终端连接状态并支持长按配置** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 每 1.2 秒刷新连接状态；长按状态块打开连接配置。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:83-86](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:263-277](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
- `REQ-PAT-08` **右上角提供设置入口** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 点击齿轮进入设置页。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:80-82](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_patient_list.xml:75-83](<../../android/app/src/main/res/layout/activity_patient_list.xml>)

### 新建 / 编辑患者

- 路径：医键住院管理 / 住院患者（首页） / 新建 / 编辑患者
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

从首页加号新建，或长按患者卡片编辑。当前只暴露三项最小字段，其余数据模型字段仍保留但不能在此表单编辑。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:14-16](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>) — 类注释明确为三字段表单
  - 证据：[android/app/src/main/res/layout/activity_patient_detail.xml:101-210](<../../android/app/src/main/res/layout/activity_patient_detail.xml>) — 姓名、性别、年龄三项输入

**功能需求**

- `REQ-FORM-01` **只填写姓名、性别、年龄三项** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 姓名为文本，性别为男/女/其他，年龄为整数并带“岁”。
  - 证据：[android/app/src/main/res/layout/activity_patient_detail.xml:101-210](<../../android/app/src/main/res/layout/activity_patient_detail.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:89-107](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)
- `REQ-FORM-02` **校验必填项与年龄范围** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 姓名不能为空，性别必选，年龄必须在 0–130 岁之间；错误显示在对应字段或 Toast。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:69-87](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)
- `REQ-FORM-03` **保存时保留未展示的扩展字段** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 病案号、病区、床号、入院日期、诊断、过敏史、状态、主治、科室等沿用已存值或默认值。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:89-107](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)
- `REQ-FORM-04` **返回或取消不保存本次修改** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 顶部返回和底部取消都直接关闭表单。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:45-47](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)

## 病历工作台

- 路径：医键住院管理 / 病历工作台
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

点击患者卡片进入的内置 WebView 双栏工作台。页面本身不是传统菜单；下面按其功能分组和文书类型展开。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:90-125](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>) — WebView 初始化、参数传递与返回处理
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:866-939](<../../android/app/src/main/assets/medical-record-workspace.html>) — 病历书写标题、左侧资料区、右侧输出区和终端按钮

**功能需求**

- `REQ-WS-01` **带入患者姓名与性别年龄上下文** — 已实现（`implemented`） · 优先级 必须（`must`）
  - WebView URL 携带 patientId、patientName、patientMeta，用于标题和按患者保存草稿。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:107-118](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1361-1374](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-WS-02` **固定竖屏并支持从顶部返回首页** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 工作台 Activity 固定 sensorPortrait；顶部返回会 finish 当前 Activity。
  - 证据：[android/app/src/main/AndroidManifest.xml:102-108](<../../android/app/src/main/AndroidManifest.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:121-125](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-WS-03` **在同一个工作台完成资料、生成、保存与输出** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 左侧维护时间线资料，右侧生成结构化文书并保存或通过终端输出。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:866-939](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1085-1086](<../../android/app/src/main/assets/medical-record-workspace.html>)

### 患者相关资料（时间线资料池）

- 路径：医键住院管理 / 病历工作台 / 患者相关资料（时间线资料池）
- 类型：功能分组（`section`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

工作台左栏。医生用自然语言按时间录入事实，模型生成时把全部有效资料当作可用资料池，而不是每份文书都机械引用全部内容。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:866-923](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-IN-01` **新增一条自然语言资料** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 点击悬浮按钮打开输入区，保存为空时提示；有效内容保存为独立资料卡并生成时间戳。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1496-1550](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-IN-02` **资料按原始记录时间升序展示和送模** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 加载与采集上下文时均按 timestamp 排序，时间线形式写入患者资料。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1376-1391](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1756-1765](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-IN-03` **修改资料时保留原记录时间** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 编辑正文后更新内容并保留原 time，Toast 明确提示时间未变。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1520-1533](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1552-1568](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-IN-04` **可删除单条资料并刷新数量** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 删除会同步更新当前患者的 localStorage 资料数组和界面计数。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1570-1584](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-IN-05` **资料草稿按患者保存在本机** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 使用 careflow-record-inputs-{patientId} 键保存；重新打开患者时自动恢复。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1367-1368](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1415-1425](<../../android/app/src/main/assets/medical-record-workspace.html>)

### 生成配置与 AI 生成

- 路径：医键住院管理 / 病历工作台 / 生成配置与 AI 生成
- 类型：功能分组（`section`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

右侧新建文书时打开“新建病历文书 → 生成设置 → 生成进度”三步流程；这些是工作台功能分组，不是独立菜单页。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1095-1196](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1586-1741](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-GEN-01` **从九类文书选择器进入生成配置** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 类型对话框展示九类文书和一个“其他（暂不开放）”禁用项。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1095-1112](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-GEN-02` **本次可勾选输出栏目并至少保留一项** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 栏目来自当前文书类型；全部取消时提示“请至少选择一个输出栏目”并阻止生成。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1653-1705](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-GEN-03` **合并本次补充自然语言资料与全部时间线** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 补充资料随配置提交，并与左侧资料及既往输出一起进入模型上下文。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1706-1728](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:40-47](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-GEN-04` **提供七项可多选的内置写作偏好** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 言简意赅、强化中医辨证、引经据典、增加鉴别诊断、按严重程度分层风险、面向患者通俗解释、仅输出本次新增资料。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1486-1494](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-GEN-05` **按文书类型默认开启或手动开启联网参考** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 入院记录、首次病程、疑难病例讨论默认启用；开关状态随每次生成配置提交，检索资料仅作鉴别参考。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1675-1677](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:353-360](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-GEN-06` **显示生成阶段、进度与失败原因** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 生成期间禁用关闭按钮，按进度更新阶段；失败显示错误且不产生文书。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1778-1808](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:371-386](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-GEN-07` **系统提示词约束不虚构、不占位和中医西医分栏** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 只依据资料生成，不编造症状检查或手术过程；不输出“待补充”等占位；中医辨证与西医依据分栏；医生给出的舌脉和证型优先。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:40-60](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-GEN-08` **可按文书类型记住栏目、提示词和检索设置** — 已实现（`implemented`） · 优先级 可以（`could`）
  - 勾选“记住此文书类型的栏目和提示词”后写入 careflow-medical-output-configs。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1161-1164](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1729-1733](<../../android/app/src/main/assets/medical-record-workspace.html>)

### 病历文书类型

- 路径：医键住院管理 / 病历工作台 / 病历文书类型
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

当前九类开放文书。每类都有固定栏目集合，同类型可生成多份并作为独立标签存在；旧文档中的“查房、会诊、操作记录”等名称已不在当前选择器中。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1350-1360](<../../android/app/src/main/assets/medical-record-workspace.html>) — 九类文书的内部类型与显示名
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1095-1112](<../../android/app/src/main/assets/medical-record-workspace.html>) — 新建病历文书选择器

**功能需求**

- `REQ-DOC-01` **九类文书均可进入各自的生成配置** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 入院记录、首次病程记录、普通病程记录、术前讨论、术前小结、手术记录、手术同意书、出院小结、疑难病例讨论。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1350-1359](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-DOC-02` **同类型可重复生成多份独立文书** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 每份生成结果有独立 id、生成时间和保存状态；标签出现同名时自动加序号。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2628-2651](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-DOC-03` **长按文书标签或在菜单触发后确认删除** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 长按约 650ms 打开删除确认；已保存文书同时从工作台和患者详情删除，未保存文书仅从输出区删除。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2654-2686](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2703-2716](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-DOC-04` **区分未保存草稿与已保存文书** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 已保存标签带圆点；未保存内容持续保留在输出区，只有点击“保存到患者详情”才同步到原生存储。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2643-2645](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2737-2770](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 入院记录

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 入院记录
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

用于首次入院时的综合记录，当前开放 9 个栏目。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1102](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1264-1274](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-ADM-01` **按九个固定栏目生成入院记录** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 主诉、现病史、既往史、个人史、家族史、月经史、生育史、专科查体、辅助检查。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1264-1274](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-DOC-ADM-02` **未提及的常规背景按阴性整理且不虚构关键事实** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 允许“未述特殊”或“未见明确异常”的常规背景；关键症状、查体、检验、手术和风险不得推定正常。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:47-58](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

#### 首次病程记录

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 首次病程记录
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

首次病程记录，强调中医辨病辨证与西医诊断依据分栏，并必须生成诊疗计划。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1103](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1276-1282](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-FIRST-01` **按五个固定栏目生成首次病程记录** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 中医辨病辨证依据、中医鉴别诊断、西医诊断依据、西医鉴别诊断、诊疗计划。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1276-1282](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-DOC-FIRST-02` **中医与西医鉴别严格分栏并生成可执行诊疗计划** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 医生给出的舌脉、中医病名、证型作为权威依据；不得把西医依据混入中医栏目；不得省略诊疗计划或写“待补充”。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:48-57](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

#### 普通病程记录

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 普通病程记录
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

用于反映病情变化、查体、检查、分析和处理计划。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1104](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1294-1299](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-PROG-01` **按五个固定栏目生成普通病程记录** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 病情变化、查体与生命体征、辅助检查、病情分析、诊疗计划；模型依据当前文书目的选择时间线中相关的最新变化。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1294-1299](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1474-1477](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 术前讨论

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 术前讨论
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

围术期风险、应对和特殊术前准备。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1105](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1289-1292](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-PREOPDISC-01` **生成术中术后风险应对与特殊术前准备两栏** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 栏目为“术中及术后可能出现的风险及应对措施”和“特殊的术前准备内容”。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1478](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 术前小结

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 术前小结
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

术前评估、手术困难、并发症预防和术者查看情况。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1106](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1284-1287](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-PREOPSUM-01` **生成手术困难/并发症预防与术者查看两栏** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 栏目为“手术困难和预防并发症的措施及注意事项”和“手术者术前查看患者相关情况”。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1479](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 手术记录

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 手术记录
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

手术全程记录，含一般项目、诊断、术式、人员、经过、所见、标本和术后处理。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1107](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1310-1314](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-OP-01` **按十个固定栏目生成手术记录** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 一般项目、术前诊断、术中诊断、手术名称、术者及助手、麻醉方式、手术经过、术中所见、标本处理、术后处理。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1310-1314](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1480](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 手术同意书

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 手术同意书
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`surgical-consent`

医生在生成设置中按顺序填写治疗方案：第 1 项是推荐方案，其余为备选方案。生成疾病介绍、逐方案比较优缺点、仅针对推荐方案的手术风险三个模块；疾病介绍须为 200–300 个汉字。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:59](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1130-1135](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:439-443](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

**功能需求**

- `REQ-DOC-CONSENT-01` **按医生填写顺序比较推荐与备选方案** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 第一项固定为推荐方案，至少填写一个备选；方案不足、为空或重复时不生成。疾病介绍按汉字计数为 200–300 并支持超界定向重试；治疗方案比较逐项列出优点和缺点，数量或顺序不符时定向重试，仍不合规不保存。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1130-1135](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2019-2047](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1884-1936](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:59](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-DOC-CONSENT-02` **手术风险仅围绕推荐方案并兼容旧文书** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 手术风险只写第一项推荐方案的方案相关风险；疾病介绍、治疗方案比较、手术风险可独立勾选；旧版“方案比较”“手术相关风险”仍可读取并按原顺序展示。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1481](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2194-2235](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:439-443](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

#### 出院小结

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 出院小结
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

综合住院经过和随访建议的文书类型；文书存在不代表当前有“办理出院”流程。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1109](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1315-1319](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-DIS-01` **按七个固定栏目生成出院小结** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 入院情况、入院诊断、诊疗经过、出院诊断、出院情况、出院医嘱、复诊建议。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1315-1319](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1482](<../../android/app/src/main/assets/medical-record-workspace.html>)

#### 疑难病例讨论

- 路径：医键住院管理 / 病历工作台 / 病历文书类型 / 疑难病例讨论
- 类型：文书（`document`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

疑难病例讨论记录，默认允许联网检索指南与公开病例作为鉴别参考。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1110](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1320-1324](<../../android/app/src/main/assets/medical-record-workspace.html>)

**功能需求**

- `REQ-DOC-DIFF-01` **按七个固定栏目生成疑难病例讨论** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 讨论时间与地点、参加人员、病例摘要、讨论目的、各发言人意见、讨论结论、后续诊疗计划。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1320-1324](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1483](<../../android/app/src/main/assets/medical-record-workspace.html>)

### 草稿、多份与保存

- 路径：医键住院管理 / 病历工作台 / 草稿、多份与保存
- 类型：流程（`workflow`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

工作台草稿与患者原始存储是两层：未保存文书仍留在工作台；显式保存后才在原生侧可查询并出现在患者列表的文书计数中。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1450-1472](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:222-226](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

**功能需求**

- `REQ-SAVE-01` **文书草稿按患者自动保存在本机并恢复** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 使用 careflow-record-documents-{patientId} 保存工作台文书数组；重新打开时恢复，兼容旧对象格式。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1427-1472](<../../android/app/src/main/assets/medical-record-workspace.html>)
- `REQ-SAVE-02` **显式保存后才同步到原生文书存储** — 已实现（`implemented`） · 优先级 必须（`must`）
  - “保存到患者详情”调用 AndroidMedicalBridge.saveGeneratedDocument；成功后记录 savedAt 并更新标签圆点。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2737-2770](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/GeneratedDocumentStore.kt:40-75](<../../android/app/src/main/java/com/hidble/phonekeyboard/GeneratedDocumentStore.kt>)
- `REQ-SAVE-03` **原生存储失败时不误报已保存** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 桥接返回 false 或异常时恢复按钮并提示失败，不写 savedAt。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2749-2762](<../../android/app/src/main/assets/medical-record-workspace.html>)

### 输出到终端

- 路径：医键住院管理 / 病历工作台 / 输出到终端
- 类型：流程（`workflow`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）

将当前文书写入目标电脑当前光标位置，支持手机蓝牙 HID 与支持的外接开发板。输出过程有专用进度对话框和暂停/继续/停止控制。

**证据**

  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1198-1242](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:158-218](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

**功能需求**

- `REQ-OUT-01` **终端未连接时拒绝开始输出** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 原生输出入口检查 OutputRouter.isConnected，未连接即回传 failed 状态并说明目标终端尚未连接。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:159-167](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-OUT-02` **按所选终端路由到手机 HID 或开发板** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 手机走 KeyboardRuntime.typeTextControlled；开发板走 BoardLink 设置速度、中文模式并分块发送。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:178-218](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-OUT-03` **显示输出字数、百分比和五类状态** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 状态包括正在输出、已暂停、已完全停止、输出完成、输出失败；进度按 Unicode 码点计数。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:2531-2574](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:168-177](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-OUT-04` **支持暂停、继续、完全停止和重新输出** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 暂停保留当前位置；完全停止取消任务且再次输出从第一个字符开始。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:1237-1240](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:228-252](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-OUT-05` **输出按钮长按可打开连接配置** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 工作台顶部“输出到终端”按钮的长按由原生 WebView 桥接打开 ConnectionActivity。
  - 证据：[android/app/src/main/assets/medical-record-workspace.html:935](<../../android/app/src/main/assets/medical-record-workspace.html>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:292-296](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)

## 设置

- 路径：医键住院管理 / 设置
- 类型：菜单（`menu`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

一级设置页。只有五个二级入口：连接配置、输出设置、大模型配置、技能配置、关于；没有旧键盘页的入口。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:21-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_settings.xml:67-357](<../../android/app/src/main/res/layout/activity_settings.xml>)

**功能需求**

- `REQ-SET-01` **提供五个固定的二级入口** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 连接配置、输出设置、大模型配置、技能配置、关于各自打开对应 Activity。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:21-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>)
- `REQ-SET-02` **在设置页摘要显示连接状态和输出配置** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 连接状态用已连接/未连接标识；输出摘要显示速度和中文输出方式。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:44-63](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>)

### 连接配置

- 路径：医键住院管理 / 设置 / 连接配置
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

统一连接中心：电脑和开发板显示在同一个扫描列表，点击后自动判断连接方式。

**证据**

  - 证据：[android/app/src/main/res/layout/activity_connection.xml:34-185](<../../android/app/src/main/res/layout/activity_connection.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt:31-151](<../../android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt>)

**功能需求**

- `REQ-CON-01` **统一扫描并连接电脑与开发板** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 扫描结果合并到一个列表，点击设备时停止扫描并自动判断蓝牙电脑或开发板连接方式。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt:55-59](<../../android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt:136-150](<../../android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_connection.xml:149-185](<../../android/app/src/main/res/layout/activity_connection.xml>)
- `REQ-CON-02` **记住上次设备并支持主动重连** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 进入页面时可自动尝试上次设备；按钮“主动连接上次设备”可手动重连。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt:153-160](<../../android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_connection.xml:121-128](<../../android/app/src/main/res/layout/activity_connection.xml>)
- `REQ-CON-03` **扫描时长为 15 秒并显示空状态和扫描状态** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 列表未发现设备时提示点击“扫描并配对”查找附近设备。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt:33-36](<../../android/app/src/main/java/com/hidble/phonekeyboard/ConnectionActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_connection.xml:155-185](<../../android/app/src/main/res/layout/activity_connection.xml>)

### 输出设置

- 路径：医键住院管理 / 设置 / 输出设置
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

集中设置所有终端共用的输出速度与中文输出方式。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt:28-88](<../../android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_output_settings.xml:62-266](<../../android/app/src/main/res/layout/activity_output_settings.xml>)

**功能需求**

- `REQ-OSET-01` **提供并持久化 1–10 级输出速度** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 速度说明标注 8 档为稳定上限，9、10 档可能因链路丢字；保存后设置页摘要同步更新。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt:42-58](<../../android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_output_settings.xml:132-159](<../../android/app/src/main/res/layout/activity_output_settings.xml>)
- `REQ-OSET-02` **提供四种中文输出方式及各自兼容性说明** — 已实现（`implemented`） · 优先级 必须（`must`）
  - Alt+X、十六进制、十进制、GBK；切换时更新说明文本。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt:21-26](<../../android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt:60-64](<../../android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt>)
- `REQ-OSET-03` **修改后提示尚未保存** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 滑动速度或切换模式后显示“有未保存的修改”；点击保存才写入偏好。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt:70-87](<../../android/app/src/main/java/com/hidble/phonekeyboard/OutputSettingsActivity.kt>)

### 大模型配置

- 路径：医键住院管理 / 设置 / 大模型配置
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

当前只支持 DeepSeek 与小米 MiMo。测试连接和保存是两个独立动作：保存不会自动先测试；保存使用 commit 写入并回读校验。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:96-106](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmClient.kt:27-31](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmClient.kt>)

**功能需求**

- `REQ-LLM-01` **只提供 DeepSeek 与小米 MiMo 两个提供方** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 切换提供方会显示对应接口地址和说明，并在适当时机切换到该提供方默认模型。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmClient.kt:27-31](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmClient.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:100-116](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)
- `REQ-LLM-02` **获取模型列表并保留已保存的模型选择** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 模型列表加载后优先选中当前输入值（若在列表中），否则提供方默认，再否则第一条；下拉回调不覆盖用户选择。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:118-172](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)
- `REQ-LLM-03` **可手动测试当前提供方、Token 和模型组合** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 测试发送“请只回复：OK”，成功或失败以 Toast 反馈；失败不修改已保存配置。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:174-198](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)
- `REQ-LLM-04` **保存必须实际写入并回读匹配后才退出** — 已实现（`implemented`） · 优先级 必须（`must`）
  - Token 或模型为空时阻止；commit 失败、回读提供方或模型不一致时显示错误并留在当前页。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:200-235](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)
  - 证据：[releases/v4.0-test35/RELEASE_NOTES.md:5-13](<../../releases/v4.0-test35/RELEASE_NOTES.md>)

### 技能配置（书写规范）

- 路径：医键住院管理 / 设置 / 技能配置（书写规范）
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

设置页称“技能配置”，页面标题和旧文档常称“书写规范”。支持多个 Markdown Skill 的导入、启用、预览、导出、删除，以及调用模型修改当前 Skill。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:108-135](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_writing_rules.xml:75-84](<../../android/app/src/main/res/layout/activity_writing_rules.xml>)

**功能需求**

- `REQ-SKILL-01` **导入多个 Markdown 文件或 ZIP 并形成 Skill 库** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 每个 Skill 可单独勾选启用，点击条目预览；列表显示字数、更新时间和启用状态。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:108-120](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:160-202](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
- `REQ-SKILL-02` **多个已启用 Skill 按库顺序组合并全局应用** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 工作台显示当前组合 Skill；与医疗安全规范冲突时安全规范优先。
  - 证据：[android/app/src/main/res/layout/activity_writing_rules.xml:75-84](<../../android/app/src/main/res/layout/activity_writing_rules.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt:51](<../../android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt>)
- `REQ-SKILL-03` **支持导出单个或全部已启用 Skill** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 单个条目和页面底部都提供导出操作；无已启用项时底部按钮禁用。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:121](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:194-199](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
- `REQ-SKILL-04` **删除单个或全部 Skill 前需要确认** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 删除全部会提示所有病历模块恢复默认规则。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:122-133](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
- `REQ-SKILL-05` **调用 AI 修改当前 Skill，成功自动保存、失败不改原内容** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 要求自然语言指令非空且已配置 Token；返回内容通过 Markdown 提取和长度上限后写入 Skill 库。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:364-442](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
- `REQ-SKILL-06` **AI 修改后预览定位到变化并高亮** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 对比修改前后内容，在“当前规则”中高亮变化范围。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:226-244](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt:409-416](<../../android/app/src/main/java/com/hidble/phonekeyboard/WritingRulesActivity.kt>)

### 关于

- 路径：医键住院管理 / 设置 / 关于
- 类型：页面（`page`） · 实现状态：已实现（`implemented`） · 可达性：界面导航可达（`navigation`）
- 关联 OpenSpec 能力：`inpatient-navigation`

展示应用名称、动态版本、开发信息和作者信息。仓库地址仍写旧项目 bluetooth-hid-keyboard，与实际仓库 mechanismlab/carekey-suite 不一致，已列入待同步事项。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/AboutActivity.kt:8-16](<../../android/app/src/main/java/com/hidble/phonekeyboard/AboutActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_about.xml:79-159](<../../android/app/src/main/res/layout/activity_about.xml>)

**功能需求**

- `REQ-ABOUT-01` **显示动态版本号与应用说明** — 已实现（`implemented`） · 优先级 应该（`should`）
  - 版本来自 PackageManager；展示 Android 原生、统一蓝牙 HID/开发板 BLE、加密存储和内置 WebView 工作台。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/AboutActivity.kt:10-15](<../../android/app/src/main/java/com/hidble/phonekeyboard/AboutActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_about.xml:115-123](<../../android/app/src/main/res/layout/activity_about.xml>)
- `REQ-ABOUT-02` **显示原型与临床验证提示** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 关于页底部与首页都提示真实临床前需要授权、隐私安全和临床验证。
  - 证据：[android/app/src/main/res/layout/activity_about.xml:151-159](<../../android/app/src/main/res/layout/activity_about.xml>)
- `REQ-ABOUT-03` **作者信息应指向当前仓库** — 部分实现（`partial`） · 优先级 应该（`should`）
  - 当前仍显示 github.com/halala1989/bluetooth-hid-keyboard，而仓库入口文档已指向 mechanismlab/carekey-suite；需要同步。
  - 证据：[android/app/src/main/res/layout/activity_about.xml:141-148](<../../android/app/src/main/res/layout/activity_about.xml>)
  - 证据：[README.md:6-7](<../../README.md>)

## 历史遗留页面（未接入主导航）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航）
- 类型：历史遗留（`legacy`） · 实现状态：历史遗留（`legacy`） · 可达性：未接入导航（`not-linked`）

这些页面仍在 AndroidManifest 和源码中，但从当前首页与设置页的已核对跳转链中无法到达。它们不属于当前一级菜单，列在这里是为了避免把历史源码误认成现有功能。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:21-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>) — 当前设置页只连接五个入口
  - 证据：[android/app/src/main/AndroidManifest.xml:40-45](<../../android/app/src/main/AndroidManifest.xml>) — MainActivity 仍声明但非 MAIN/LAUNCHER

**功能需求**

- `REQ-LEG-00` **历史页面不应算作当前可达菜单** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 保留源码不等于保留入口；本分支只有在用户决定恢复或清理后再改变产品边界。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt:77-86](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientListActivity.kt>) — 首页当前只有新增、设置和连接状态入口
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:21-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>)

### 旧手机蓝牙键盘页（MainActivity）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航） / 旧手机蓝牙键盘页（MainActivity）
- 类型：历史遗留（`legacy`） · 实现状态：已实现（`implemented`） · 可达性：仅通知可打开（`notification`）

完整旧键盘工具：文本发送、常用语、速度、中文模式、大模型对话、附件、按键测试和日志入口。当前不是启动页；只有大模型后台通知的点击 Intent 仍指向它。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:53-74](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmRunService.kt:63-70](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmRunService.kt>)
  - 证据：[android/app/src/main/res/layout/activity_main.xml:24-49](<../../android/app/src/main/res/layout/activity_main.xml>)

**功能需求**

- `REQ-LEG-KEY-01` **直接输入并发送到蓝牙键盘** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 旧页有文本输入框、发送按钮、常用语入口和 1–10 级速度滑块。
  - 证据：[android/app/src/main/res/layout/activity_main.xml:96-200](<../../android/app/src/main/res/layout/activity_main.xml>)
- `REQ-LEG-KEY-02` **旧页提供四种中文输出模式和模型对话** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 包括 Alt+X/十六进制/十进制/GBK 选择、大模型对话、图片/音频附件和停止/新对话。
  - 证据：[android/app/src/main/res/layout/activity_main.xml:202-350](<../../android/app/src/main/res/layout/activity_main.xml>)
- `REQ-LEG-KEY-03` **旧页快捷进入住院管理和模型设置** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 顶部按钮“住院管理”打开患者列表，“模型设置”跳转当前大模型配置页。
  - 证据：[android/app/src/main/res/layout/activity_main.xml:37-49](<../../android/app/src/main/res/layout/activity_main.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:456-458](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)

### 旧病历编辑页（NoteEditorActivity）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航） / 旧病历编辑页（NoteEditorActivity）
- 类型：历史遗留（`legacy`） · 实现状态：已实现（`implemented`） · 可达性：未接入导航（`not-linked`）

早期按文书类型编辑、保存与输出的原生页面，已被 WebView 病历工作台取代；仍有源码和布局但当前无外部入口。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt:22-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt>)
  - 证据：[android/app/src/main/AndroidManifest.xml:83-88](<../../android/app/src/main/AndroidManifest.xml>)

**功能需求**

- `REQ-LEG-NOTE-01` **旧版文书编辑、保存与终端设置入口** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 包含旧版文书模板、患者病区/床号/诊断展示和跳转 TerminalSettingsActivity；已被当前 WebView 工作台取代。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt:22-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt:155-163](<../../android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt>)

### 旧终端与模型设置（TerminalSettingsActivity）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航） / 旧终端与模型设置（TerminalSettingsActivity）
- 类型：历史遗留（`legacy`） · 实现状态：已实现（`implemented`） · 可达性：仅旧页面可达（`legacy-only`）

旧版集中式键盘/模型设置页，只由 NoteEditorActivity 跳转。当前设置页已拆成连接配置、输出设置、大模型配置、技能配置等页面。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/TerminalSettingsActivity.kt:39-60](<../../android/app/src/main/java/com/hidble/phonekeyboard/TerminalSettingsActivity.kt>)
  - 证据：[android/app/src/main/res/layout/activity_terminal_settings.xml:34-43](<../../android/app/src/main/res/layout/activity_terminal_settings.xml>)

**功能需求**

- `REQ-LEG-TERM-01` **旧页面集中管理终端、速度和模型 Token** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 包含“键盘与模型设置”、终端单选项、速度、中文输出方式、Token 和保存全部设置；当前主设置页已不使用该布局。
  - 证据：[android/app/src/main/res/layout/activity_terminal_settings.xml:118-170](<../../android/app/src/main/res/layout/activity_terminal_settings.xml>)
  - 证据：[android/app/src/main/res/layout/activity_terminal_settings.xml:336-384](<../../android/app/src/main/res/layout/activity_terminal_settings.xml>)

### 按键测试（KeysActivity）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航） / 按键测试（KeysActivity）
- 类型：历史遗留（`legacy`） · 实现状态：已实现（`implemented`） · 可达性：仅旧页面可达（`legacy-only`）

从旧 MainActivity 打开的独立按键测试页；当前主导航无入口。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:446-452](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)
  - 证据：[android/app/src/main/AndroidManifest.xml:122-126](<../../android/app/src/main/AndroidManifest.xml>)

**功能需求**

- `REQ-LEG-KEYS-01` **从旧键盘页进入独立按键测试** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 旧 MainActivity 通过 KeysActivity 触发单个 HID 按键操作。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:446-452](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/KeysActivity.kt:9-19](<../../android/app/src/main/java/com/hidble/phonekeyboard/KeysActivity.kt>)

### 运行日志（LogActivity）

- 路径：医键住院管理 / 历史遗留页面（未接入主导航） / 运行日志（LogActivity）
- 类型：历史遗留（`legacy`） · 实现状态：已实现（`implemented`） · 可达性：仅旧页面可达（`legacy-only`）

从旧 MainActivity 打开的日志页；当前主设置不提供日志入口。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:446-452](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)
  - 证据：[android/app/src/main/AndroidManifest.xml:128-132](<../../android/app/src/main/AndroidManifest.xml>)

**功能需求**

- `REQ-LEG-LOG-01` **从旧键盘页进入运行日志** — 历史遗留（`legacy`） · 优先级 可以（`could`）
  - 旧 MainActivity 的日志按钮打开 LogActivity。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:448-452](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)

## 下一步候选（待确认，不是当前功能）

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能）
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

根据当前源码与旧文档、数据模型之间的明确差异整理。这里只记录“值得决定要不要做”的候选，不表示已经承诺或实现；真正开工前应先写一个 OpenSpec 变更并确认验收标准。

**证据**

  - 证据：[docs/INPATIENT_APP.md:5-37](<../../docs/INPATIENT_APP.md>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:14-16](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)

**功能需求**

- `REQ-BACKLOG-00` **候选事项进入实现前必须先确认范围** — 待规划（`planned`） · 优先级 必须（`must`）
  - 每个候选都应转成独立 OpenSpec 变更，明确现状证据、期望行为、非目标和验收场景后再改 Android 代码。
  - 证据：[openspec/config.yaml:1-8](<../../openspec/config.yaml>)

### 补全患者住院档案

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能） / 补全患者住院档案
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

数据模型已有病案号、病区、床号、入院日期、诊断、过敏史、主治、科室等字段，但当前新建/编辑表单只显示三项。

**证据**

  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt:18-34](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt>)
  - 证据：[android/app/src/main/res/layout/activity_patient_detail.xml:101-210](<../../android/app/src/main/res/layout/activity_patient_detail.xml>)

**功能需求**

- `REQ-BK-PROFILE-01` **让住院档案字段可编辑并兼容旧记录** — 待规划（`planned`） · 优先级 必须（`must`）
  - 拟增加病案号、病区、床号、入院日期、入院诊断、过敏史、主治医生、科室等输入，同时不破坏已经保存的记录与加密存储。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt:18-34](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt:89-107](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientDetailActivity.kt>)

### 恢复出院办理与病区统计

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能） / 恢复出院办理与病区统计
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

旧版文档描述过“在院/待出院/已出院、办理出院、病例总数和出院病例数”；当前首页只显示总人数，表单不能设置状态，Repository 的 overview 也只有总量/在院/需关注/今日更新。

**证据**

  - 证据：[docs/INPATIENT_APP.md:21-24](<../../docs/INPATIENT_APP.md>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt:287-305](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt>)

**功能需求**

- `REQ-BK-DISCHARGE-01` **提供明确的出院状态转换和统计口径** — 待规划（`planned`） · 优先级 必须（`must`）
  - 待决定：是否只在表单改状态，还是在患者操作中提供“办理出院”；统计是按状态、按时间还是按文书数。
  - 证据：[docs/INPATIENT_APP.md:21-24](<../../docs/INPATIENT_APP.md>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt:287-305](<../../android/app/src/main/java/com/hidble/phonekeyboard/PatientRepository.kt>)

### 决定历史键盘工具的去留

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能） / 决定历史键盘工具的去留
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

旧键盘页及其按键测试、日志、旧编辑器仍在源码里但不在主流程。应明确产品决策：恢复入口，还是归档/删除。

**证据**

  - 证据：[README.md:13-24](<../../README.md>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt:21-35](<../../android/app/src/main/java/com/hidble/phonekeyboard/SettingsActivity.kt>)

**功能需求**

- `REQ-BK-LEGACY-01` **为历史页面做出恢复或清理的单选决策** — 待规划（`planned`） · 优先级 应该（`should`）
  - 若恢复入口，需定义放在哪个菜单、哪些旧功能仍有价值；若清理，需先确认没有外部依赖并记录迁移说明。
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt:448-458](<../../android/app/src/main/java/com/hidble/phonekeyboard/MainActivity.kt>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt:155-163](<../../android/app/src/main/java/com/hidble/phonekeyboard/NoteEditorActivity.kt>)

### 临床安全、权限与审计基线

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能） / 临床安全、权限与审计基线
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

文档明确把机构授权、账号与角色权限、审计日志、数据保留、备份恢复、传输加密和临床验证列为真实临床前的缺口。

**证据**

  - 证据：[docs/INPATIENT_APP.md:69-71](<../../docs/INPATIENT_APP.md>)
  - 证据：[README.md:97-101](<../../README.md>)

**功能需求**

- `REQ-BK-GOV-01` **在真实临床使用前建立最小安全治理基线** — 待规划（`planned`） · 优先级 必须（`must`）
  - 候选范围：账号/角色/数据范围、操作审计、备份恢复、传输入出风险控制、隐私影响评估与临床验证记录。
  - 证据：[docs/INPATIENT_APP.md:69-71](<../../docs/INPATIENT_APP.md>)

### 同步关于页、旧文档与当前实现

- 路径：医键住院管理 / 下一步候选（待确认，不是当前功能） / 同步关于页、旧文档与当前实现
- 类型：候选（`backlog`） · 实现状态：待规划（`planned`） · 可达性：待规划（`planned`）

存在几处明确文档漂移：关于页仍写旧仓库地址；旧文档仍写 xlsx/csv 导入、查房/会诊/操作记录等已移除或改名的内容；大模型 Token 保存行为也与旧说明不同。

**证据**

  - 证据：[android/app/src/main/res/layout/activity_about.xml:141-148](<../../android/app/src/main/res/layout/activity_about.xml>)
  - 证据：[docs/INPATIENT_APP.md:15-20](<../../docs/INPATIENT_APP.md>)

**功能需求**

- `REQ-BK-DOC-01` **清理过时入口、地址和行为描述** — 待规划（`planned`） · 优先级 应该（`should`）
  - 更新关于页仓库地址；把旧文档中已移除的 Excel 导入、旧文书清单、自动测试后保存等描述移入历史说明；避免维护者再次被误导。
  - 证据：[android/app/src/main/res/layout/activity_about.xml:141-148](<../../android/app/src/main/res/layout/activity_about.xml>)
  - 证据：[android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt:200-235](<../../android/app/src/main/java/com/hidble/phonekeyboard/LlmSettingsActivity.kt>)

## 研发工具（不在 App 内）

- 路径：医键住院管理 / 研发工具（不在 App 内）
- 类型：研发工具（`tool`） · 实现状态：已实现（`implemented`） · 可达性：App 外工具（`external-tool`）

本分支新增的本地工具链，不进入 Android 界面。用于重建菜单、管理需求和衔接 OpenSpec。

**证据**

  - 证据：[package.json:1-20](<../../package.json>)
  - 证据：[openspec/config.yaml:1-8](<../../openspec/config.yaml>)

**功能需求**

- `REQ-TOOLS-01` **研发工具与 Android 构建隔离** — 已实现（`implemented`） · 优先级 必须（`must`）
  - Node 工具只放在根 package.json、tools/、docs/ 与 openspec/ 中，不参与 Gradle。
  - 证据：[package.json:1-20](<../../package.json>)

### 菜单需求地图

- 路径：医键住院管理 / 研发工具（不在 App 内） / 菜单需求地图
- 类型：研发工具（`tool`） · 实现状态：已实现（`implemented`） · 可达性：App 外工具（`external-tool`）
- 关联 OpenSpec 能力：`menu-requirements-map`

单文件离线浏览器页面 + Markdown 报告 + JSON 源数据。可浏览、搜索、筛选，并在浏览器里继续增补菜单和功能需求后导出 JSON。

**证据**

  - 证据：[tools/menu-map/build.mjs:1-20](<../../tools/menu-map/build.mjs>)
  - 证据：[tools/menu-map/data/menu-map.json:1-20](<../../tools/menu-map/data/menu-map.json>)

**功能需求**

- `REQ-MAP-01` **从版本化 JSON 生成地图并校验证据** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 构建器递归遍历任意层级，校验 ID、枚举、证据文件与行号，并生成 HTML 与 Markdown。
  - 证据：[tools/menu-map/lib.mjs:1-20](<../../tools/menu-map/lib.mjs>)
  - 证据：[tools/menu-map/build.mjs:1-20](<../../tools/menu-map/build.mjs>)
- `REQ-MAP-02` **在离线页面中按树、搜索和筛选查看需求** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 支持展开折叠、完整路径、实现状态、可达性、优先级和证据链接；不依赖服务器。
  - 证据：[tools/menu-map/web/app.js:1-20](<../../tools/menu-map/web/app.js>)
  - 证据：[tools/menu-map/web/styles.css:1-20](<../../tools/menu-map/web/styles.css>)
- `REQ-MAP-03` **支持编辑、草稿、导入导出和恢复源数据** — 已实现（`implemented`） · 优先级 必须（`must`）
  - 编辑模式可新增子节点、修改、上下移动或删除节点，增删改需求；草稿保存在 localStorage，派生草稿可下载和导入。
  - 证据：[tools/menu-map/web/app.js:1-20](<../../tools/menu-map/web/app.js>)
  - 证据：[tools/menu-map/README.md:1-20](<../../tools/menu-map/README.md>)
- `REQ-MAP-04` **检查数据源与生成物是否漂移** — 已实现（`implemented`） · 优先级 必须（`must`）
  - npm run menu-map:check 在数据与页面/Markdown 不一致时返回非零退出码。
  - 证据：[package.json:7-13](<../../package.json>)
  - 证据：[tools/menu-map/build.mjs:1-20](<../../tools/menu-map/build.mjs>)
