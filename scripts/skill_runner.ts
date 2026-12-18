import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
