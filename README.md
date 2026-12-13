# bilalminhas.com

My portfolio: a calm, fast, static site, with a 3D gallery mode and an in-browser AI guide on the way (see [PLAN.md](PLAN.md)).

Next.js 16 (App Router, all pages prerendered) · React 19 · TypeScript · CSS Modules · Vitest · GitHub Actions · Vercel

## Editing content

Everything on the site comes from typed files in `src/content/`:

| File | What it holds |
|---|---|
| `profile.ts` | Name, headline, intro, about, email, links |
| `projects.ts` | Projects. Set `draft: true` to hide one until it's live |
| `experience.ts` | Jobs, newest first |
| `skills.ts` | Skill groups |

`tests/content.test.ts` checks the content: unique slugs, a live link and highlights for every published project, short taglines, and no phone numbers.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test
npm run lint
npm run typecheck
npm run build
```

CI runs lint, typecheck, tests and build on every push. Vercel deploys every push to the production branch.
