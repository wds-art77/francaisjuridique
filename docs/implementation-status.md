# Implementation status

Last updated: 26 December 2026.

## Phase 0: design prototype

### Done and verified

- Next.js 16 App Router scaffold, TypeScript strict, Tailwind 4, self-hosted
  Source Serif 4 and Inter, npm lockfile.
- Visual identity built on the owner's logo (received 26 December 2026): logo in
  the header, favicon from its figure, tricolour rule, specified palette.
- Bilingual interface (nl-BE default, fr-BE switch) with `lang` attributes.
- Landing page, student home, glossary with 12 original demo terms, one
  multiple-choice exercise whose key is held in a server-only module.
- Baseline security headers.

Verification run on 26 December 2026:

| Check | Command or method | Result |
|---|---|---|
| Types | `npm run typecheck` | pass |
| Lint | `npm run lint` | pass |
| Build | `npm run build` | pass |
| Automated accessibility | axe-core (WCAG 2.0 to 2.2 A and AA rules) in Chromium on 6 page states | 0 violations |
| Answer key exposure | fetched exercise HTML before an attempt | rationale and key absent |
| Exercise flow | empty submit, wrong answer, keyboard-only correct answer | behave as intended |
| Language switch | switch to French | `html lang="fr-BE"`, French strings |
| Reflow | 320 px viewport on 3 pages | no horizontal scroll |

The browser checks were run ad hoc and are not yet part of the repository or CI.
Automated accessibility results are not a certification.

### Deployment

The owner deployed the prototype on Vercel (Frankfurt) and pointed
`francaisjuridique.be` to it on 26 December 2026. The apex redirects to
`www.francaisjuridique.be`. Pages carry `noindex, nofollow`.

Checked on the live site with plain HTTP requests on 26 December 2026: four pages
return 200 in Dutch, French via the language cookie, exercise flow (empty, wrong,
right), key absent before an attempt, logo and icon served, security headers and
HTTPS redirect present. Vercel's security checkpoint blocked the automated browser,
so the accessibility scan was not repeated on the live site.

## Accounts and AI tutor (started 26 December 2026)

Owner decisions on 26 December 2026: first users are the owner and test accounts
only; sign-in by invitation and e-mailed link; Claude API as provider; a Supabase
project created by the owner.

### Done and verified locally

- Schema with row-level security: cohorts, profiles, memberships (roles), AI usage
  ledger, audit events. Atomic budget reservation and settlement functions.
- Sign-in by one-time e-mailed link for invited addresses only; sign-out; server-side
  membership check on every protected page and API call.
- Teacher page: member list, give access, revoke access, month totals of AI use.
- Tutor: `/tuteur` and `/api/tutor`, structured reply, daily turn limit, monthly cap,
  no conversation storage, citations stripped unless retrieved (none exist yet).
- Provider adapter with a fake provider and a Claude API provider. No fallback.
- Fail-closed configuration: with no keys the site stays the public prototype.

| Check | Method | Result |
|---|---|---|
| Unit and policy tests | `npm test` (41 tests; policies run against the real migration in an in-process Postgres) | pass |
| Lint, types, build | `npm run lint`, `npm run typecheck`, `npm run build` | pass |
| Migration on Supabase | `npx supabase start` applies it to a local Supabase | applied |
| Journey in a browser | `tests/e2e/journey.cjs` against local Supabase, fake provider: 17 checks covering neutral reply to an uninvited address, link sign-in, invitation, student blocked from the teacher page, two tutor turns, daily limit, totals, revocation, sign-out | pass |
| Direct database API as a student | own membership only, no usage rows of others, role change 403, budget functions 403, cohort totals 403, audit log 403; anonymous 401; open sign-up refused | as intended |
| Link reuse | same link opened in a second browser | refused |
| No keys configured | protected pages redirect to sign-in, tutor API 401 or 403, health reports both features off | as intended |

### Not verified

- **No real call to the Claude API has been made.** No key was available in
  development. The provider code follows the SDK documentation and type-checks,
  but its first real request will happen on the live site.
- The owner's hosted Supabase project and its e-mail delivery.
- Concurrency of the budget lock under real parallel load (the logic is tested
  sequentially only).
- Accessibility scan and manual review of the new pages.

### Not built yet

- Teacher multi-factor sign-in, session revocation on demand, rate limiting per IP.
- Source registry, retrieval and citations (the tutor has no sources).
- Error-report form, privacy export and deletion, saved history.
- Privacy notice, data map, AI Act assessment, threat model.
- The journey test in CI.

Real students must not be invited until the privacy and institutional gates in
the specification are met.

### Not done

- A vector (SVG) version of the logo; the supplied file is a PNG.
- Manual keyboard, screen reader and 200% zoom review.
- Content Security Policy (planned with authentication in Phase 1).
- Voice: not started.
- Privacy notice, data map, AI Act assessment, threat model: not started.
- Demo content has not been reviewed by a teacher.

### Open gates and owner decisions

- This repository is public; the specification called for a private one.
- Approve the architecture, scope, data flow and budget before Phase 1.
- Syllabus, textbook rights, controller and processor roles, AI provider, retention.
