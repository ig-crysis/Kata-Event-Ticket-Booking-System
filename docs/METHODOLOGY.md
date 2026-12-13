# Methodology

This project is built with strict Test-Driven Development (TDD). The full rules live in
[`CLAUDE.md`](../CLAUDE.md); this file explains the workflow and tracks progress phase by phase.

## Red-Green-Refactor

Every behaviour is delivered in three small steps:

1. **RED**: write the failing test(s) first and run them to show they fail for the right reason
   (an assertion failure, not a typo or a missing import). If TypeScript needs a symbol to compile,
   a stub that throws `"Not implemented"` is added. Only tests and stubs are committed.
2. **GREEN**: write the minimum production code that makes the tests pass, then run the whole suite.
3. **REFACTOR**: improve naming and structure while every test stays green. Skipped when there is
   nothing worth changing.

Each step is its own commit and is pushed immediately, so CI on GitHub shows the ❌ → ✅ pattern
for every behaviour. Bugs follow the same loop: a RED commit that reproduces the bug, then a GREEN fix.

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org/) are used
(`feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `style`, `ci`, `build`).

| Step     | Message format                                   |
|----------|--------------------------------------------------|
| RED      | `test(<scope>): RED - <behaviour>`               |
| GREEN    | `feat(<scope>): GREEN - <behaviour>` (or `fix`)  |
| REFACTOR | `refactor(<scope>): REFACTOR - <what>`           |
| Docs     | `docs: phase <N> changelog, test cases and summary` |

- Subject in the imperative mood, at most 72 characters.
- The body explains what and why, plus one honest line on what the AI generated and what was adjusted.
- Every commit ends with a `Co-authored-by:` trailer naming the AI assistant.
- History is never rewritten: no squash, rebase, amend or force-push. Mistakes are undone with `git revert`.
- Each phase runs on its own branch `phase-N-<short-name>` and lands on `main` through a PR merged
  with "Create a merge commit". After merging, `main` is tagged `phase-N-done`.

## Phases

Scopes follow the build plan in [`BUILD_PROMPTS.md`](BUILD_PROMPTS.md).

| Phase | Scope                                                           | Test type                       | Status      |
|-------|-----------------------------------------------------------------|---------------------------------|-------------|
| 0     | Repository skeleton, rules and project docs                     | None                            | Done        |
| 1     | Backend foundation (tooling, Prisma schema, CI, error handling) | Unit / API                      | Done        |
| 2     | Authentication (register, login, JWT middleware, admin seed)    | Unit / API                      | Done        |
| 3     | Event management (admin CRUD)                                   | Unit / API                      | Done        |
| 4     | Event listing and search                                        | Unit / API                      | Done        |
| 5     | Booking and seat management                                     | Unit / API                      | Done        |
| 6     | My bookings and cancellation                                    | Unit / API                      | Done        |
| 7     | Backend hardening and test report                               | Unit / API                      | Done        |
| 8     | Frontend foundation and Selenium harness                        | Unit (Vitest/RTL) / UI-Selenium | Done        |
| 9     | Live deployment (Neon, Render, Vercel)                          | Unit / API / UI-Selenium smoke  | Code ready  |
| 10    | Auth UI                                                         | Unit (Vitest/RTL) / UI-Selenium | Pending     |
| 11    | Events dashboard, search and filters                            | Unit (Vitest/RTL) / UI-Selenium | Pending     |
| 12    | Booking flow and My Bookings                                    | Unit (Vitest/RTL) / UI-Selenium | Pending     |
| 13    | Admin UI                                                        | Unit (Vitest/RTL) / UI-Selenium | Pending     |
| 14    | Full regression and test reports                                | All suites                      | Pending     |
| 15    | Polish and delivery                                             | All suites                      | Pending     |
