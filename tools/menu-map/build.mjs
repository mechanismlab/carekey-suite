#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOURCE_PATHS,
  buildOutputs,
  findOutputDrift,
  writeOutputs,
} from "./lib.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, "../..");
const checkOnly = process.argv.includes("--check");

function printStats(stats) {
  const requirementParts = ["implemented", "partial", "planned", "legacy"]
    .map((key) => `${key}=${stats.requirementsByStatus?.[key] || 0}`)
    .join(", ");
  console.log(
    `节点 ${stats.nodes} 个；需求 ${stats.requirements} 条（${requirementParts}）`
  );
}

const result = buildOutputs({ rootDir: projectRoot });
if (result.errors.length) {
  console.error(`菜单需求地图校验失败，共 ${result.errors.length} 项：`);
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exit(1);
}
if (result.warnings.length) {
  console.warn(`警告 ${result.warnings.length} 项：`);
  for (const warning of result.warnings) console.warn(`  - ${warning}`);
}
printStats(result.stats);

if (checkOnly) {
  const drift = findOutputDrift(projectRoot, result.outputs);
  if (drift.length) {
    console.error("生成物不是最新，请运行 npm run menu-map:build：");
    for (const item of drift) console.error(`  - ${item}`);
    process.exit(1);
  }
  console.log(
    `检查通过：${SOURCE_PATHS.htmlOutput} 与 ${SOURCE_PATHS.markdownOutput} 均为最新。`
  );
  process.exit(0);
}

writeOutputs(projectRoot, result.outputs);
console.log(`已生成 ${SOURCE_PATHS.htmlOutput}`);
console.log(`已生成 ${SOURCE_PATHS.markdownOutput}`);
