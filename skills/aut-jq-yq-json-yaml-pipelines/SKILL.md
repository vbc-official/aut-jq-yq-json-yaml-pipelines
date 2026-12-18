---
name: aut-jq-yq-json-yaml-pipelines
description: >-
  Use when: Extracting nested fields, filtering arrays, or reshaping API JSON responses in shell scripts and CI pipelines. Builds deterministic, type-safe CLI pipelines using jq and yq (mikefarah v4) to query, filter, merge, and patch JSON, YAML, and TOML files without fragile sed/awk text hacks. Produces: Tested `jq` or `yq` filter expression using `--arg` / `strenv` for all dynamic values. | Kích hoạt khi cần: Biến đổi cấu hình JSON và YAML phức tạp bằng pipeline jq và yq - Xây dựng pipeline CLI tất định, an toàn kiểu bằng jq và yq (mikefarah v4) để truy vấn, lọc, gộp và vá file JSON, YAML, TOML thay thế cho cách sửa văn bản dễ hỏng bằng sed/awk..
---

# Transforming Complex JSON and YAML Configs with jq and yq (Biến đổi cấu hình JSON và YAML phức tạp bằng pipeline jq và yq)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Workflow Automation & Scripting | **Repository:** `vbc-official/aut-jq-yq-json-yaml-pipelines`
> **VI Summary:** Xây dựng pipeline CLI tất định, an toàn kiểu bằng jq và yq (mikefarah v4) để truy vấn, lọc, gộp và vá file JSON, YAML, TOML thay thế cho cách sửa văn bản dễ hỏng bằng sed/awk.

## 1. When to Use / Khi nào kích hoạt
- Extracting nested fields, filtering arrays, or reshaping API JSON responses in shell scripts and CI pipelines.
- Programmatically updating Kubernetes manifests, Helm values, GitHub Actions workflows, or Docker Compose YAML files.
- Converting cleanly between JSON, YAML, CSV/TSV, and `.env` formats in automation pipelines.
- Replacing brittle `grep`/`sed`/`awk` edits on structured config files with schema-aware transformations.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Never parse or mutate JSON/YAML with `sed`, `awk`, or regex; always use `jq` or `yq` so escaping and types remain intact.
- Distinguish `mikefarah/yq` (Go v4) from `kislyuk/yq` (Python jq wrapper) and pin the exact syntax for the installed binary.
- Use `--arg` / `--argjson` in `jq` and `env(...)` in `yq` to inject shell variables safely without string interpolation injection.
- Use `//` (alternative operator) and `?` (error suppression) deliberately so missing optional keys do not silently corrupt outputs.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Source Format & Sample Payload** | Input file format (JSON, NDJSON/JSONL, YAML, TOML) and a representative sample structure. |
| **Installed Tool Versions** | Exact versions (`jq --version`, `yq --version`) to ensure compatible flags and operators. |
| **Transformation Specification** | Exact fields to filter, aggregate, rename, merge, or patch in-place. |
| **Output Format & Null Policy** | Target output format (`-r` raw string, compact JSON `-c`, TSV `@tsv`, or YAML) and behavior when keys are missing. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Verify Tool Flavor and Inspect Input
  - Check `yq --version` to confirm whether `mikefarah/yq` v4 or Python `yq` is installed.
  - Inspect top-level keys and types (`jq 'keys'` or `yq 'keys'`) on a sample file before writing the filter.

### Step 2: Build Safe Parameterized Filters
  - Pass shell variables via `jq --arg name "$VAR"` or `yq '.key = strenv(VAR)'` instead of double-quoted string interpolation.
  - Use `select(...)`, `map(...)`, and `group_by(...)` for array transformations; handle null/missing fields explicitly with `// "default"`.

### Step 3: Handle Streaming and Multi-Document Inputs
  - For large JSONL/NDJSON files, stream line-by-line or use `jq -n --stream` to keep memory bounded.
  - For multi-document YAML (`---`), preserve document separators or target a specific document index (`select(di == 0)` in yq).

### Step 4: Perform Atomic In-Place Config Patches
  - In `jq`, write output to a temp file (`jq ... file.json > file.json.tmp && mv file.json.tmp file.json`) rather than redirecting onto the input file.
  - In `mikefarah/yq` v4, use `yq -i` only after testing the expression without `-i` and inspecting the diff.

### Step 5: Validate Output Schema and Diffs
  - Re-parse generated JSON/YAML (`jq empty out.json` or `yq '.' out.yaml >/dev/null`) to verify syntax validity.
  - Compare `diff -u` before and after to confirm comments (in yq) and unrelated keys were preserved.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Shell injection guard: `jq --arg k "$VAL" '.a = $k'` safely escapes quotes and newlines; `jq ".a = \"$VAL\""` is unsafe.
- Raw output: use `jq -r` when piping single strings to shell variables, otherwise strings retain surrounding quotes.
- Truncated file trap: `jq '.a = 1' file.json > file.json` truncates `file.json` to 0 bytes before `jq` reads it; always use a temp file.
- CSV/TSV export: use `@tsv` or `@csv` in `jq` with `-r` so embedded commas and quotes are properly escaped.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Redirecting `jq` stdout directly back into the input file (`> input.json`), wiping the file empty.
- [!] Mixing up `mikefarah/yq` (`yq '.a' file.yml`) with `kislyuk/yq` (`yq -y '.a' file.yml`) in CI scripts.
- [!] Using `jq` string interpolation inside bash double quotes, breaking on `$` or special characters.

### Verification Checklist
- [ ] Tested `jq` or `yq` filter expression using `--arg` / `strenv` for all dynamic values.
- [ ] Atomic temp-file write pattern for any JSON/YAML in-place updates.
- [ ] Syntax validation (`jq empty` / `yq`) and clean `diff -u` verification.
- [ ] Handling documented for missing/null keys and multi-document YAML if applicable.
