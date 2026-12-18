#!/usr/bin/env python3
"""Python runner and input validator for aut-jq-yq-json-yaml-pipelines."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
