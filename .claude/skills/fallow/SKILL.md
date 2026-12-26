---
name: fallow
description: Use Fallow in Diversif to check a change, find unused code, detect duplication or import cycles, and inspect complexity or architecture.
---

# Fallow in Diversif

Use the version in `bun.lock`. In a fresh checkout, run `bun install --frozen-lockfile` at the repo root.

Read `node_modules/fallow/skills/fallow/SKILL.md` for the commands this version supports. Resolve its references from that directory. Run the local CLI as `node_modules/.bin/fallow`.

See the `boundaries` job in `.forgejo/workflows/ci.yml` for the whole-repo checks and the PR-only `Fallow audit` step.
