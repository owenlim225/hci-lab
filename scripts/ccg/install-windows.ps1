#Requires -Version 5.1
<#
.SYNOPSIS
  Bootstrap codeagent-wrapper + ~/.claude/.ccg prompts on Windows (ECC multi-plan/multi-execute).

.PARAMETER SkipCloneBuild
  Only install prompts into ~/.claude/.ccg/prompts (no wrapper build).

.PARAMETER PromptSourceRoot
  Override prompts folder (default: sibling ./prompts next to this script).
#>
param(
  [switch]$SkipCloneBuild,
  [string]$PromptSourceRoot = ""
)

$ErrorActionPreference = "Stop"

function Ensure-Dir([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) {
    New-Item -ItemType Directory -Path $Path | Out-Null
  }
}

$claudeHome = Join-Path $env:USERPROFILE ".claude"
$binDir = Join-Path $claudeHome "bin"
$ccgPromptsDest = Join-Path $claudeHome ".ccg\prompts"

$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$promptSource = if ($PromptSourceRoot -ne "") { $PromptSourceRoot } else { Join-Path $scriptRoot "prompts" }

Write-Host "Claude home: $claudeHome"
Ensure-Dir $claudeHome
Ensure-Dir $binDir

Write-Host "Installing CCG prompts from:`n  $promptSource`n-> $ccgPromptsDest"
Ensure-Dir $ccgPromptsDest
Copy-Item -Path (Join-Path $promptSource "*") -Destination $ccgPromptsDest -Recurse -Force

if ($SkipCloneBuild) {
  Write-Host "`nSkipCloneBuild: done (prompts only)."
  exit 0
}

$go = Get-Command go -ErrorAction SilentlyContinue
if (-not $go) {
  Write-Warning @"
Go is not on PATH. Install Go 1.21+ (https://go.dev/dl/), reopen the terminal, then re-run without -SkipCloneBuild.

Prompts are already installed to:
  $ccgPromptsDest
"@
  exit 2
}

$cloneRoot = Join-Path $env:TEMP "myclaude-codeagent-src"
$wrapperDir = Join-Path $cloneRoot "codeagent-wrapper"
$exeOut = Join-Path $binDir "codeagent-wrapper.exe"

Write-Host "`nCloning stellarlinkco/myclaude (depth 1) into temp..."
if (Test-Path -LiteralPath $cloneRoot) {
  Remove-Item -LiteralPath $cloneRoot -Recurse -Force
}
& git clone --depth 1 "https://github.com/stellarlinkco/myclaude.git" $cloneRoot

Write-Host "Building codeagent-wrapper -> $exeOut"
Push-Location $wrapperDir
try {
  & go build -o $exeOut .\cmd\codeagent-wrapper
}
finally {
  Pop-Location
}

Write-Host "`nVerifying..."
& $exeOut --version

Write-Host @"

Done.

Add to PATH (PowerShell profile optional):
  `$env:PATH = `"$binDir;`$env:PATH`"

Backends (install separately; wrapper shells out to them):
  - codex: codex CLI on PATH
  - gemini: gemini CLI + ~/.gemini/.env (GEMINI_API_KEY, etc.)
  - claude: claude CLI per wrapper README

Gemini model flag used by repo commands:
  --gemini-model gemini-3-pro-preview

Cursor flow:
  1) Run /multi-plan (plan-only). Save SESSION_ID lines from wrapper output into .claude/plan/*.md
  2) Reply Y when you approve execution
  3) Run /multi-execute with that plan path
"@
