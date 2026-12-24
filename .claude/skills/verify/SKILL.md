---
name: verify
description: Check a change to this repository end to end before committing or pushing it. Rebuilds the ledgers in order, proves the committed data and the site data are current, runs the pipeline, site and browser tests, looks at changed charts at phone and desktop widths, and confirms the deploy. Use after any change to inputs, data, pipeline, copy, report or site code, and before telling the user a change is done.
---

# Verify a change

Work from the repository root. Run the steps in order; at the first failure, fix the cause and start again from that step. Report what ran and what passed, failed or was skipped.

## 0. Environment

`.venv/bin/python` and `site/node_modules` should exist (the cloud environment's setup script creates them). If not:

```
uv venv -p 3.11 .venv
uv pip install --python .venv/bin/python "scipy==1.17.*" "matplotlib==3.10.*" -r pipeline/requirements.txt
(cd site && npm ci)
```

## 1. Ledgers, in dependency order

Rebuild all four after any change to a hand-entered input: `scripts/arena_ledger/ledger_inputs.py`, `scripts/arena_threats/build.py`, `scripts/arena_threats/compare.py`, anything in `data/authorities/` (`lease_clock.csv` feeds `arena_ledger.csv`), `data/inputs/` or `data/who_pays/`.

```
.venv/bin/python scripts/arena_ledger/build_ledger.py
.venv/bin/python scripts/arena_ledger/write_totals.py
.venv/bin/python scripts/arena_threats/build.py
.venv/bin/python scripts/arena_threats/compare.py
.venv/bin/python scripts/arena_ledger/report_charts.py
```

Then reproduce the CI check, which fails a push whose committed data is stale:

```
git add -A data && .venv/bin/python scripts/arena_ledger/build_ledger.py && .venv/bin/python scripts/arena_ledger/write_totals.py \
  && .venv/bin/python scripts/arena_threats/build.py && .venv/bin/python scripts/arena_threats/compare.py && git diff --exit-code -- data
```

Read `git diff --stat` and the diff of every data file: only the rows you meant to change may move. Rewriting a CSV with a script can re-quote other rows or split a field that holds a comma; use the `csv` module and check the result parses with the same number of columns.

## 2. Sources and site data

```
.venv/bin/python pipeline/registry.py seed YYYY-MM-DD     # today's date; adds entries for newly cited URLs
.venv/bin/python pipeline/registry.py check
.venv/bin/python pipeline/datapackage.py                  # after adding a CSV or a column
.venv/bin/python pipeline/build.py
.venv/bin/python pipeline/build.py --check                # run it twice: the second run catches unordered SQL
.venv/bin/python -m pytest pipeline/tests -q
```

- Curate every seeded entry in `pipeline/sources.yaml`: the page's real title, `title_from: curated` (allowed values: ledger description, page title, url, curated), publisher, origin, date; delete `review:` lines once handled. A new domain goes in `pipeline/domains.yaml`. A source that is no longer cited moves to `pipeline/sources_extra.yaml`.
- Every `sources_sql` with `distinct` needs an `order by`, or the generated files change from run to run.
- A stat built from a typed value needs `evidence` whose `contains` text appears in the named file.

## 3. Site

```
cd site
npx astro check
npm test
npm run build                       # applies the copy rules to every content file
node scripts/check-links.mjs
CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --trace off
```

Copy rules the build enforces: every number is a `{{token}}` (years, full dates such as "Dec. 1, 2026" and year ranges excepted; a date without its year is a typed numeral); no number words (two to ninety, half, twice, dozen and the like); no em or en dashes; every paragraph cites source ids.

A new chart needs all of: the component in `src/components/charts/`, an entry in `src/components/Chart.astro`, `src/lib/figures.ts` and `src/lib/tables.ts`, copy in `src/content/figures.yaml`, a `- fig:` block in the story, and its id in the figure list in `tests/site.spec.ts`.

## 4. Look at it

Run `npx astro preview --port 4329` in the background and take screenshots with Playwright (`chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })`) of every changed chart and section at 390 and 1280 px, in light and dark color schemes. Look at each one: labels that overlap or are cut off, repeated words, a bar or label that disagrees with the copy, a paragraph too dense to read. The page must not scroll sideways at 360 px.

## 5. Records and hand-written numbers

- Each new figure carries a source URL and a label: (a) computed, (b) primary document, (c) press or secondary. Check it against the document itself, tables as well as prose.
- `notes/verification.md`: what was checked and against what; corrections under "Corrections made during the work"; sites that could not be reached under "Not reachable from the build environment".
- `README.md` and `report/*.md` repeat many figures by hand. Before committing, save `git show HEAD:site/src/generated/stats.json`, list the stats whose display changed, and search both files for each old value.
- No em dashes and no AI or tool names in files, commits or pull requests. Commit as realvivek (`75518860+realvivek@users.noreply.github.com`), with no trailers.

## 6. After pushing

Every workflow on the pushed commit must pass, on both branches:

```
gh api "repos/realvivek/NBA-Arena-Funding/actions/runs?head_sha=$(git rev-parse HEAD)" \
  --jq '.workflow_runs[] | [.name, .head_branch, .status, .conclusion] | @tsv'
```

Expect Checks on `update-2026-10` and `main`, GitHub Pages and the Render deploy. Wait for them by polling in a background command, not with a foreground sleep. Then open https://realvivek.github.io/NBA-Arena-Funding/ with a cache-busting query: every page loads without errors, the headline matches `expanded_public` in `stats.json`, and each changed chart renders.
