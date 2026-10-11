# Recording the query plan

What makes `../plan.js`: the portfolio's database seeded at full size in real Postgres (PGlite, Postgres compiled to
WebAssembly), the buffer cache emptied, and the profile query run with `EXPLAIN (ANALYZE, BUFFERS)` and
`track_io_timing` on. Run `npm install` in this folder once, then `node tools/capture-plan.mjs` from `intro/`. Nothing
here is published (the build leaves it out).

| File                                | What it is                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `capture-plan.mjs`                  | The recording: seeds, runs and writes `../plan.js` (the shared logic is `../plan-core.js`).  |
| `package.json`, `package-lock.json` | Its one dependency, `@electric-sql/pglite` (installed into the git-ignored `node_modules/`). |
