#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "233",
  "slug": "aut-jq-yq-json-yaml-pipelines",
  "title": "Transforming Complex JSON and YAML Configs with jq and yq",
  "description": "Builds deterministic, type-safe CLI pipelines using jq and yq (mikefarah v4) to query, filter, merge, and patch JSON, YAML, and TOML files without fragile sed/awk text hacks.",
  "category": "Workflow Automation & Scripting",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Source Format & Sample Payload",
      "detail": "Input file format (JSON, NDJSON/JSONL, YAML, TOML) and a representative sample structure."
    },
    {
      "field": "Installed Tool Versions",
      "detail": "Exact versions (`jq --version`, `yq --version`) to ensure compatible flags and operators."
    },
    {
      "field": "Transformation Specification",
      "detail": "Exact fields to filter, aggregate, rename, merge, or patch in-place."
    },
    {
      "field": "Output Format & Null Policy",
      "detail": "Target output format (`-r` raw string, compact JSON `-c`, TSV `@tsv`, or YAML) and behavior when keys are missing."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Verify Tool Flavor and Inspect Input",
      "actions": [
        "Check `yq --version` to confirm whether `mikefarah/yq` v4 or Python `yq` is installed.",
        "Inspect top-level keys and types (`jq 'keys'` or `yq 'keys'`) on a sample file before writing the filter."
      ]
    },
    {
      "stepTitle": "Build Safe Parameterized Filters",
      "actions": [
        "Pass shell variables via `jq --arg name \"$VAR\"` or `yq '.key = strenv(VAR)'` instead of double-quoted string interpolation.",
        "Use `select(...)`, `map(...)`, and `group_by(...)` for array transformations; handle null/missing fields explicitly with `// \"default\"`."
      ]
    },
    {
      "stepTitle": "Handle Streaming and Multi-Document Inputs",
      "actions": [
        "For large JSONL/NDJSON files, stream line-by-line or use `jq -n --stream` to keep memory bounded.",
        "For multi-document YAML (`---`), preserve document separators or target a specific document index (`select(di == 0)` in yq)."
      ]
    },
    {
      "stepTitle": "Perform Atomic In-Place Config Patches",
      "actions": [
        "In `jq`, write output to a temp file (`jq ... file.json > file.json.tmp && mv file.json.tmp file.json`) rather than redirecting onto the input file.",
        "In `mikefarah/yq` v4, use `yq -i` only after testing the expression without `-i` and inspecting the diff."
      ]
    },
    {
      "stepTitle": "Validate Output Schema and Diffs",
      "actions": [
        "Re-parse generated JSON/YAML (`jq empty out.json` or `yq '.' out.yaml >/dev/null`) to verify syntax validity.",
        "Compare `diff -u` before and after to confirm comments (in yq) and unrelated keys were preserved."
      ]
    }
  ],
  "rules": [
    "Shell injection guard: `jq --arg k \"$VAL\" '.a = $k'` safely escapes quotes and newlines; `jq \".a = \\\"$VAL\\\"\"` is unsafe.",
    "Raw output: use `jq -r` when piping single strings to shell variables, otherwise strings retain surrounding quotes.",
    "Truncated file trap: `jq '.a = 1' file.json > file.json` truncates `file.json` to 0 bytes before `jq` reads it; always use a temp file.",
    "CSV/TSV export: use `@tsv` or `@csv` in `jq` with `-r` so embedded commas and quotes are properly escaped."
  ],
  "pitfalls": [
    "Redirecting `jq` stdout directly back into the input file (`> input.json`), wiping the file empty.",
    "Mixing up `mikefarah/yq` (`yq '.a' file.yml`) with `kislyuk/yq` (`yq -y '.a' file.yml`) in CI scripts.",
    "Using `jq` string interpolation inside bash double quotes, breaking on `$` or special characters."
  ],
  "checklist": [
    "Tested `jq` or `yq` filter expression using `--arg` / `strenv` for all dynamic values.",
    "Atomic temp-file write pattern for any JSON/YAML in-place updates.",
    "Syntax validation (`jq empty` / `yq`) and clean `diff -u` verification.",
    "Handling documented for missing/null keys and multi-document YAML if applicable."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
