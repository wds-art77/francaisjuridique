# FrançaisJuridique.be

Independent bilingual practice companion for legal French, designed by
Werner-Édouard de Saeger van Nattenhaesdonck for Dutch-speaking law students.

**Status: Phase 0 design prototype.** Synthetic demo content only. No login, no
database, no AI, no student data. All content awaits teacher review. Not affiliated
with or endorsed by any university or publisher.

## Run locally

Requires Node.js 20.9 or later.

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```

## What the prototype shows

| Route | Content |
|---|---|
| `/` | Public landing page |
| `/prototype/parcours` | Student home with honest empty states |
| `/prototype/lexique` | Twelve demo glossary terms (Belgian law) |
| `/prototype/exercice` | One multiple-choice exercise, checked on the server |

The interface defaults to Dutch (nl-BE) with a French (fr-BE) switch. The choice is
stored in one functional cookie.

## Documentation

- `docs/specification.md`: requirements baseline
- `docs/master-prompt.md`: operating protocol and phases
- `docs/implementation-status.md`: what is done, how it was verified, open gates
- `CLAUDE.md`: repository conventions
