# ECC `.cursor/` inventory (agent-sort pass)

**Evidence date:** Generated during `.cursor/` balanced trim.  
**Repo stack:** Next.js `16.2.4`, React `19`, TypeScript `5`, Tailwind `4`, ESLint `eslint-config-next`, Vitest `3` — see root [`package.json`](../../package.json). Primary sources live under `app/**/*.tsx`, `lib/**/*.ts`. Python appears only under `.cursor/` (hooks/skills helpers), not product code.

## 1) DAILY (match repo workflow — load / invoke intentionally)

| Component | Type | Evidence / justification |
|-----------|------|-------------------------|
| `rules/common-*.mdc`, `superpowers-workflow.mdc` | rules | `alwaysApply: true`; project-wide workflow + testing/security baseline |
| `rules/typescript-*.mdc`, `web-*.mdc` | rules | Globbed to `*.ts`/`*.tsx` and web UI — matches Next app |
| `skills/brainstorming`, `skills/writing-plans` | skills | [`AGENTS.md`](../../AGENTS.md) mandates spec/plan before non-trivial features |
| `skills/tdd-workflow` | skills | Vitest in `package.json`; aligns with repo testing rule |
| `skills/nextjs-turbopack`, `skills/frontend-patterns`, `skills/frontend-design` | skills | Next + React UI work |
| `skills/backend-patterns`, `skills/api-design` | skills | `app/api/**` routes and `lib/backend/**` present |
| `skills/documentation-lookup` | skills | Next.js API drift vs training data |
| `skills/e2e-testing` | skills | Critical flows policy in common rules |
| `commands/brainstorm`, `commands/plan`, `commands/tdd`, `commands/code-review`, `commands/orec`, `commands/build-fix`, `commands/verify` | commands | Core manual triggers documented in [`MANUAL_TRIGGER_TOOLS.md`](../MANUAL_TRIGGER_TOOLS.md) |
| `agents/planner`, `code-reviewer`, `tdd-guide`, `typescript-reviewer`, `build-error-resolver`, `security-reviewer`, `e2e-runner` | agents | Match trimmed `.cursor/agents/` set for TS/Next |

## 2) LIBRARY (keep in repo; use on demand — not stack-default)

| Bucket | Examples |
|--------|-----------|
| Framework stacks absent from product code | `skills/django-*`, `skills/laravel-*`, `skills/springboot-*`, `skills/kotlin-*`, `skills/golang-*`, `skills/rust-*`, `skills/dotnet-*`, `skills/nestjs-*`, `skills/dart-flutter-*`, `skills/android-*`, `skills/compose-*`, `skills/cpp-*`, `skills/perl-*`, `skills/java-*` |
| Cross-functional / content | `skills/article-writing`, `skills/content-engine`, `skills/market-research`, `skills/investor-*`, `skills/frontend-slides` |
| Meta / harness | `skills/agent-sort`, `skills/configure-ecc`, `skills/skill-stocktake`, `skills/eval-harness`, `skills/verification-loop`, `skills/continuous-learning*` |
| Commands | Remaining slash commands under `.cursor/commands/` not listed as DAILY (orchestration, hookify, instinct, prp-*, pm2, etc.) |

## 3) Install plan (already applied for this workspace)

1. **Removed** `.cursor/.agents/` — Cursor-only; duplicated Claude Code plugin skill mirror.
2. **Pruned** `.cursor/commands/` — dropped Go/Kotlin/Rust/C++/Flutter/Gradle/GAN-specific shims (restore via git tag `ecc-cursor-pre-trim-*` if needed).
3. **Pruned** `.cursor/agents/` — dropped matching stack-specific resolver/reviewer prompts.
4. **Pruned** `.cursor/rules/` — kept `common-*`, `superpowers-*`, `typescript-*`, `web-*`, `python-*` only.
5. **Synced** [`AGENTS.md`](../../AGENTS.md), [`.cursor/AGENTS.md`](../../.cursor/AGENTS.md), [`docs/MANUAL_TRIGGER_TOOLS.md`](../MANUAL_TRIGGER_TOOLS.md), [`configure-ecc/SKILL.md`](../../.cursor/skills/configure-ecc/SKILL.md).

## 4) Verification report

| Check | Result |
|-------|--------|
| `.cursor/.agents/` | Removed |
| `.cursor/agents/*.md` | 26 files (TS/web/general ECC) |
| `.cursor/commands/*.md` | 63 `.md` files after stack prune |
| `.cursor/rules/*.mdc` | 28 files (common + TS + web + python + superpowers) |
| `.cursor/skills/**/SKILL.md` | 67 skills retained (library majority) |

## 5) Optional follow-up

- Re-run this classification when the repo adds a new primary language (e.g. Kotlin mobile client).
- For deeper skill/command bucketing with grep evidence tables, re-invoke [`.cursor/skills/agent-sort/SKILL.md`](../../.cursor/skills/agent-sort/SKILL.md) after major stack changes.
