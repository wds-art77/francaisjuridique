# FrançaisJuridique.be: repository conventions

Baseline: `docs/specification.md`. Protocol and phases: `docs/master-prompt.md`.
Progress and gates: `docs/implementation-status.md` (update it with every change).

## Commands

- `npm ci`, `npm run dev`
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` must pass before a commit
- Local Supabase: `npx supabase start`; journey test: `tests/e2e/journey.cjs`

## Rules

- Synthetic data only. No student records, textbook text, credentials or secrets in
  the repository, logs, screenshots or CI. This repository is public.
- No deployment, DNS change, paid service, real AI provider or real student data
  without the owner's explicit approval.
- No university or publisher logo. Brand assets derive from `assets/brand/logo-original.png` only; never redraw the logo.
- Answer keys stay in `server-only` modules and reach the browser only after an attempt.
- Demo content is original, marked as demo, and awaits teacher review. Never invent
  textbook sections, page references or citations.
- Interface strings live in `lib/i18n/` for both nl-BE and fr-BE. Mark French and
  Dutch passages with the right `lang` attribute.
- Target WCAG 2.2 AA. Gold `#B18A49` is an accent for rules and borders on light
  backgrounds, never body text there. No colour-only status.
- No AI scoring, ranking, proficiency inference or adaptive progression.
- Roles come from `memberships` only, checked through `requireMember()` on every
  protected page and route. Every new table needs RLS, explicit grants and a test in
  `tests/integration/rls.test.ts`.
- The service-role client is for invitations, revocations and the usage ledger only,
  after the caller is authorised.
- AI: one configured provider, no fallback, fail closed. Log token counts and codes,
  never messages or replies. Prompts are versioned in `lib/ai/prompts/`.
- Do not mark work done because code exists; record the verification that was run.
