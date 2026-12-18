#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="233"
SKILL_SLUG="aut-jq-yq-json-yaml-pipelines"
REPO_URL="https://github.com/vbc-official/aut-jq-yq-json-yaml-pipelines.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Source Format & Sample Payload" "Input file format (JSON, NDJSON/JSONL, YAML, TOML) and a representative sample structure."
  printf '  - %s: %s\n' "Installed Tool Versions" "Exact versions (`jq --version`, `yq --version`) to ensure compatible flags and operators."
  printf '  - %s: %s\n' "Transformation Specification" "Exact fields to filter, aggregate, rename, merge, or patch in-place."
  printf '  - %s: %s\n' "Output Format & Null Policy" "Target output format (`-r` raw string, compact JSON `-c`, TSV `@tsv`, or YAML) and behavior when keys are missing."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Tested `jq` or `yq` filter expression using `--arg` / `strenv` for all dynamic values."
  printf '%s\n' "2. [ ] Atomic temp-file write pattern for any JSON/YAML in-place updates."
  printf '%s\n' "3. [ ] Syntax validation (`jq empty` / `yq`) and clean `diff -u` verification."
  printf '%s\n' "4. [ ] Handling documented for missing/null keys and multi-document YAML if applicable."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
