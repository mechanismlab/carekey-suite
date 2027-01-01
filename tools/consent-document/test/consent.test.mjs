import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, "../../..");
const workspaceHtmlPath = path.join(
  repoRoot,
  "android/app/src/main/assets/medical-record-workspace.html"
);
const activityPath = path.join(
  repoRoot,
  "android/app/src/main/java/com/hidble/phonekeyboard/MedicalRecordWorkspaceActivity.kt"
);
const html = fs.readFileSync(workspaceHtmlPath, "utf8");
const activity = fs.readFileSync(activityPath, "utf8");

function loadPureRules() {
  const start = html.indexOf("// BEGIN CONSENT-PURE-RULES");
  const end = html.indexOf("// END CONSENT-PURE-RULES");
  assert.ok(start >= 0 && end > start, "同意书纯规则标记必须存在");
  const block = html.slice(start, end);
  const sandbox = {
    console,
    __rules: null,
  };
  vm.createContext(sandbox);
  vm.runInContext(
    `${block}
    globalThis.__rules = {
      CONSENT_DISEASE_TITLE,
      CONSENT_PLAN_MODULE,
      CONSENT_RISK_TITLE,
      normalizeConsentModuleName,
      countChineseCharacters,
      validateTreatmentPlans,
      canonicalConsentPlanTitle,
      planNumberFromTitle,
      isConsentPlanSection,
      consentPlanSectionHasProsAndCons,
      normalizeConsentSectionTitle,
      normalizeConsentSections,
      missingConsentModules,
      consentRetryInstruction,
      mergeConsentRetrySections,
      renderableSections
    };`,
    sandbox
  );
  return sandbox.__rules;
}

const rules = loadPureRules();

test("治疗方案校验要求至少推荐方案和一个备选方案", () => {
  assert.equal(rules.validateTreatmentPlans([]).ok, false);
  assert.equal(rules.validateTreatmentPlans(["手术 A"]).ok, false);
  assert.match(rules.validateTreatmentPlans(["手术 A"]).message, /至少/);
});

test("治疗方案校验保留顺序并拒绝空项和重复项", () => {
  const valid = rules.validateTreatmentPlans([" 手术 A ", "手术 B", "手术 C"]);
  assert.equal(valid.ok, true);
  assert.deepEqual(Array.from(valid.plans), ["手术 A", "手术 B", "手术 C"]);

  const blank = rules.validateTreatmentPlans(["手术 A", "   "]);
  assert.equal(blank.ok, false);
  assert.equal(blank.invalidIndex, 1);
  assert.match(blank.message, /备选方案 2/);

  const duplicate = rules.validateTreatmentPlans(["手术 A", "手术A", "手术 B"]);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.invalidIndex, 1);
  assert.match(duplicate.message, /不能重复/);
});

test("汉字计数只统计汉字，排除标点、数字和英文", () => {
  assert.equal(rules.countChineseCharacters("手术风险 2 cm，2026 年 OK。"), 5);
  assert.equal(rules.countChineseCharacters(""), 0);
  const exactly200 = "字".repeat(200);
  const exactly300 = "字".repeat(300);
  assert.equal(rules.countChineseCharacters(exactly200), 200);
  assert.equal(rules.countChineseCharacters(exactly300), 300);
});

test("方案章节使用推荐/备选的固定标题格式", () => {
  assert.equal(rules.canonicalConsentPlanTitle(0, "腹腔镜手术"), "方案1（推荐）：腹腔镜手术");
  assert.equal(rules.canonicalConsentPlanTitle(1, "开腹手术"), "方案2（备选）：开腹手术");
});

test("生成结果归一化会纠正旧标题并按输入顺序重写方案标题", () => {
  const normalized = rules.normalizeConsentSections(
    [
      { title: "方案二：旧备选", content: "优点：恢复快。\n缺点：费用高。" },
      { title: "疾病的介绍", content: "疾病介绍正文" },
      { title: "方案一：旧推荐", content: "优点：成熟。\n缺点：创伤大。" },
      { title: "方案比较", content: "不应保留的分组" },
      { title: "手术相关风险", content: "手术风险正文" }
    ],
    ["腹腔镜手术", "开腹手术"]
  );
  const titles = normalized.map((section) => section.title);
  assert.deepEqual(Array.from(titles), [
    "疾病介绍",
    "手术风险",
    "方案1（推荐）：腹腔镜手术",
    "方案2（备选）：开腹手术"
  ]);
});

test("完整性校验识别缺少方案章节和缺少优点/缺点", () => {
  const config = {
    modules: ["疾病介绍", "治疗方案比较", "手术风险"],
    treatmentPlans: ["手术 A", "手术 B"]
  };
  const complete = [
    { title: "疾病介绍", content: "介绍" },
    { title: "方案1（推荐）：手术 A", content: "优点：A。\n缺点：B。" },
    { title: "方案2（备选）：手术 B", content: "优点：C。\n缺点：D。" },
    { title: "手术风险", content: "风险" }
  ];
  assert.deepEqual(Array.from(rules.missingConsentModules(config, complete)), []);

  const missingPlan = complete.filter((section) => !section.title.includes("方案2"));
  assert.deepEqual(Array.from(rules.missingConsentModules(config, missingPlan)), ["治疗方案比较"]);

  const missingProsCons = complete.map((section) =>
    section.title.includes("方案1") ? { ...section, content: "优点：A。" } : section
  );
  assert.deepEqual(Array.from(rules.missingConsentModules(config, missingProsCons)), ["治疗方案比较"]);
});

test("完整性校验识别旧模块别名，且只生成选定模块不强制补项", () => {
  const legacyConfig = {
    modules: ["疾病介绍", "方案比较", "手术相关风险"],
    treatmentPlans: ["手术 A", "手术 B"]
  };
  const legacySections = [
    { title: "疾病介绍", content: "介绍" },
    { title: "方案一：手术 A", content: "优点：A。\n缺点：B。" },
    { title: "方案二：手术 B", content: "优点：C。\n缺点：D。" },
    { title: "手术风险", content: "风险" }
  ];
  assert.deepEqual(Array.from(rules.missingConsentModules(legacyConfig, legacySections)), []);

  const riskOnly = { modules: ["手术风险"], treatmentPlans: ["手术 A", "手术 B"] };
  assert.deepEqual(
    Array.from(rules.missingConsentModules(riskOnly, [{ title: "手术风险", content: "风险" }])),
    []
  );
});

test("定向重试只替换缺失模块，并保持其他内容", () => {
  const plans = ["手术 A", "手术 B"];
  const current = [
    { title: "疾病介绍", content: "原疾病介绍" },
    { title: "方案1（推荐）：手术 A", content: "优点：A。\n缺点：B。" },
    { title: "手术风险", content: "原手术风险" }
  ];
  const merged = rules.mergeConsentRetrySections(
    current,
    [
      { title: "方案2（备选）：手术 B", content: "优点：C。\n缺点：D。" },
      { title: "方案一：手术 A", content: "优点：A。\n缺点：B。" }
    ],
    ["治疗方案比较"],
    plans
  );
  const titles = merged.map((section) => section.title);
  assert.ok(titles.includes("疾病介绍"));
  assert.ok(titles.includes("手术风险"));
  assert.ok(titles.includes("方案1（推荐）：手术 A"));
  assert.ok(titles.includes("方案2（备选）：手术 B"));
  assert.equal(titles.filter((title) => title.includes("手术 A")).length, 1);
  assert.equal(
    rules.consentRetryInstruction(["治疗方案比较"], plans).includes("优点："),
    true
  );
});

test("旧版同意书仍按疾病介绍、方案、手术风险顺序展示", () => {
  const record = {
    type: "consent",
    config: { modules: ["手术相关风险", "方案比较", "疾病介绍"] },
    sections: [
      { title: "手术相关风险", content: "风险" },
      { title: "方案二：B", content: "优点：B。\n缺点：B2。" },
      { title: "疾病介绍", content: "介绍" },
      { title: "方案一：A", content: "优点：A。\n缺点：A2。" }
    ]
  };
  const titles = rules.renderableSections(record).map((section) => section.title);
  assert.deepEqual(Array.from(titles), ["疾病介绍", "方案一：A", "方案二：B", "手术相关风险"]);
});

test("请求与配置界面已经接入治疗方案", () => {
  assert.match(html, /id="consentPlansSection"/);
  assert.match(html, /id="treatmentPlanFields"/);
  assert.match(html, /onclick="addTreatmentPlanField\(\)"/);
  assert.match(html, /consent:\s*\["疾病介绍",\s*"治疗方案比较",\s*"手术风险"\]/);
  assert.match(html, /plans:\s*type === "consent" && Array\.isArray\(config\.treatmentPlans\)/);
  assert.match(html, /await ensureConsentSectionsComplete\(config, sections\)/);
  assert.ok(!html.includes("方案比较、疾病介绍与相关风险"));
});

test("Kotlin 提示词和原生守卫覆盖同意书新规则", () => {
  assert.match(activity, /只使用医生在“治疗方案（按顺序填写）”中给出的方案/);
  assert.match(activity, /第1项是推荐方案/);
  assert.match(activity, /长度为200至300个汉字/);
  assert.match(activity, /只讨论第一项推荐方案/);
  assert.match(activity, /至少填写推荐方案和一个备选方案/);
  assert.match(activity, /医生按顺序录入的治疗方案/);
  assert.match(activity, /手术同意书专用返回规则/);
  assert.ok(!activity.includes("不得要求医生另外逐项填写"));
});
