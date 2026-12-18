<#
.SYNOPSIS
PowerShell runner for standalone skill repository aut-jq-yq-json-yaml-pipelines.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/aut-jq-yq-json-yaml-pipelines'
)

$ErrorActionPreference = 'Stop'
$SkillId = '233'
$SkillSlug = 'aut-jq-yq-json-yaml-pipelines'
$RepoUrl = 'https://github.com/vbc-official/aut-jq-yq-json-yaml-pipelines.git'

$RequiredInputs = @(
    @{ Field = 'Source Format & Sample Payload'; Detail = 'Input file format (JSON, NDJSON/JSONL, YAML, TOML) and a representative sample structure.' },
    @{ Field = 'Installed Tool Versions'; Detail = 'Exact versions (`jq --version`, `yq --version`) to ensure compatible flags and operators.' },
    @{ Field = 'Transformation Specification'; Detail = 'Exact fields to filter, aggregate, rename, merge, or patch in-place.' },
    @{ Field = 'Output Format & Null Policy'; Detail = 'Target output format (`-r` raw string, compact JSON `-c`, TSV `@tsv`, or YAML) and behavior when keys are missing.' }
)
$Checklist = @(
    'Tested `jq` or `yq` filter expression using `--arg` / `strenv` for all dynamic values.',
    'Atomic temp-file write pattern for any JSON/YAML in-place updates.',
    'Syntax validation (`jq empty` / `yq`) and clean `diff -u` verification.',
    'Handling documented for missing/null keys and multi-document YAML if applicable.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Transforming Complex JSON and YAML Configs with jq and yq'
            Category = 'Workflow Automation & Scripting'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
