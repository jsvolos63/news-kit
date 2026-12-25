# Maintaining @jfs/news-kit

This kit's own housekeeping is in good order and can be shown to be: the one
`@jfs` pin moves on the monthly bump (weekly on Mondays until the owner's
2026-11-01 decision; the last seven weekly scheduled bumps succeeded, to
2026-09-28), `package.json` is at 0.14.0 (`release.yml` tags it once `Test`
is green on `main`), and `npm test` is 240 green. None of that is delivery.
Forty-eight exports reach six other repositories as **committed bundler
output**, and a fix here changes nothing in any app until that app re-pins
this kit and re-runs its own vendoring — so the first thing to check is the
delivery table below, not this repo's CI. As of 2026-10-01 market-monitor
carries v0.13.4 — the fix for NWK-1, the feed parser's quadratic scans — since
its monthly bump that morning, and the other five still carry v0.13.3 until
their next bump. On 2026-09-22 one of them was still a version behind on a
security patch. The other two things maintenance here turns on
are that this repo holds the family's canonical sanitizer-policy **source**
gate, and that its CI can go red with no commit in it.

## What runs by itself

| Automation | Fires | Lands by itself | Leaves for a session | How a failure would be noticed |
| --- | --- | --- | --- | --- |
| `.github/workflows/test.yml` → `family-ci.yml@main` (`verify-kit-pins: true`, `maintenance-check: true`, `install-command: npm install`, `prod-audit: true`, `version-guard-paths: index.js bin`) | push to `main`, every `pull_request`, `workflow_dispatch` | — it *is* the gate | nothing | red on the PR or the commit — the one automation here that fails where somebody is already looking |
| `.github/dependabot.yml` + `.github/workflows/dependabot-merge.yml` (`workflow_run` on `Test` completed) | npm monthly, minor+patch grouped; `github-actions` monthly; both with a 7-day `cooldown` (version updates only, FAM-4) | every minor/patch bump, squash-merged on green | **every major**, and any PR body it cannot parse | a PR sits open. Nobody is told. #51 (jsdom 30.0.1) sat 13 days; the 2026-09-22 sweep superseded it. |
| `.github/workflows/kit-pin-bump.yml` (`cron: '11 6 2 * *'`, the 2nd of each month, ~06:11 UTC — half an hour ahead of the consumers' bumps since 2026-10-01, see "The same-cron race") + dispatch, → `kit-pin-bump.yml@main` with `install-command: npm install`, `vendor-sync-command: ''`, `version-bump-command: ''` | monthly (weekly on Mondays until 2026-11-01) | the `@jfs/vendor-cli` pin, the CLAUDE.md and (since vendor-cli 0.22.0) MAINTENANCE.md family blocks, the PR, the squash-merge | nothing, when it works | a red run on its own page, which vendor-cli's family liveness monitor has read every Monday since 2026-09-23. Before that, nothing: it failed twice here with no signal. |
| `.github/workflows/release.yml` (`workflow_run` on `Test` completed, `branches: [main]`) + dispatch | `Test` green on `main` | the `v<version>` tag and its GitHub release | nothing | **nothing.** A missing tag is visible only by comparing the tag list against `package.json`. |

This repo's CI workflow is `test.yml`, not the `ci.yml` the apps use — as in
the three sibling kits, Art-Gallery- and vendor-cli, all of which also name it
`Test`, which is why `release.yml` and `dependabot-merge.yml` here both say
`workflows: [Test]`. That string must match the CI workflow's `name:` exactly
or the trigger silently never fires, and it is genuinely inconsistent across
the family: JFS-Sports' file is `test.yml` too but its workflow is named
`Tests`. There is no deploy, no hosting, no cron beyond the monthly bump, and
no `smoke.yml`-style prober anywhere in this repo. Two automations in the family
open an issue when automation fails: market-monitor's smoke check, for its own
endpoints, and — since 2026-09-23 — vendor-cli's family liveness monitor, which
reads this repo's scheduled runs, bot PRs and pins every Monday and reports on
one rolling hub issue (vendor-cli #60; a healthy run closes it).

**This repo's kit-pin bump was never one of the broken ones.** Verified against
the Actions API on 2026-10-01: ten runs, and all seven *scheduled* runs from
2026-08-17 through 2026-09-28 succeeded (#9, a 2026-09-23 dispatch, did too).
Run #7 (2026-09-14) opened and merged PR #54 as `github-actions[bot]`, so this
repo's *Settings → Actions → General → Workflow permissions* has always granted
Actions the right to create pull requests — the per-repo setting whose absence
silently broke the identical workflow in pwa-kit, fetch-kit and Netlify-kit for
four to five weeks, until it was turned on there by 2026-09-23. Run #8
(2026-09-21, 17 seconds) was a correct no-op — vendor-cli's HEAD at 06:41 UTC
that morning was still the pinned `bf9b859`, and the two commits since landed
later. `git ls-remote --heads origin 'refs/heads/auto/*'` returns nothing here.

Two of the ten runs did fail — the very first scheduled run (2026-08-10) and
a manual dispatch (2026-08-17) — and **nothing reported either**. They are the
local proof of the family block's "Who watches the watchers": the workflow that
protects this kit's whole consumer chain broke on its debut and sat broken for a
week.

**`dependabot-merge.yml` has never merged anything here, correctly.** Of its
nineteen runs (to 2026-10-01 02:58 UTC, read from the Actions API that day),
eighteen concluded `skipped`, and the reason is the reusable job's own `if:` —
it runs only when the triggering `Test` run was a `pull_request` run, by
`dependabot[bot]`, that **succeeded**. It fires on `Test` runs of any kind, and
seventeen of the nineteen followed runs that were not Dependabot's — pushes to
`main`, dispatches, and sessions' own `pull_request` runs (#17–#19 followed
#60's three) — so they skip by design. Run #2 was triggered by
Dependabot's own `Test` run on #51 — which proves the `workflows: [Test]` name
match fires — and skipped because that run was red (the stale CLAUDE.md block,
not jsdom). Run #15 (2026-09-22, run 35796552837) is the one that executed the
job: Dependabot's green `Test` #127 on #57 (jsdom 30.1.0, a major) passed the
`if:`, the `Merge the green Dependabot PR` step ran and succeeded, and #57 was
left open, because a major is not merged (the 2026-09-22 sweep landed jsdom
30 itself, and #57 closed unmerged). So the major-decline branch has run here.
The *merge* path, a grouped minor/patch PR landing, is still unexecuted, and
the first such PR will be its first real test. The name match it depends on is
gated by `test/repo.test.js`. vendor-cli 0.22.0's new hold on grouped
production bumps never applies here: every npm entry Dependabot manages is a
devDependency, and the one production dependency is a `@jfs` git pin it does not
touch.

**A bot-merged bump never gets a CI run of its own on `main`.** `5468b98`, the
2026-09-14 kit-pin bump, has no `Test` run: a push made with the default
`GITHUB_TOKEN` creates no workflow runs, so neither `Test` nor `Release` fired
on it, and the bump workflow's in-workflow `check-command` is the only
evidence it was green. That is why `check-command` must be the whole gate —
it now is, and `test/repo.test.js` holds it to `test.yml`'s list. The next
human-merged commit gets a run (`39ffd45` has `Test` #122, green), so the gap
lasts until then. No tag was missed, because a kit-pin bump does not move the
version, but the weekly check still compares the newest tag against
`package.json` rather than trusting `Release`. Sort the tags by version — a
plain `tail -1` sorts them as text and returns `v0.9.2`:

```
git ls-remote --tags --sort=v:refname origin | tail -1
node -p "require('./package.json').version"
```

**Every bump PR also leaves a red `Test` run with no jobs.** All five `Test`
runs `github-actions[bot]` has here — #101, #105, #119, #129 and #130, on the
bump PRs of 2026-08-31 through 2026-09-28 — are `pull_request` runs that
concluded `failure` in one to three seconds with **zero jobs**, and each bump
merged anyway on its in-workflow `check-command`. Nothing ran, so nothing
failed. But the unfiltered list of `Test` runs then shows a red newest run.
Read `Test` on `main` (`push` and `workflow_dispatch`) for health, as the
weekly check does — the API spelling is
`actions/workflows/test.yml/runs?branch=main&event=push` (and `&event=workflow_dispatch`).
Netlify-kit and fetch-kit get the same zero-job run on their bump PRs now that
their bumps land, and one of fetch-kit's sits at `action_required` (its #84):
an approval gate on a bot-opened PR, which reads as "required approval but was
not approved before it expired" once it lapses, not a failed check. The run
appears to come from vendor-cli's bump design (the PR is opened with the
default `GITHUB_TOKEN`, which is not expected to start `pull_request` runs at
all, yet these exist), so a bump PR that gets a real CI run, or none at all, is
vendor-cli's fix to make, not this repo's. The bump's validation is its own
read-only `prepare` job (vendor-cli 0.21.10's split, FAM-1(a)).

**CI here goes red without a commit here.** `family-ci.yml` checks the
CLAUDE.md family-conventions block against vendor-cli's **main**, not against
this repo's pin, so an edit to the canonical text reddens this repo
immediately. It has happened: `Test` run #111 on `main` failed on 2026-09-09
after vendor-cli 0.21.4 added two sections, and was green again 27 minutes
later once #52 re-synced the block. Since 2026-09-22 `maintenance-check: true`
puts **this file's** canonical block under exactly the same rule, so there are
two synced blocks that a vendor-cli docs commit can turn red — as vendor-cli
0.22.0 (#64) did to both on 2026-10-01, re-synced the same day with
`jfs-claude-md-sync` and `jfs-maintenance-sync`. Neither is a bug to work
around: re-sync and push. (Since 0.22.0 the monthly bump also re-syncs the
MAINTENANCE.md block, so a canonical edit that lands before a bump is carried
by it.)

## The gate

**There is no aggregate `check` script in this repo.** CI runs four commands
in order, fail-fast, and a session before pushing runs the same four:

```
node --check index.js
npm run lint
npm run policy:check
npm test
```

| Step | What it is |
| --- | --- |
| `node --check index.js` | parses the one shipped file. Parsing is not analysis. |
| `npm run lint` | `eslint .` — `index.js` gets browser **and** Node globals (it runs in both), `bin/**` and `test/**` get Node plus browser for the DOM fixtures |
| `npm run policy:check` | `jfs-sanitizer-policy-sync --check index.js`. Prints `2 regions`. **If it ever prints a different count, someone re-introduced a policy mirror.** |
| `npm test` | `node --test` — Node's own discovery over the 19 files in `test/`, 240 cases |

All four are offline, and `kit-pin-bump.yml` passes the same four as its
`check-command`. It used to omit `npm run lint`, on the theory that a
vendor-cli pin bump cannot change `index.js`. But the bump re-resolves the
tree (`npm install --ignore-scripts` rewrites the lockfile after the pin moves),
and a new eslint minor could redden lint while the bump merged green onto a
`main` that then has no CI run. `test/repo.test.js` now fails when the two lists differ.
What else a bump could break that `check-command` cannot see is the
family-ci-only half below; the conventions block is re-synced by the bump
itself.

Checks that run only in CI, with no local spelling:

- the `@jfs` pin pre-flight (`verify-kit-pins: true`), which proves the
  vendor-cli SHA still resolves before `npm install` fails opaquely on it;
- the CLAUDE.md conventions check and, as of this commit, the MAINTENANCE.md
  pair — the canonical-block sync check and the claim check that reads this
  half against the repo;
- the shipped-dependency audit (`prod-audit: true`, i.e.
  `npm audit --omit=dev --audit-level=high` after the install);
- the version-bump guard over `version-guard-paths: index.js bin` — on pull
  requests and, since vendor-cli 0.21.8 (#61, 2026-09-23), on dispatched runs,
  which diff the branch against the default branch from the merge-base, so the
  dispatched run a session merges on carries it too.

This repo has **no** `vendor:sync` / `vendor:check` scripts — it vendors
nothing; it *is* the thing vendored — so family-ci's vendor-script-parity step
prints `scripts absent - skipped`. It passes `prod-audit: true` (since
2026-09-22), like the other three kits: the one production dependency,
`@jfs/vendor-cli`, pulls `esbuild` in behind it and is real production surface
*for every consumer that installs this package*. Since 2026-11-14 the lockfile
is committed and CI installs it with `npm ci --ignore-scripts`, so the audit
reads exactly the tree that was reviewed; `audit: true` and
`audit-signatures: true` add the whole tree and the registry's signatures. It
reported 0 vulnerabilities on 2026-09-22, 2026-10-01 and 2026-11-14.

## What "delivered" means for a kit

The family block's "Green CI is not delivered" applies here with a different
shape: there is no deploy to confirm. Delivery is **six other repositories'
committed vendored copies**, and each one moves only when that repo bumps its
`@jfs/news-kit` pin and re-runs its own vendoring. Measured 2026-09-22 (evening),
against each repo's `origin/main`:

| Consumer | Pins | Format / picks | Vendored header |
| --- | --- | --- | --- |
| John's News | `5468b98` | esm, 9 picks | v0.13.3 |
| Art-Gallery- | `5468b98` | esm, 4 picks | v0.13.3 |
| market-monitor | `5468b98` | esm, 9 picks | v0.13.3 |
| BearsMockDraft | `5468b98` | global, 4 named globals | v0.13.3 |
| Surf-Tracker | `5468b98` | global, 3 named globals | v0.13.3 |
| JFS-Sports | `39ffd45` | full esm **plus** global, 4 named globals | v0.13.3 (both files) |

`5468b98` and `39ffd45` carry the same `index.js` and `bin/` — the commits
between them are docs and CI — so all six ship the same surface. Every
committed copy is also byte-for-byte the size a fresh generation through
`bin/vendor.mjs` produces with the same picks, which is how the README's size
table was re-measured.

Re-checked 2026-10-01 (10:00 UTC) against each `origin/main`, reading each
vendored file's header: John's News, BearsMockDraft, Surf-Tracker and JFS-Sports
pin `51c3d60` and Art-Gallery- pins `5de73b0` — the same `index.js` and `bin/` as
above, so those five still ship v0.13.3 — while **market-monitor pins `72c93de`
and its copy reads v0.13.4**, from its monthly bump that morning (its #460).
**So v0.13.4, the NWK-1 feed-scan fix, is committed in one consumer and pending in
five**, which take it at their next bump. John's News matters most: it runs
`parseFeed` server-side, where one hostile feed used to stall a function past its
ceiling. market-monitor also picks `parseFeed`. The other four see only the
header's version string change, but that alone obliges a re-vendor, a site
version bump and, for each Netlify-hosted app, a production deploy.

**The same-cron race, and its fix.** Art-Gallery-'s pin is a bump behind because
on 2026-09-28 its bump resolved this repo's HEAD seconds before this repo's own
bump merged: every bump in the family then fired on the same Monday 06:41 UTC
cron, GitHub started that batch about half an hour late and all within a minute,
Art-Gallery-'s run started at 07:12:34 UTC, and #59 merged at 07:12:46
(Art-Gallery-'s own bump PR, #415, merged at 07:13:26). The consumers whose runs
started a few seconds later got `51c3d60`; Art-Gallery- stayed a commit behind
for a week (two once #60 landed — the liveness monitor's 2026-10-01 report, run
just before vendor-cli 0.22.0, flags it; under 0.22.0's per-repo rule the same
lag reads as "lagging", since both missing commits landed after Art-Gallery-'s
last bump run). The race recurs whenever this repo bumps itself, so on
2026-10-01 this repo's bump moved to 06:11, half an hour ahead of the
consumers (and on 2026-11-01, with the whole family, to the 2nd of each month at
that hour: `11 6 2 * *`): a self-bump now lands before they resolve HEAD, and they pick it up
the same morning. The margin is not a guarantee — GitHub's start delay varies,
and this repo's own August runs started 55 and 94 minutes late — so a miss is
still possible, and it costs what it always did: a one-commit lag that the
consumer's next bump heals. Netlify-kit has the same race (seven of its eight
consumers missed its 2026-09-28 bump by seconds) and records the earlier cron as
its option.

Weather and FlightCheck deliberately carry no pin at all — each retired it
rather than keep a permanent pin, a drift-gate stage and a monthly bump PR for
two helpers (Weather's `byId` / `elem`, FlightCheck's `byId` / `escapeHtml`),
both now app-owned. Do not read their absence as drift.

JFS-Sports was the gap until the evening of 2026-09-22. It pinned `1d8e9fc`
(v0.13.2) and so shipped an `el()` that handed `href` / `src` / `srcdoc` to
`setAttribute` verbatim, and a `safeUrl` / `safeImageUrl` pair that returned
`https://nytimes.com@evil.com/x` intact — the v0.13.3 hardening was not in
effect there for eleven days after it was tagged. Its kit-pin bump had failed
four Mondays running on the `fetch-data.mjs` credential gap. Once vendor-cli
fixed that, a dispatched bump (run 35789266167) merged JFS-Sports #720 and
moved the pin to `39ffd45`. The lesson is the one in "What nothing watches":
nothing in the family notices a consumer that stops re-pinning.

The quickest read of the whole picture, with the family checked out side by
side:

```
grep -h '"@jfs/news-kit"' ../*/package.json | sort | uniq -c
```

A second delivery fact worth knowing before touching anything: the vendored
copies' provenance header carries `v${pkg.version}`. So **any** version bump
here changes every consumer's vendored bytes, failing their drift gate until
they re-sync, which in turn obliges a site version bump in the browser-shipping
ones. That is why this repo bumps for a change to `index.js` or `bin` and never
for a docs-only change, and why the version guard watches exactly those two
paths.

## Cross-file invariants

| Invariant | Halves | Gated by |
| --- | --- | --- |
| The blocked-tag list and the URL control-char regex are the canonical family policy | the two `@jfs-sanitizer-policy:` regions in `index.js` ↔ `sanitizer-policy.json` in @jfs/vendor-cli | `npm run policy:check` in both `test.yml` and `kit-pin-bump.yml`, **and** inside the vendoring generator since vendor-cli 0.17.0 — so every consumer's drift gate re-verifies this source on every run of theirs |
| The lowercase `_BLOCKED_TAGS` is **derived**, not mirrored | one `const` in `index.js` reading `DEFAULT_BLOCKED` | the code itself. There is no second region and there must never be again: the mirror drifted once, on MATH |
| `"sideEffects": false` is true — no listener, no DOM touch, no global at module scope | `package.json` ↔ `index.js` | `test/side-effects.test.js` (imports with no DOM present, and counts `addEventListener` calls) |
| `escapeHtml` / `escHtml` / `escAttr` are one function object | three names, one declaration | `test/escape-dedup.test.js` |
| The four URL guards diverge exactly as documented | `index.js` ↔ the README's worked-examples table | `test/escape-dedup.test.js` pins each divergence and, since 2026-09-22, every cell of that table (it used to pin each row's divergence but not every cell) |
| The generator this kit's shim hands consumers still behaves | `dependencies.@jfs/vendor-cli` ↔ what six repos vendor | `test/vendor.test.js`, which drives the pinned CLI's generator — so a vendor-cli bump that would change what consumers vendor fails **here**, rather than in six consumers' vendoring |
| A shipped change carries a version bump | `index.js`, `bin/` ↔ `package.json` version | family-ci's version-bump guard, on pull requests and (since vendor-cli 0.21.8) dispatched runs |
| **Six consumers' `--pick` lists name exports that exist** | `index.js` ↔ six other repos' package.json | **prose only.** All 25 distinct picked names resolve (re-checked 2026-09-22 against each consumer's `origin/main`). A removed or renamed export refuses loudly at the *consumer's* drift gate — but only on their next re-vendor |
| `engines.node: ">=18"` | `package.json` ↔ nothing | **prose only, and unexercised.** The kits pass no `node-version-file` and have no `.nvmrc`, so CI rides family-ci's default Node 22. Nothing here has run on 18 in a long time. The *dev* floor is higher and separate: jsdom 31 needs `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` to run the DOM tests, the same as jsdom 30 (CI ran v22.24.0 on 2026-12-25) |
| `release.yml` and `dependabot-merge.yml` follow the CI workflow by its exact `name:` | their `workflows: [Test]` ↔ `test.yml`'s `name: Test` | `test/repo.test.js`. A mismatch is silent in Actions: a `workflow_run` naming a workflow that does not exist never fires |
| The monthly bump runs the whole gate | `kit-pin-bump.yml`'s `check-command` ↔ `test.yml`'s `run` | `test/repo.test.js` (the two lists must be identical; it failed on the old file, which lacked `npm run lint`) |
| The shipped files reach only what a consumer installs | `bin/vendor.mjs`'s imports ↔ `dependencies` (never `devDependencies`); `index.js` ↔ no imports at all; `files` ships both | `test/repo.test.js` |
| The rest of the README describes the current kit | `README.md` ↔ `index.js`, and ↔ the generator | **prose only.** Re-read on 2026-09-22 and corrected (see the run log) |
| `parseFeed` stays linear on hostile input, so `MAX_FEED_BYTES` bounds its time as well as its memory (NWK-1) | the regex path and `stripTags` in `index.js` ↔ the 4 MB cap's promise | `test/parse.test.js`: six hostile shapes at 200–600 KB, each held under 1.5 s (5.8–14 s each on v0.13.3, under 80 ms now), plus a case pinning that the walks keep what the regexes matched |
| `foldCase` neutralizes every code point whose lowercase changes length or becomes ASCII | its two-entry list in `index.js` ↔ the running engine's Unicode case mappings | `test/parse.test.js` enumerates all of Unicode, so a new case mapping in a future Node fails here rather than misaligning feeds |

The prose-only rows are the monthly sweep's work. The mechanizable one is the
consumer-pick invariant: a test in this repo that reads the sibling repos'
package.json `vendor:sync` strings and asserts every `--pick` name is in the
derived surface would turn "weeks later, in someone else's CI" into "now, here"
— at the cost of depending on a side-by-side checkout, which is why it is not
written yet.

## What nothing watches

Nothing here talks to an upstream feed, a scraped page or a paid API — the kit
is dependency-free by design and its suite is offline. What rots instead:

- **The six consumers' pins.** Nothing in this repo notices that a consumer is
  a version behind on a security patch. That is how JFS-Sports' eleven-day gap
  became a fact nobody had written down. vendor-cli's
  `tools/family-liveness.mjs` asks the pin question family-wide every Monday,
  with its `FAMILY_READ_TOKEN` in place since 2026-09-23, and reports on
  Vendor-cli #60. Since 0.22.0 it judges each consumer against that consumer's
  own last bump run: a pin missing a commit older than that run is stale (a bump
  that is not landing), one missing only newer commits is the cadence. So it
  catches a consumer that stopped re-pinning, but not, by design, a consumer
  that has simply not bumped since this repo's last fix — the delivery check
  above is still the way to see that.
- **The canonical sanitizer policy in vendor-cli.** An edit there reddens
  `npm run policy:check` here on the next CI run with no commit in this repo.
  Loud, but it fails in the middle of unrelated work.
- **`bin/vendor.mjs`'s resolution promise.** It runs whatever vendor-cli
  resolves *from inside this package*, which is why the pin is in
  `dependencies` and not `devDependencies` — a consumer installs the former and
  not the latter. If that ever moved, every consumer would silently start
  vendoring through whatever CLI sat at the top of *their* tree.
  `test/repo.test.js` gates the placement now (2026-09-22).
- **Runner and action deprecation.** The actions the shared `kit-pin-bump.yml`
  uses are SHA-pinned in vendor-cli, and a deprecation warning lands in a log
  nobody reads until the removal simply breaks the bump. The case this bullet
  used to name — `peter-evans/create-pull-request` targeting Node 20 — was fixed
  there by Vendor-cli #61 (v8.1.1, 2026-09-23). The next one will be found the
  same way: by reading a bump run's log, or when the bump breaks.
- **Whether the last bump run succeeded at all.** The whole of the weekly
  check. Nothing pushes or mails; the liveness monitor's Monday report on
  Vendor-cli #60 is the one place a failed run here now surfaces.

## Cost and quota exposure

Essentially none, and worth stating so a session does not look for it: no
deploy, no hosting, no API key, no rate-limited upstream, no store, no billed
egress. The only spend is GitHub Actions minutes — four short workflows, one
monthly cron, runs measured in tens of seconds.

The real exposure this repo carries is not financial. It is **blast radius**:
one bad commit here becomes committed, unreviewed bundler output in six repos,
and the bad version is the one they pin. That is the whole justification for a
gate this heavy on a 121 KB single file, and for the linter existing at all.

## Generated and baked

| Never hand-edit | Regenerated by |
| --- | --- |
| the two `@jfs-sanitizer-policy:` regions in `index.js` | `npm run policy:sync`, against vendor-cli's canonical JSON. `npm run policy:check` gates it |
| the family-conventions block at the bottom of CLAUDE.md | `jfs-claude-md-sync` (@jfs/vendor-cli), checked against vendor-cli main by CI |
| the family-maintenance block at the bottom of **this** file | `jfs-maintenance-sync`, same rule |
| every vendored copy of this kit in the other six repos | that repo's own vendoring script, through `bin/vendor.mjs` |

There is no stamped constant here and no `version:stamp` — a kit has nothing to
propagate a version into. `index.js`'s banner deliberately carries no version;
the vendor CLI stamps `v${pkg.version}` into each generated copy's header at
generation time. Nothing in this repo is baked data.

## Audit items filed against this kit

This repo has no `SECURITY_AUDIT.md`. The family audit of 2026-09-26 lives in
each app's copy, and the rows that name this kit are tracked here so an ID the
apps cite resolves to something:

| ID | Audit row | Status |
| --- | --- | --- |
| **NWK-1** | FAM-9: `parseFeed`'s regex path goes quadratic on hostile feeds (the audit executed 400 KB → 34 s and put the 4 MB cap at about an hour) | **Fixed in v0.13.4** — #60, squash-merged as `72c93de` on 2026-10-01 (02:57 UTC) and tagged `v0.13.4` by `release.yml` (run #49). Every tag, CDATA and tag-strip scan is an `indexOf` walk. Re-measured on v0.13.3 before the fix, all five patterns the audit named are quadratic — the item, inner-tag and Atom-link open scans, the CDATA unwrap, and `stripTags` on a summary of bare `<` — at 5.8–14 s each for 200–600 KB. Under 80 ms each now, and under half a second at 4 MB. Gated by `test/parse.test.js`. The rewrite also fixed a Turkish capital İ shifting every later field. **Delivery:** committed in market-monitor since its #460 (2026-10-01); pending in the other five, John's News first (see 'What "delivered" means for a kit') |
| FAM-7, river styles | Surf-Tracker keeps `style-src 'unsafe-inline'` for `ensureNewsRiverStyles`' `<style>` fallback; the audit's fix is "ship river CSS as a file" | **Open, and not a kit blocker.** The fallback runs only on engines without constructable stylesheets, where a strict CSP would simply block it. A consumer can serve the CSS from its own file today: `NEWS_RIVER_CSS` is exported, `renderNewsRiver` and `renderNewsRiverSkeletons` take `{ styles: false }`, and `ensureNewsRiverStyles` need not be called. Shipping a `.css` in this package would need a copy step in every consumer's vendoring, because the vendor CLI emits only the JS, so it waits on that design. `ensureSourceMenuStyles` has the same fallback and no opt-out |
| FAM-1b | `main` here is not branch-protected | **Owner setting, pending.** PR #59 merged 4 s after it opened, before its `Test` run (which then failed with zero jobs, as above) had finished, so no required status check is enforced. Protecting `main` first needs a decision on how bump PRs satisfy a required check |
| FAM-1(d) | `auto-merge: false` for the news-kit (and pwa-kit) bumps in the eight apps, since this kit ships the browser sanitizers | **Closed by owner decision, 2026-11-01: not taken.** Auto-merge stays on for the news-kit and pwa-kit bumps, so a change here still lands unread in every consumer on its monthly bump — the reason every sanitizer change needs its own tests here first |

## Deferred and stuck

No major is held. The last one, jsdom 30 → 31, landed on 2026-12-25 as
`^31.3.0` rather than by merging #79 (31.0.1, open since 2026-12-01), which was
red on the two tests that needed jsdom to lack constructable stylesheets. The
one before, jsdom 29 → 30 (#51), landed the same way in the 2026-09-22 sweep.
Dependabot closes such a PR itself once `main` carries the version. The
dev-side Node floor (`^22.22.2`, unchanged by 31) is recorded under the
invariants, and `engines.node` stays `>=18` on purpose: it is a promise to
consumers about the shipped module, which imports nothing.

| Dependency | Current → target | Verdict | Why | What would change the answer |
| --- | --- | --- | --- | --- |
| — | — | — | nothing held | the next major Dependabot opens |

Documented but unresolved:

- **`isAnyModalOpen` has no consumer importer.** Re-checked 2026-09-22: none of
  the six consumers' own source names it (only their vendored copies, which
  are the *definition*). Its removal was skipped in v0.13.3 because
  `test/modal.test.js` imports it and asserts on it in six places. Retiring it
  is an export removal, so a minor version bump that makes every consumer
  re-vendor; that is a decision, not maintenance. Before retiring it, check
  **internal** callers too: `safeContentUrl` looked single-consumer and the
  river renderer was calling it.
- **23 of the 48 exports are named by no consumer `--pick`.** They are not
  therefore dead — JFS-Sports vendors the full esm surface and lets esbuild
  shake it, and several are internal callers' targets — but the list is where a
  retirement candidate would come from. The bar this repo already set:
  `sanitizeUrl` / `sanitizeHref` went back to their single consumer in v0.13.0
  only once both "no internal caller" and "exactly one importer" held.
- **The consumer `--pick` invariant is still prose.** Mechanizing it needs the
  six sibling repos checked out beside this one, which CI does not have. It
  belongs in vendor-cli's family liveness monitor, which already reads every
  repo, rather than in a test here.
- **A leftover branch for the owner to delete:** `claude/family-review-3urdej`
  at `3d86024`, from 2026-09-08 — fully merged (GitHub's compare: 0 ahead, 7
  behind `main` on 2026-10-01). Sessions do not delete branches. A shallow
  clone can make it look unmerged (`git merge-base` finds no common history);
  fetch with `--unshallow` before believing that.

## What looks like cruft and is load-bearing

- **The two `/* @__PURE__ */` annotations** (`classify`, `FOCUSABLE_SELECTOR`).
  esbuild treats a top-level *call* as a potential side effect whatever
  `sideEffects: false` says, so without them both initializers root themselves
  into every narrowed build regardless of the pick list — and `classify`
  *executed* on page load in copies that pick none of the classifier. Measured
  on Art-Gallery-'s real four-export list: 7,688 → 6,255 bytes.
- **`vendor-sync-command: npm install --ignore-scripts` and
  `version-bump-command: ''`** in `kit-pin-bump.yml`. The first rewrites the
  committed lockfile after the bump moves the vendor-cli pin (it was `''`
  while there was no lockfile). Left at their defaults the run dies on
  `Missing script: "vendor:sync"`, which is what happened to pwa-kit,
  netlify-kit and fetch-kit on every scheduled run for two weeks before their
  callers were corrected (they then failed for a different reason — the
  create-PR repository setting — until it was turned on there by 2026-09-23).
  `install-command: npm ci --ignore-scripts` is the third of the trio: it
  installs exactly the committed lockfile, and no package's install script runs
  in a job that resolves kit commits nobody has reviewed yet.
- **`dependencies`, not `devDependencies`, for the vendor-cli pin.** See above:
  the shim resolves from inside this package, and a consumer gets dependencies
  only.
- **Four URL guards with four different reject sentinels**, and two sanitizers
  with different allowlists and return types. A differential run found every
  pair differing on real inputs. Unifying any two is a security change, not a
  refactor.
- **The modal's document/window listeners are wired lazily, on the first
  `open()`.** Module-scope registration would make `sideEffects: false` a lie
  and silently un-shake every narrowed build.
- **Two eslint rules are off with reasons inline** — `no-control-regex` (the
  URL guards' whole job is stripping control characters, and one hit is inside
  a canonical policy region that may only change through the sync tool) and
  `no-regex-spaces` (the vendor suite matches a known two-space indent in
  generated output). CLAUDE.md asks that a third entry feel like a decision.
- **`export const $` keeps its two-space alignment, and `el` is avoided as a
  local binding name.** Both date from the hand-written tree-shaker, which
  rooted declarations by identifier occurrence. esbuild's real binding analysis
  replaced it at vendor-cli 0.16.0 and the `$`-vs-template-literal case was
  fixed at 0.13.0, so these are now style, not constraints — noted here so
  nobody re-derives them as rules, and nobody "fixes" the `$` by renaming an
  export six repos may pick.
- **The `break` on a missing terminator in every feed scan** (`parseWithRegex`,
  `regexLink`, `decodeCdata`, `stripTags`). It looks as if it could skip a
  later, complete tag. It cannot: if no `>`, `]]>` or close tag follows this
  candidate, none follows any later one either. Turning it into a `continue`
  is exactly the rescan that made these scans quadratic (NWK-1).
- **`foldCase` swapping U+0130 and U+212A before `toLowerCase()`.** A plain
  `toLowerCase()` looks equivalent and is not: those two code points change
  length or turn into ASCII, and the scans slice the original block with
  indices found in the lowercased copy. v0.13.3 returned "İstanbul<" for a
  title of "İstanbul". `test/parse.test.js` enumerates Unicode on the running
  engine to keep the list complete.

## Diagnosis

Ordered by how fast each resolves, not by likelihood.

1. **Is it red here, or red because vendor-cli moved?** Read the failing step's
   name first. `Check CLAUDE.md family conventions are in sync`, `Check
   MAINTENANCE.md ...` and `npm run policy:check` all compare against
   vendor-cli's **main**, so they fail with no commit in this repo. The fix is
   a re-sync or a `policy:sync`, not a code change.
   <https://github.com/jsvolos63/news-kit/actions>
2. **Reproduce the gate locally**, in CI's order — it is four offline commands
   and takes well under a minute after `npm install` (19 s on a loaded
   4-CPU container, 2026-09-22):
   `node --check index.js`, `npm run lint`, `npm run policy:check`, `npm test`.
3. **Did the monthly bump run and succeed?** Check the run, not the branch —
   and remember `main`'s HEAD legitimately has no `Test` run after a bump, and
   the bump's PR legitimately has a zero-job red one (#129 on #58, #130 on #59:
   `pull_request` runs by `github-actions[bot]`, a second or so long).
   <https://github.com/jsvolos63/news-kit/actions/workflows/kit-pin-bump.yml>
   Since vendor-cli 0.21.10 a run is two jobs: a red `prepare` is this repo's
   (the install, the bump or the check command); a red PR step in `bump` is
   the repository *setting*. For `Test`'s own health, filter to branch `main`
   and events `push` / `workflow_dispatch` — in the Actions UI
   `branch:main event:push`, or
   `actions/workflows/test.yml/runs?branch=main&event=push` through the API —
   never the unfiltered list, whose newest entry after a bump is that zero-job
   run. Then `git ls-remote --heads origin 'refs/heads/auto/*'` — anything
   returned means the bump worked and could not deliver, which is a repository
   *setting*, not a code bug.
4. **"A consumer's vendoring broke after a pin bump."** Almost always one of
   three: an export it `--pick`s no longer exists (the generator refuses
   loudly — regenerate through `bin/vendor.mjs` with that repo's exact
   invocation to see it), the pinned vendor-cli changed the emitted bytes for a
   narrowed build (expected; the consumer re-syncs and bumps its site version),
   or `npm install` in the consumer resolved a different nested vendor-cli than
   this package's pin. The second case is the one `test/vendor.test.js` is
   meant to catch here before it reaches them, so check whether that suite
   still passes against the current pin before blaming the consumer.
5. **"The kit behaves differently in one app."** Check which copy that app
   holds before reading any code: `head -1` on its vendored file prints
   `VENDORED from @jfs/news-kit v<version>`. A full-surface copy and a narrowed
   one are the same source; a copy one version old is not.
6. **`npm run policy:check` prints a region count other than 2.** Somebody
   re-introduced a mirror of a policy constant. Find the second region before
   changing any value; do not hand-edit either.
7. **Only then read `index.js`.** It is 121 KB of one file and the suite is
   240 cases; a behavioral question is almost always faster to answer by adding
   a case than by reading.

## Run log

| Date | Cadence | Found / done |
| --- | --- | --- |
| 2026-12-25 | jsdom 30 → 31, one PR, tests only, no version bump | **jsdom `^30.1.1` → `^31.3.0` (30.1.3 → 31.3.0, published 2026-12-13), superseding #79.** Its Node floor is the same as 30's. **The trap:** 31.0.0 added constructable stylesheets, so the CSS installers stopped taking their `<style>` fallback under test. Two tests said so by failing, which is why #79 was red on 2026-12-24. Two others went quiet and stayed green: the `styles:false` test counted only `<style>` tags, so ignoring the option passed, and `test/css-file.test.js` counted any adopted sheet, whatever was in it. Now `test/css-file.test.js` runs both installers on an engine with constructable stylesheets, on one shaped like Safari before 16.4, and on one shaped like jsdom 30, and says exactly what the page must hold. **Read against this suite, change by change:** 31.0.0's new CSS engine reaches the kit through `getComputedStyle`, selector matching (`querySelector`, `closest`), custom properties and `adoptedStyleSheets`; 31.1.0's `matchMedia` through `isStandaloneDisplay`, whose test already covers a window without it. 31.0.0 also moves the focus off an element that stops being focusable, a moment later. A dialog that is closed with nothing to give the focus back to kept it, hidden, on 30; on 31 it goes to the page. `test/modal.test.js` does that 21 times and `test/side-effects.test.js` once, and no result changed, because every check of `document.activeElement` runs before the move. One made after a wait would read differently on 31. The canvas, page script, `load` event, frame, `document.write`, XPath and DOCTYPE changes reach nothing: the suite runs or loads none of these. **Proof:** line and branch coverage of `index.js`, file by file on both versions, differs only in those installers and `matchMedia`. 21 edits that break an installer or `renderNewsRiver`'s `styles:false` are each caught. Of 529 one-statement edits to the DOM code, 86 survive on 31, and the same 86 survived the old suite on 30, so nothing it caught is missed now; among them, as before, are the calls that install the CSS from `renderNewsRiverSkeletons`, `renderButton` and `renderMenu`, which no test asks for. 240/240 on Node 22.24.0 and 24.24.0; `npm audit` 0; signatures verified. **Lockfile:** 5 dev packages moved, 7 arrived, 14 left; no production entry changed. **Left alone:** `index.js`'s comment above `NEWS_RIVER_CSS` still names jsdom as an engine that takes the `<style>` tag. A comment is not worth a version bump and six re-vendors, so correct it with the next `index.js` change. |
| 2026-12-25 | Vendor-cli 0.24.1, one PR, no version bump | **Every `jsvolos63/vendor-cli` workflow pin moved to 0.24.1** (`@0c68157… # v0.24.1`), the day it was released: the owner waived the seven-day wait for this one. What arrives: a Dependabot merge that GitHub refuses only because another merge moved the base is tried again, and a grouped development update whose lockfile moves a production package is left open for a session, with the packages named. `release.yml` also refuses to tag a version of `undefined` or `null`. No site, so nothing deploys. |
| 2026-11-14 | Family security hardening, wave 2, one PR, **minor bump 0.13.4 → 0.14.0** | **FAM-9 re-measured, then held under a hard kill; FAM-7's CSS file; FAM-11's lockfile.** (1) Nine hostile 4 MB shapes timed on 0.13.4: every one parses in under 40 ms, so NWK-1's fix holds. The in-process timing tests could only fail after a regression finished, which at 4 MB is about an hour, so `test/parse-hostile.test.js` now runs each shape in a child killed at 15 s. Against v0.13.3, the last quadratic release, 7 of the 9 are killed; the well-formed items and the near-miss tags never were quadratic. (2) `river.css` and `source-menu.css` ship beside `index.js`, held byte-identical to `NEWS_RIVER_CSS` / `SOURCE_MENU_CSS` by `npm run css:check` (`tools/css-sync.mjs`). The installers add nothing when the page links a copy marked `data-news-kit="river"` / `"source-menu"`. Consumers vendor the files with vendor-cli 0.24.0's `--format css` (its #87), so the `@jfs/vendor-cli` pin moves `dac4918` → `f71f171` (0.24.0). (3) `package-lock.json` is committed and both workflows install it with `npm ci --ignore-scripts`; the bump refreshes it with `npm install --ignore-scripts`; `test.yml` adds `audit` and `audit-signatures`; both workflows grant nothing at the top level. **Proof:** the CSS tests fail on 0.13.4 (3 of 3); 226/226; lint; `policy:check`; `npm audit` 0; signatures verified. The installer change touches every narrowed consumer copy that picks `ensureNewsRiverStyles` or `ensureSourceMenuStyles`, so those re-vendors carry a site version bump. |
| 2026-11-13 | Family security hardening, wave 1 (FAM-2), one PR, no version bump | **Every `uses:` of jsvolos63/vendor-cli pinned to a release's commit (`@df716ce… # v0.23.0`), never `@main`.** vendor-cli 0.23.0 (its #86) made the pin meaningful: its reusable workflows check their own tooling out at the commit they were called at (`job.workflow_sha`, GitHub's record of the call) and the kit-pin bump calls `land-bot-pr` from that checkout, so a pinned `uses:` no longer runs main's code for its tooling or its write job. Dependabot's monthly `github-actions` entry rolls the pin (7-day cooldown); a canonical-text edit in vendor-cli now reaches this repo when the pin rolls, and that Dependabot PR is red until the CLAUDE.md / MAINTENANCE.md block is re-synced (vendor-cli's CLAUDE.md, "Family CI"). Workflow and docs only: no shipped file changed, so no version bump, and the deploy-ignore step skips it where the repo has one. |
| 2026-11-01 | Owner decisions | **Routine updates monthly** (the owner's family-wide decision of 2026-11-01): `dependabot.yml` npm weekly Tuesday → `interval: monthly` (cooldown 7 days kept; security updates unaffected); `kit-pin-bump.yml` from Mondays to `11 6 2 * *`, the 2nd of each month, still half an hour ahead of the consumers' 06:41; this file, CLAUDE.md, README and the `test/repo.test.js` test name follow. Family blocks re-synced from vendor-cli 0.22.1. **FAM-1(d) closed by owner decision**: auto-merge stays on for the news-kit and pwa-kit bumps. No version bump: nothing under `version-guard-paths` changed. |
| 2026-10-01 | Docs pass + the bump's cron (after #60) | **Actions API, re-read:** `Dependabot merge` has 19 runs, 18 `skipped` — #17–#19 followed #60's three `Test` runs — so the decline-a-major path has run once (#15, on #57) and the minor/patch merge path is still unexercised; the counts above said 16 / 15. Every bump PR's zero-job red `Test` run (#101, #105, #119, #129, #130 — every bump PR since 2026-08-31) is now in the diagnosis ladder with the filter to use (branch `main`, events `push` / `workflow_dispatch`). **The same-cron race:** on 2026-09-28 Art-Gallery-'s bump resolved this repo's HEAD at about 07:12:34 UTC, seconds before #59 merged at 07:12:46, because every bump then fired on the same Monday 06:41 UTC cron; it has sat a commit behind since (two after #60). **Fix:** this repo's own `kit-pin-bump.yml` now runs at `11 6 * * 1`, half an hour ahead of the consumers, so a self-bump lands before they resolve HEAD; no test pins the cron, and every line here that quoted the old one now says the new one or describes the race. GitHub's start delay varies, so a miss is still possible and costs the same one-commit lag as before. **Delivery:** market-monitor already carries v0.13.4 — its monthly bump that morning (its #460) pinned `72c93de` — and the other five carry v0.13.3 until their next bump; NWK-1's row now names #60, `72c93de` and the `v0.13.4` tag. **Also current again:** the liveness monitor has watched since 2026-09-23 (its token), and since vendor-cli 0.22.0 it judges pins per consumer; the version guard covers dispatched runs since vendor-cli 0.21.8; the create-pull-request Node 20 warning is gone (vendor-cli #61); the sibling kits' bumps no longer fail on the create-PR setting. The leftover `claude/family-review-3urdej` (`3d86024`, fully merged) is recorded under "Documented but unresolved" as an owner cleanup. The CLAUDE.md and MAINTENANCE.md family blocks re-synced to vendor-cli 0.22.0 (`692b387`) with the sync bins; `.github/dependabot.yml` already carries the 7-day cooldown on both entries, so it is unchanged. **Gate:** `npm install`, `node --check`, lint, `policy:check` (2 regions), 214/214, kit-pin pre-flight, both sync checks, `maintenance-doc-check`, prod audit 0. No `index.js` or `bin` change, so no version bump. |
| 2026-10-01 | Loose-ends pass (the family survey of 2026-09-23 → 09-30) | **Weekly, from the Actions API:** kit-pin bump #9 (2026-09-23, dispatch) and #10 (2026-09-28, scheduled) green; latest `Test` on `main` green (#128, `87c1224`), and `main`'s HEAD `51c3d60` (bot bump #59) has none, as expected; no open PR, no `auto/*` branch; the leftover `claude/family-review-3urdej` (at `3d86024`) is still on the remote. **Fixed (v0.13.4):** NWK-1 / FAM-9. The audit's quadratic `parseFeed` scans are `indexOf` walks now: the item, inner-tag and Atom-link open scans, the CDATA unwrap and `stripTags`. All five reproduced on v0.13.3 at 5.8–14 s for 200–600 KB, `stripTags` included, which the survey's verifier had not reproduced (it needs a long run of bare `<`). Now under 80 ms each, under 0.5 s at 4 MB. A 500,000-input differential fuzz against v0.13.3 matched on every input without U+0130 / U+212A. The rewrite also fixed a real misalignment: `block.toLowerCase()` turns İ into two units, so every field after one came back shifted ("İstanbul<", a link ending in "<"). Nine new tests (214); the six hostile ones fail on v0.13.3 and the İ case fails there too. README size table re-measured at vendor-cli 0.21.10: only the `parseFeed` rows moved (market-monitor 43,314, John's News 51,324, full surfaces 121,609 / 122,882), and v0.13.3 regenerated with 0.21.10 still matched every old row. **Docs:** the `dependabot-merge.yml` account (run #15 executed the job on #57 and declined a major; the minor/patch merge path is still untested); the zero-job red `Test` run every bump PR leaves; a new "Audit items filed against this kit" section, so the NWK-1 the apps cite resolves; delivery re-checked. **Config:** Dependabot `cooldown: default-days: 7` on both ecosystems (FAM-4), schedule unchanged. **Not done:** shipping the river CSS as a file (FAM-7). The route without it is recorded; a shipped file needs a consumer copy step, which is a vendor-cli design decision. **Delivery:** v0.13.4 reaches no consumer until each re-pins; John's News first. **Open, owner:** branch protection on `main` (FAM-1b) and the leftover branch. |
| 2026-09-22 | Weekly + monthly sweep | **Weekly, from the Actions API:** kit-pin bump's last scheduled run (#8, 2026-09-21) green; latest `Test` on `main` green (#122, `39ffd45`); `Dependabot merge` 10 of 10 `skipped` — by the reusable job's own `if:` (a green `pull_request` run by `dependabot[bot]`), not by a name mismatch; no `auto/*` branch; one leftover `claude/family-review-3urdej` (at `3d86024`, already in `main`, no PR) for the owner to delete; the vendor-cli pin `bf9b859` is three commits behind HEAD `3e9e174`, none touching the generator, for Monday's bump; one bot PR, #51, 13 days old and red on a stale base. **Baseline gate on `main` clean** (lint, `policy:check` 2 regions, 200/200, doc check, both sync checks, prod audit 0, pin pre-flight). **Landed:** jsdom `^30.1.1` on this branch, superseding #51 (Dependabot closes it once `main` carries the version); 205/205 on 30.1.1; `engines.node` stays `>=18`. **Fixed:** the Monday bump's `check-command` lacked `npm run lint` while its comment claimed parity with `test.yml`; `prod-audit: true` in `test.yml`; new `test/repo.test.js` gates three cross-file rules (workflow_run names, check-command parity, shipped-dependency placement), mutation-tested (ten breaking edits each fail it; a quoted `'Test'` correctly passes); `test/escape-dedup.test.js` now pins every cell of the README guard table. README: the policy-marker claim retired at vendor-cli 0.20.0, "50-export" (48), the stranded seven-column row, the size tables re-measured at v0.13.3 / vendor-cli 0.21.6 (every consumer row byte-identical to that consumer's committed copy), a stale BearsMockDraft example, and Versioning (`release.yml` tags, not a human). CLAUDE.md's "~5 KB" escaper is 1.7 KB; `eslint.config.mjs` said C0/C1 where the regex is C0 + DEL; this file's tag command sorted as text and returned `v0.9.2`. **Delivery:** all six consumers carry v0.13.3 — JFS-Sports moved `1d8e9fc` → `39ffd45` via its #720 today. No upstream probe (this repo owns none). **Open:** retiring `isAnyModalOpen` (a minor bump and six re-vendors — a decision); a committed lockfile (reverses a standing choice); the consumer `--pick` invariant (needs sibling checkouts — vendor-cli's liveness monitor is the place); owner: `FAMILY_READ_TOKEN` (Vendor-cli #60) and the leftover branch. |
| 2026-09-22 | plan written | Wrote this half; turned on `maintenance-check: true` in `test.yml`. Verified against the Actions API rather than assumed: the kit-pin bump is HEALTHY here (last six scheduled runs green; PR #54 opened and merged by the bot, so the create-PR repo setting is granted), but its first scheduled run (2026-08-10) and a 2026-08-17 dispatch both failed with no signal. `dependabot-merge.yml` has fired 8 times and concluded `skipped` every time — its merge path has never run in this repo. `main`'s HEAD (`5468b98`) has no `Test` run, because a bot merge with the default `GITHUB_TOKEN` fires no workflows. Gate re-run clean: lint silent, `policy:check` 2 regions in sync, 200/200 tests, `npm audit --omit=dev` 0 vulnerabilities. **Delivery is the open item**: five consumers pin HEAD, JFS-Sports pins `1d8e9fc` (v0.13.2) and so ships the un-hardened `el()` and `safeUrl`/`safeImageUrl` from before v0.13.3. One held major (jsdom 29→30, PR #51, 13 days open, needs a rebase and raises the dev-time Node floor to 22.22.2). Three README claims are stale, including one that describes a generator behavior retired at vendor-cli 0.20.0. |

<!-- maintenance-check:allow
.github/workflows/ci.yml     # named only to record that this repo has none: its CI workflow is test.yml, named `Test`
.github/workflows/smoke.yml  # named only to record that no repo but market-monitor has one, so nothing here reports a failed cron
11 6 * * 1                   # the Monday cron this repo's bump carried 2026-10-01 → 2026-11-01, quoted only in the run log; monthly since the owner's 2026-11-01 decision
-->

<!-- jfs-family-maintenance:start — managed by jfs-maintenance-sync; edit family/maintenance.md in @jfs/vendor-cli -->

## Family maintenance protocol

This section is identical across every repo in the @jfs family. It is managed
by `jfs-maintenance-sync` (@jfs/vendor-cli) and checked by family CI — edit
`family/maintenance.md` in the vendor-cli repo, not here.

It covers what is true of **every** repo. What is true of THIS one — its
automation inventory, its upstreams, its invariants, its diagnosis ladder — is
the repo-specific half of this file, above.

### What the automation does, and what it deliberately leaves

Four reusable workflows in `@jfs/vendor-cli` carry the whole family's upkeep.
A repo calls the ones that apply to it:

| Workflow | Fires | Lands by itself | Leaves for a session |
| --- | --- | --- | --- |
| `family-ci.yml` | every push, every PR, `workflow_dispatch` | — it *is* the gate | nothing |
| `dependabot-merge.yml` | when CI completes on a Dependabot PR | every bump that is minor or patch, squash-merged on green — except a grouped version update of a direct production dependency (a security update, which arrives ungrouped, still lands) | **every major**, **every grouped npm version update bumping a direct production dependency**, and any PR it can't parse |
| `kit-pin-bump.yml` | monthly, on the 2nd ~06:41 UTC (news-kit ~06:11, ahead of its consumers) | the `@jfs/*` pins, the re-vendor, the CLAUDE.md and MAINTENANCE.md family blocks, the version bump where the caller's command makes one | nothing, when it works |
| `release.yml` | CI green on `main` | the `v<version>` tag and its GitHub release | nothing |

Every automation that opens a PR and merges it itself (the kit-pin bump, and
BearsMockDraft's data crons) does it through one shared action,
`.github/actions/land-bot-pr`: a signed commit, the repo's CI dispatched on
the PR's branch, and a merge pinned to the commit that CI passed. One copy, so
a fix to that path lands everywhere at once.

Three gaps follow from that table and they are the whole reason this protocol
exists. They are not oversights; each is a deliberate refusal to automate a
judgement call, and each therefore needs a cadence instead.

**1. Majors and production bumps accumulate, and the backlog is not
inert.** A major is a judgement, not a merge, so `dependabot-merge.yml` leaves
it open. So is a minor or patch version update of a direct production
dependency: it deploys into the runtime that holds the keys, and the suites
fake the network, so green CI says nothing about what the release does — a
session reads it first. (A security update is not held: it arrives outside
the groups, and a published fix should not wait.) Nothing schedules the session that makes the judgement, and
`.github/dependabot.yml` caps open PRs. Once the cap is full of unreviewed
PRs, the development minor/patch PR — the one the automation *does* land —
stops being opened at all. The backlog turns from a to-do list into a block on
the working half of the pipeline.

**2. CI cannot check prose, or anything whose halves live in different
files.** Every repo's gate parses what it ships, lints it, regenerates the
vendored copies, checks the version stamp and runs the suite. None of that
notices that CLAUDE.md describes a module that moved, or that a value added to
one file has no matching entry in the two others that must agree with it. The
family's answer is the same every time and it is worth repeating: **an
invariant whose halves live in different files belongs in a test, not a
comment.** Prose does not hold. Where a cross-file rule is still only written
down, the monthly sweep is what checks it, and mechanizing it is the standing
work.

**3. Nothing watches the upstreams.** Every feed, API, scraped page and
published dataset belongs to somebody else, and these apps fail soft by
design: an upstream that 404s, moves, rate-limits the deploy's egress IP or
starts answering with a bot wall yields less content, one line in a
diagnostics payload, and a green CI run. The only way to notice is to look.

And one standing limitation that applies to every repo here: **the suites fake
the network.** That is what makes them fast, offline and safe to run
air-gapped, and it is exactly why a breaking change in a client library or an
upstream's payload shape ships green. A green suite is evidence about this
repo's code. It is never evidence about its dependencies' behaviour, and never
evidence that the deploy works.

### Who watches the watchers

The automation above is what makes fifteen repos maintainable with the owner
away, which makes a silent failure *in the automation* the highest-severity
failure mode in the family — and until this protocol existed, nothing watched
it at all.

The failure is not hypothetical and it is not rare. A `workflow_run` that
fails on a schedule produces no issue, no comment and no message anyone reads;
it leaves a red mark on a page nobody opens. Measured on 2026-09-22: the
weekly kit-pin bump had failed on **every** scheduled run for four to five
weeks in four repos, from two unrelated causes, with no signal of any kind.
Three of them had pushed a correct bump to an `auto/kit-pin-bump` branch that
no pull request was ever opened for. One patch release of the vendoring
generator had gone unvendored family-wide as a result — the same class of
failure the vendor-cli notes already record happening once before, fixed at
the source, and recurred by a different mechanism.

So the weekly check below is not optional hygiene. It is the one cadence that
protects every other cadence, and it asks four questions:

1. **Did each scheduled workflow's last run succeed?** Not "is `main` green" —
   a scheduled run fails on its own page. Check the run, not the branch. A
   dispatch of the same workflow on the default branch since then is the
   same automation run by hand, and counts.
2. **Is there a stranded `auto/*` branch?** A branch with commits and no open
   PR means the automation did its work and could not deliver it. On any repo:
   `git ls-remote --heads origin 'refs/heads/auto/*'` against the open PR list.
3. **Are the `@jfs/*` pins actually current?** A pin that lacks a kit commit
   older than the repo's own last bump run is a bump that is not landing,
   whatever the workflow page says. A commit newer than that run is the
   cadence — the family bumps monthly, so a repo lags its kits for up to a
   month by design. Compare against the run, not against hope.
4. **Is any bot PR older than seven days, red, or conflicted — and is any PR,
   bot or person, green and mergeable for over a day and still open?** The
   second half is finished work nobody landed: a session that ended before its
   merge, or a bot PR whose own merge was refused. Merge it, or hold it on the
   record as below. A production
   dependency's minor/patch PR that `dependabot-merge.yml` left open is the
   week's work, not a hold: read each package's release notes and what changed
   between the versions, then squash-merge it once CI is green. A bot PR held
   on PURPOSE — a major the triage below said to hold — carries the label
   `hold` AND is named as `#<number>` in this file's repo-specific half, with
   the reason and the condition that would lift it; the family monitor lists
   such a PR as held instead of reporting it. A `hold` label the file does not
   record is itself a finding, and mutes nothing.

A clean week needs no action. Say so and stop.

### The cadences

#### Every change — before the push

These are the existing rules, restated so the protocol is complete in one
place:

- Run the repo's own gate command — the same steps CI runs, so the two cannot
  drift. Push only once it is clean.
- Bump the version and run the stamper whenever a **shipped asset** changes.
  Every app here serves its shell from a versioned service-worker cache, so a
  missed bump leaves returning visitors on the stale build — the exact failure
  the family flow exists to prevent. A change that never reaches the browser
  needs no bump.
- Never hand-edit generated output: a vendored kit copy, a stamped constant, a
  baked dataset. Bump the pin and re-run the generator; the copies are
  reviewed as bundler output, not as source.
- A new external resource changes the CSP, in **every** file that declares one.
- Docs change in the commit that makes them wrong, not in a later sweep.
- Open the PR ready for review, dispatch CI, and merge on green — a
  session-pushed branch fires no `pull_request` workflows, so a dispatched run
  on the head commit is the only gate there is. A PR left open and green is a
  loose end; the family monitor reports it after a day.
- A fix to a scheduled job is verified by dispatching that job in the same
  session, as a dry run where the workflow has one, and watching it finish.
  Never leave it for the next scheduled run: Art-Gallery-'s Wikidata bake fix
  of 2026-11-02 was left for the next bake, due 1 January, and the dry run that
  proved it took minutes.
- A change to a setting the automation depends on (branch protection, an
  Actions permission, a secret, a token's scope) is verified the same way:
  dispatch one run of each automation it touches and watch it land. Branch
  protection went on in every repo on 2026-11-02 and no bot run was tried
  afterwards; three automations stopped landing their work, and the first
  refusal was merged by hand without being written down. A kit's kit-pin bump
  is the cheapest probe, since a kit deploys nothing.

#### Weekly — pipeline hygiene (~10 minutes)

The four questions under "Who watches the watchers" — question 4 includes
merging, after reading, the production bumps the merge workflow left open.
Nothing else.

#### Monthly — the sweep (~1 hour)

Work the sections in this order, because each one's output feeds the next:

1. **Cross-file drift** — fix first. A failure means two files that must agree
   no longer do, and where the check is gated, CI is already red.
2. **Dependency currency** — every outstanding major goes through the triage
   below. Record the verdict; do not re-derive last month's no.
3. **Advisories** — a high or critical in a *shipped* dependency already has
   CI red where the prod-audit gate is on. When no version bump resolves it —
   an upstream pinning a vulnerable transitive exactly — an `overrides` entry
   is the family's escape hatch.
4. **Upstreams** — probe the ones this repo owns a probe for, and read the
   result against its documented caveats. A datacenter IP gets a correct 403
   from Cloudflare-fronted hosts; the probe reports it and cannot tell you
   which it is.
5. **Delivery** — confirm the version being served is the one that shipped.
   See "Green CI is not delivered".
6. Add a row to the run log at the bottom of this file.

#### Quarterly, or whenever a signal says so

- **Runtime floor.** `engines.node` (or the language equivalent) against what
  upstream still supports and against the floors the outstanding majors
  demand. This is the single decision that most often unblocks a stuck major
  backlog, and it is a runtime decision before it is a dependency one.
- **Platform.** The function runtime, the bundler, the header set, the actions
  pinned by SHA — a pinned third-party action ages into a deprecated runner.
- **Security re-read.** The SSRF guards, the rate limits, the origin gates,
  what the public diagnostics endpoint discloses, and whether every key is
  still scoped, spend-limited and rotatable.
- **Upstream inventory.** Not "does it answer" but "is it still the right
  source" — a feed that died, a sanctioned route that now exists where a proxy
  was used, a pinned figure that has rotted.

### Major-bump triage

"Does CI pass?" is the wrong question for a major, because the suite fakes the
network. Work these in order and stop at the first step that says hold.

**1. Inventory the call sites.** Grep the import; read every use. Most majors
turn out not to touch the API this repo actually calls. Write down what you
depend on before reading a single release note.

**2. Check the engine floor** against the runtimes that really execute the
code — not only the declared floor, but the function runtime, the build image
and whatever the local entry point runs. A major that raises the floor is a
runtime decision first. Decide the floor, then come back.

**3. Prove it, at the bar the dependency's class demands.**

| Class | What counts as proof |
| --- | --- |
| Pure JS the suite really exercises | the repo's gate command |
| Native module | a scratch script reproducing this repo's *exact* usage against the new version — and whether it installed a prebuilt binary or compiled from source, which changes CI time and can fail on the build image |
| A client the suite **fakes** | nothing the suite can say. Diff the real export surface between the versions and read the call sites by hand |
| Browser-shipped | whatever gate executes the real module graph — a link error is invisible to a linter and arrives as `undefined` under a bundler-transformed test runner |

**4. Land it.** One major per PR unless they are genuinely independent and all
trivially verified. Bump the version only if a shipped asset changed — a
dependency bump that touches nothing shipped must not churn the
service-worker cache name.

**5. Or hold it — visibly.** A major that should not land gets a row in this
file's deferred table, with the reason and **the condition that would change
the answer**, naming the PR as `#<number>` — and the PR gets the label `hold`.
The bot keeps the PR open either way; the table is what stops the next session
spending an hour re-deriving the same no, and the label plus the number is
what lets the family monitor tell a decision from a forgotten PR.

### Green CI is not delivered

CI going green means the code is sound. It does not mean anyone received it.
The deploy is a second gate, it runs after CI, and it can fail on its own —
and when it does, nothing breaks and nothing says so: the platform keeps
serving the last good build, the stamped version never moves, no update pill
ever appears, and the change is simply absent for everyone. That is the same
shape as a stale dataset — every automated check green, the product quietly
not doing the new thing.

So after a merge, confirm that the build being served is the one that shipped:
compare the version in the repo against the version the live site reports and
against the one its service worker carries. Three agreeing numbers is delivery
confirmed. The last two lagging the first means the deploy failed or has not
finished.

### What a maintenance session must not do

- **Do not "clean up" a load-bearing irregularity.** Every repo here carries
  measured numbers, deliberate fallback orderings and odd-looking guards that
  encode a bug already paid for. Each repo lists its own above; the rule is
  that an oddity with a comment recording a measurement is evidence, not
  cruft. Simplify the interior freely. Before simplifying anything that
  touches a boundary, make sure that boundary's checks exist and pass.
- **Do not weaken a gate to make it pass.** A skipped test, a loosened
  assertion and a silenced linter rule all read as green. If a check is wrong,
  fix or delete it deliberately and say why; if it is right, fix the code.
- **Do not let a check pass quietly when it could not run.** "Could not check"
  must never be reportable as "fine" — the one failure mode that makes a
  monitor worse than no monitor. Keep the exit codes distinct.
- **Do not extract a kit to solve a duplication.** The bar is a third
  consumer *and* drift that has already caused a real bug or a manual
  reconciliation. Prefer growing an existing kit.

### The run log

Every sweep ends with a row in the repo-specific run log: the date, the
cadence, and what was actually found and done — including "clean". A sweep
that leaves no trace is a sweep the next session will repeat from scratch, and
the log is the only record of why a held major is still held.

<!-- jfs-family-maintenance:end -->
