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

### Not done

- A vector (SVG) version of the logo; the supplied file is a PNG.
- Manual keyboard, screen reader and 200% zoom review.
- Content Security Policy (planned with authentication in Phase 1).
- Authentication, database, RLS, teacher area, AI, voice: not started.
- Privacy notice, data map, AI Act assessment, threat model: not started.
- Demo content has not been reviewed by a teacher.

### Open gates and owner decisions

- Confirm that `francaisjuridique.be` is only parked and has no site to preserve.
- This repository is public; the specification called for a private one.
- Approve the architecture, scope, data flow and budget before Phase 1.
- Syllabus, textbook rights, controller and processor roles, AI provider, retention.
