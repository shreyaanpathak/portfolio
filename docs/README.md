# Docs

Notes for whoever works on the site: the design specs and plans, the code audit, references for the fight and the
sound, and the SQL for the Architect's shared wall. None of it is published. Start with
`superpowers/specs/theme-contract.md` for how a world plugs into the main page, and `code-quality-report.md` for the
state of the code.

| File                     | What it is                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code-quality-report.md` | The October 2026 audit of the site's JavaScript (repetition, one job per function, naming, data, folder docs, ESLint, bugs found in passing) and a plan to fix it, citing file:line at commit `3248bca`. |
| `fight-lexicon.md`       | The fight's words (Snap, Open, Drive, Turn, Lift, Floor, the plates and the rest), agreed 2026-10-11; the code, its comments and the docs use them.                                                      |
| `fight-choreography.md`  | Both films' fights read move by move from the reference clips, with timecodes, and where our fight differs.                                                                                              |
| `sound-effects.md`       | Every sound the site uses: what it is, where and when it plays, the clip that plays it, or what's still to make.                                                                                         |
| `assets-to-download.md`  | The models in the site, candidates that could be better, and what only the owner can provide (the face photo, the résumé file).                                                                          |
| `visitor-wall.sql`       | Sets up the Architect's shared wall on Supabase: the closed table and its two open functions, `wall()` and `visit()`.                                                                                    |
| `events-preview.png`     | Four stills of the events (the siege's helm, the Deus Ex Machina, Smith in the rain, the burn); not referenced anywhere, and not in git yet.                                                             |
| `superpowers/`           | The specs and plans the site was built from (see its README).                                                                                                                                            |
