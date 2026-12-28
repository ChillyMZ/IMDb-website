# ChillyMZ ratings site

Chapter-by-chapter book ratings. Next.js static export, deployed to GitHub Pages at https://chillymz.github.io/IMDb-website/ on merge to `main`. Data and API live in Supabase (edge function `chillymz-api`, schema `chillymz`).

@DESIGN.md

## Working here

- Build: `GITHUB_ACTIONS=true npx next build` (basePath `/IMDb-website`).
- Tests: `node --test tests/static-auth.test.cjs tests/seo-pages.test.cjs tests/visit-analytics.test.cjs tests/reader-stats.test.cjs tests/catalogue-search.test.cjs tests/reminders.test.cjs tests/reader-pulse.test.cjs tests/argued.test.cjs tests/shelf-import.test.cjs tests/insights.test.cjs`. The other test files need a database.
- Styles: add to `app/live/brand.css`, using the tokens in DESIGN.md.
- Check every UI change on a 390px wide phone screen.
- Local test runs talk to the live database: block or clean up any test ratings.

## Design skills

`.claude/skills/` holds the interfaces.dev skills (MIT): `better-interface` for a full review; `better-ui`, `better-motion`, `better-typography`, `better-colors`, `better-accessibility`, `better-layout` and `better-writing` for one area; `interface-review` for a branch or PR; `viewport-audit` to check every screen width.
