# codeagent-wrapper + multi-model plan/execute on Windows

This repo’s Cursor commands (`multi-plan`, `multi-execute`) assume:

- **Wrapper**: `%USERPROFILE%\.claude\bin\codeagent-wrapper.exe` (historically documented as `~/.claude/bin/codeagent-wrapper`).
- **Role prompts**: `%USERPROFILE%\.claude\.ccg\prompts\{codex,gemini}\*.md`

Upstream wrapper project: [stellarlinkco/myclaude — codeagent-wrapper](https://github.com/stellarlinkco/myclaude/tree/master/codeagent-wrapper) ([README](https://raw.githubusercontent.com/stellarlinkco/myclaude/master/codeagent-wrapper/README.md)).

## One-shot bootstrap (recommended)

From the repo root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\ccg\install-windows.ps1
```

- Copies vendored prompts from `scripts/ccg/prompts/` → `%USERPROFILE%\.claude\.ccg\prompts\`.
- Clones `stellarlinkco/mylaude`, builds `codeagent-wrapper.exe`, installs to `%USERPROFILE%\.claude\bin\`.

If Go is missing, install [Go 1.21+](https://go.dev/dl/), reopen the terminal, re-run the script.

**Prompts only** (no build):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\ccg\install-windows.ps1 -SkipCloneBuild
```

## PATH

Ensure `%USERPROFILE%\.claude\bin` is on your PATH (Windows “Environment Variables”, or per-session):

```powershell
$env:PATH = "$env:USERPROFILE\.claude\bin;$env:PATH"
```

Verify:

```powershell
codeagent-wrapper --version
```

## Backends

The wrapper does **not** ship models. Install the CLIs it shells out to:

| Backend | Requirement |
|--------|----------------|
| `codex` | `codex` on PATH |
| `gemini` | `gemini` on PATH + typical env in `%USERPROFILE%\.gemini\.env` |
| `claude` | `claude` CLI per upstream README |

Configure optional presets in `%USERPROFILE%\.codeagent\models.json` (see upstream README).

## `/ccg:plan` + approval flow in Cursor

This repo maps the docs naming as follows:

| Doc name | Cursor command |
|-----------|----------------|
| `/ccg:plan` | `/multi-plan` |
| `/ccg:execute` | `/multi-execute` |

Typical sequence:

1. Run **`/multi-plan`** with your requirement; ensure the session writes **plan + `CODEX_SESSION` / `GEMINI_SESSION`** into `.claude/plan/<feature>.md` as described in the command text.
2. After you review the plan, reply **`Y`** in chat when you want execution to proceed (required by `multi-execute` guardrails).
3. Run **`/multi-execute`** with `.claude/plan/<feature>.md` (or the agreed task text).

## Invocation notes (Windows vs bash heredocs)

The bundled command specs use bash-style `<<'EOF'`. In PowerShell, pipe here-strings or use `cmd /c` with Git Bash if you copy examples verbatim. Prefer running the wrapper from **Git Bash** or **WSL** if you rely heavily on heredocs; otherwise use `codeagent-wrapper -` and pipe a UTF-8 temp file.

Example (PowerShell, stdin file):

```powershell
$task = @'
ROLE_FILE: C:\Users\YOU\.claude\.ccg\prompts\codex\architect.md
<TASK>
Requirement: ...
Context: ...
</TASK>
OUTPUT: Unified Diff Patch ONLY. Strictly prohibit any actual modifications.
'@
$task | codeagent-wrapper --backend codex - .
```

Adjust `ROLE_FILE` to your real `%USERPROFILE%\.claude\.ccg\...` paths.

For Gemini, include the model flag as in `.cursor/commands/multi-execute.md`:

`--gemini-model gemini-3-pro-preview`
