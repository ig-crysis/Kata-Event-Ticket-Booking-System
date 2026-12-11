# Changelog

## How this file is maintained

A new section is added at the end of every phase, as part of the end-of-phase checklist in
[`CLAUDE.md`](../CLAUDE.md). Each section lists what was added, changed and fixed, the files and
endpoints touched, and the decisions taken. Sections are appended in phase order and never rewritten.

## Phase 0: Repository skeleton

### Added
- Folder structure: `backend/`, `frontend/`, `e2e/`, `docs/`, `docs/screenshots/`, `docs/test-reports/`, `prompts/`.
- Root `.gitignore`.
- `docker-compose.yml` with PostgreSQL 16 services `db` (port 5432, `tickets_dev`) and `db_test` (port 5433, `tickets_test`).
- `CLAUDE.md` with the project rules.
- `docs/METHODOLOGY.md`, `docs/CHANGELOG.md`, `docs/TEST_CASES.md`, `docs/TEST_SUMMARY.md`.
- `README.md` skeleton.

### Decisions
- No application code in Phase 0.
- Phase 0 is committed directly to `main`; every later phase uses a `phase-N-<short-name>` branch and a PR.
- The test database has no volume so it can be thrown away between runs.
