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

| Phase | Scope                                                        | Test type              | Status  |
|-------|--------------------------------------------------------------|------------------------|---------|
| 0     | Repository skeleton, rules and project docs                  | None                   | Done    |
| 1     | Backend scaffold, tooling and CI pipeline                    | Unit                   | Pending |
| 2     | App factory, error classes and error middleware              | Unit / API             | Pending |
| 3     | Prisma schema, migrations and test database setup            | Integration            | Pending |
| 4     | User registration                                            | Unit / API             | Pending |
| 5     | Login, JWT and auth/role middleware                          | Unit / API             | Pending |
| 6     | List upcoming events and get event by id                     | Unit / API             | Pending |
| 7     | Event search                                                 | Unit / API             | Pending |
| 8     | Admin event create, update and delete                        | Unit / API             | Pending |
| 9     | Admin add seats                                              | Unit / API             | Pending |
| 10    | Book tickets (atomic seat decrement, concurrency)            | Unit / API             | Pending |
| 11    | My bookings and cancellation                                 | Unit / API             | Pending |
| 12    | Frontend scaffold, routing and auth screens                  | Unit (Vitest/RTL)      | Pending |
| 13    | Frontend events, booking, my bookings and admin screens      | Unit (Vitest/RTL)      | Pending |
| 14    | End-to-end tests with Selenium (Page Object Model)           | UI-Selenium            | Pending |
| 15    | Deployment, final test report, screenshots and README        | All suites             | Pending |
