# INSTRUCTIONS — generating mindmaps

How a domain goes from a raw Anki export to `mindmaps/<domain>/mindmap.md`.

This is the process doc. For the site, the infrastructure and the CI wiring,
see [README.md](README.md).

**Before starting any domain, check whether it already exists.** All eight
current domains are complete (§8) — `mindmaps/<domain>/mindmap.md` plus its
`mindmap_NN_*.md` topic files. Reconstruct what was done from git log and the
working tree before assuming otherwise or asking for a re-explanation; in
this repo the file layout has always been enough to tell.

---

## 1. Working principles

Four lessons that cost real money to learn. They are not style preferences.

### 1.1 Distill sequentially in the main thread — never in parallel forks

For "turn a large note corpus into one categorised hierarchy", process
batches **one at a time, in order, in the main thread.**

The data-science domain (~1,300 notes) was built this way: **under 150K
tokens**, and the grouping was correct after a single pass. The backend
domain (~1,530 notes — only 1.5× larger) was built with 9 parallel forks
instead: **~3M tokens, roughly 20×**, and the result still needed a second
round of 9 forks to reconcile categories and a third to refine the grouping.

Two independent reasons:

- **Cost scales with session length, not with the work.** Each fork inherits
  the full conversation context up to that point, so spawning forks late in
  a long session is far more expensive than doing the same work inline.
- **Forks can't see each other's category choices.** Working on disjoint
  slices of one shared classification scheme, they produced "Go" as a
  top-level name in five different batches, "AOP" split across two buckets,
  "Lombok" split across two, and a leftover "Java Concurrency" catch-all.
  Mismatches are close to guaranteed and have to be fixed in an expensive
  follow-up pass. A single sequential process always sees the current state
  of the tree before adding the next batch.

Reserve forks for genuinely independent work products. If parallelising
classification is ever unavoidable, budget for a mandatory reconciliation
pass and expect it to be non-trivial.

### 1.2 Group recursively, and by subject — never by batch origin

Two failures of the same rule, both caught by the user:

**Not recursively enough.** The first devops merge folded 44 flat topic
files into 9 top-level branches. That fixed the root and pushed the identical
problem down one level: the AWS branch alone then had 21 children spanning
compute, storage, networking, databases, serverless, security, messaging,
monitoring and AWS's own CI/CD tooling. The test applies at *every* node, not
just the root.

**By file rather than by subject.** The management merge implemented
"Finance & Accounting" as two children mirroring the `finance_1` /
`finance_2` file split — purely an artefact of where the 90-note batches
happened to land. "Business Valuation Ratios" and "Business Valuation
Approaches" ended up as unrelated siblings instead of both nesting under one
"Business Valuation" parent; same for the two FOREX files. **Batch
boundaries are a processing convenience, never a taxonomy.**

The fix in both cases is the same: pool *all* subtopic nodes from *all* of a
domain's files, ignore which file each came from, and re-cluster by subject
depth. Go depth-first, not breadth-first.

### 1.3 Prefer an existing library to a hand-rolled algorithm

When two independent plans both proposed hand-rolling tree layout and
collision avoidance for the artifact's graph views — specifically to avoid
inlining a library — the user rejected it: *"i would prefer if you use an
existing library that does that without reinventing the wheel."*

Inlining a minified bundle into a self-contained Artifact is standard. A CSP
blocks *external network requests*, not inlined code. Check for a standard
library before implementing a well-known algorithm yourself.

### 1.4 Reconstruct from repo state before asking

When prior-session context is missing, check `git log --all`, `git status`
and file timestamps first. In this repo, a bare `init` commit plus a
`mindmap_01..09` + `mindmap.md` layout was enough to confirm a domain was
already complete without asking the user anything.

---

## 2. The pipeline

### 2.1 Read the source

Each domain starts as an Anki export: tab-separated, one note per row, with
embedded newlines and HTML inside fields. Parse with
`csv.reader(f, delimiter="\t")` — a naive line split corrupts any note
containing a newline.

Convert to a clean numbered Q&A text file first. Everything downstream
addresses notes by that number.

**What to skip, and say so in the report:**

- Image-occlusion cards (`{{cN::image-occlusion:rect:…}}`) that carry no
  image reference and no front/back text — there is nothing to distill.
  Precedent: 39 of design's 148 notes, 21 of devops's 2,593, 18 of
  core-swe's 1,273.
- Stray personal content accidentally left in a deck. Note 500 of
  `thoughts.txt` was a password reminder ("Пароль: персик на всякий случай").
  Excluded silently — it is not subject matter, and it is exactly the kind of
  accidental sensitive data that must not reach a public site.

**Treat every `.txt` in a domain directory as one corpus.** `general/` has
three (`health.txt`, `philosophy.txt`, `thoughts.txt`) and they were
concatenated into one 509-note stream, not processed as three domains.

### 2.2 Batch

Split into batches of **~130–150 notes**. That size held up even for the
2,593-note devops file.

How to choose boundaries depends on the corpus:

- **Content-aligned** where the source has real topic structure. `general/`
  split at file boundaries (health as batch 1, philosophy across 3, thoughts
  as batch 5). `management/` split at the parenthetical hints in each
  question — `(marketing)`, `(fin)`, `(macro)`, `(micro)`, `(E-comm)`.
- **Plain sequential position** where it does not. `core-swe/` is topically
  interleaved — OOP → databases → SQL → replication → system design → DSA →
  patterns → networking → OS all recur throughout — so it was cut into 9
  batches of 140 by position, each feeding many topic streams at once. Its
  `tags` column was no help: 558 of 1,273 notes were just `Obsidian_to_Anki`.

**Check each note's own topic hint against its batch.** A handful of
management notes carried a hint from a different domain than their
surrounding batch — an EBIT/arbitrage/tax-system note sitting mid-marketing,
presumably an Anki scheduling artefact. File those by their own hint, not by
batch position.

### 2.3 Distill each batch into flat staged records

Read a batch, then write one record per note in the form:

```
k8s > Scheduling > Taints &amp; Tolerations ||| A trailing '-' removes a taint, as in 'kubectl taint nodes node1 spray=mortein:NoSchedule-'
```

The path is the node's place in the tree; the text after `|||` is the leaf.
One scratch file per batch.

Reuse a category when its subject reappears in a later batch; invent new ones
freely. Reconciling them is step 2.4's job, not a per-batch worry.

**Staging beats writing `.md` files as you go.** Both refinements that made
this workflow cheap came from here:

- *core-swe:* staging to `stream|subgroup|leaf` and generating all 13 topic
  files once at the end made the grouping decisions possible **with full
  visibility of every subgroup's real leaf count**, instead of guessing
  mid-stream, and made cross-stream merges trivial.
- *devops rebuild:* the same idea at 20 batches × 130. The taxonomy stays
  *data* — countable, re-clusterable, rewritable in one place — instead of
  being spread as prose across ten hand-written files.

### 2.4 Build once, at the end

One script loads every staged record, reconciles the taxonomy, and emits both
the `mindmap_NN_<topic>.md` files and the merged `mindmap.md`. Three kinds of
rule, all as data:

**A canonicalisation map** folding duplicate category names that different
batches invented for the same subject — `Processes` vs `Processes & TTY`,
`Systemd` vs `systemd & Services`, `Images & Layers` vs `Images & Registry`.

> **Match the full path exactly, never as a prefix.** A prefix rule on
> `k8s > Controllers` also rewrites `k8s > Controllers > DaemonSet` into
> `k8s > Controllers > Overview > DaemonSet`.

**A split map** adding one layer under any bucket over ~16 leaves, keyed on a
distinctive substring of each note.

**A grouping map** collapsing an over-wide stream. In the devops rebuild k8s
came out of distillation with 33 top-level categories and linux with 32;
these were folded into ~12 subject groups each.

Fixing grouping after the fact is also mechanical — a helper that reads a
file's existing top-level children and re-nests them under new group headers
without touching any leaf content. Never re-type leaves by hand.

### 2.5 Merge

Each topic file's own root becomes a top-level branch under one master root.

Whether those branches need a further wrapper is a judgement call:

- **No wrapper** when the files are genuinely distinct topics — music's 6,
  design's 5, data-science's and backend's original 9.
- **Wrapper** when several files exist *only* because one batch would have
  been too large. `general/`'s three philosophy files are one continuous
  historical narrative (Machiavelli through Camus), so they were wrapped
  under a single "Philosophy" branch, while Health and Personal Reflections
  stayed as separate siblings.

**If a domain has more than ~5–6 topic files, ask the user how to cluster
them** rather than assuming — that is the management precedent.

---

## 3. Writing a leaf

A leaf is a **complete, self-contained statement**, not a flashcard prompt.
It should read as a sentence someone could learn from without ever seeing the
original question.

- Fold a Q&A pair into one declarative statement.
- Fold a numbered list from one note into one leaf using semicolons, unless
  the items are genuinely independent facts.
- Capitalise the term being defined so it is scannable: `A CHAIN is a list of
  rules applied at one specific point in a packet's processing.`
- **Capitalisation is the only emphasis available — never put markdown in a
  leaf.** Nothing downstream renders it: Mermaid puts node text into an HTML
  label, and the site's client escapes at display time, so `**CHAIN**` reaches
  the reader with the asterisks intact. Both 2026-07-25 rebuilds shipped with
  `**` around every defined term and had to be stripped in a follow-up pass;
  the build scripts now remove it on load. The other six domains never had it.
- Keep the concrete detail — the flag, the command, the number. `'df -i'` is
  worth more than "there is a command for that".
- Never invent material that is not in the source note.

---

## 4. Taxonomy and grouping rules

File by **subject**, never by vendor:

- CloudFormation, SAM, CDK, Terraform, Ansible and Vagrant → Infrastructure
  as Code, not AWS.
- CloudWatch, X-Ray, CloudTrail → Monitoring.
- CodePipeline, CodeBuild, CodeDeploy, CodeArtifact → CI/CD.
- EKS *provisioning* → IaC > Terraform, but EKS add-ons, pod identities and
  the load-balancer controller → Kubernetes > AWS Integration.

Pool duplicated subjects across streams. DNS surfaced as a subgroup in both
core-swe's system-design and networking streams and was pooled under
networking; FIFO and priority-queue basics moved out of messaging into DSA's
Queues.

Then apply these limits, recursively, at **every** node:

| Rule | Threshold | Fix |
|---|---|---|
| Ungrouped leaves directly under a top-level stream | 0 | Every note goes in a named category |
| Children of any node | >~8–10 **and** thematically mixed | Add a grouping layer |
| Leaves in one bucket | >~16 | Split into sub-buckets by subject |

**Grouping must reflect real affinity.** StatefulSets and Ingress are not
"Kubernetes miscellany" — they are unrelated, and each gets its own named
subtopic under the parent it actually belongs to (`Workloads > StatefulSets`,
`Networking > Ingress`). A bucket that exists only to absorb leftovers is a
bug. This was the user's own worked example for the devops rebuild.

Splitting an oversized subgroup is likewise done by subject, not by cutting
the list in half: core-swe's Binary Search Trees became Concepts & Complexity
+ Operations; Heaps became Structure & Properties + Push/Pop + Heapify.

---

## 5. File format

Every domain produces `mindmap_NN_<topic>.md` (one per top-level stream, each
with its own root) and `mindmap.md` (all streams under one root). **Only
`mindmap.md` is read by the site build** — the topic files and the source
`.txt` are kept for provenance and for the next revision.

````markdown
# DevOps & Infrastructure Knowledge Base

```mermaid
mindmap
  root(("DevOps &amp; Infrastructure<br/>Knowledge Base"))
    ("Linux")
      ("Users &amp; Groups")
        ("Root &amp; sudo")
          ("'sudo su' elevates a regular user's shell to root")
```
````

### Rule 1 — every node is wrapped `("text")`, the root `root(("text"))`

Not cosmetic. Mermaid's mindmap lexer treats the first `(`, `[` or `{{` on a
line as a shape delimiter, so an unwrapped node like

```
POSIX (Portable Operating System Interface): an IEEE family of standards
```

parses `(Portable Operating System Interface)` as a round-shape body and then
dies on the trailing text — `Expecting 'SPACELINE', 'NL', 'EOF', got
'NODE_ID'`. Wrapping makes the whole line one quoted description, so
parentheses, brackets, braces and pipes inside a note are all safe.

### Rule 2 — literal `&`, `<`, `>` and `"` are HTML entities

`&amp;`, `&lt;`, `&gt;`, `&quot;`. Backslash escaping (`\"`) does **not**
work in Mermaid — only entities render. Single quotes are used freely and
unescaped for inline code-like terms, which is why the wrapper uses double
quotes; and because every `"` becomes `&quot;`, the `")` sequence that would
close a node early can never occur inside the text.

This applies regardless of the content's language — Ukrainian User-Story
placeholders like `<роль>` need `&lt;роль&gt;` exactly as Java generics do.

`<br/>` is allowed in the root label as a layout hint; the site build
flattens it to a space rather than treating it as content.

---

## 6. Validation

### 6.1 Parse it — don't eyeball it

Mermaid's own parser is the only authority. Set up once in a scratch
directory:

```bash
npm install mermaid@11 jsdom
```

```js
// parse_check.mjs — node parse_check.mjs mindmaps/devops/mindmap.md
import fs from 'fs';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement; global.DOMParser = dom.window.DOMParser;
global.Element = dom.window.Element; global.SVGElement = dom.window.SVGElement;
global.Node = dom.window.Node;
const mermaid = (await import('mermaid')).default;
mermaid.initialize({ startOnLoad: false, securityLevel: 'loose' });
const txt = fs.readFileSync(process.argv[2], 'utf8').match(/```mermaid\n([\s\S]*?)```/)[1];
try { console.log('PARSE OK', (await mermaid.parse(txt)).diagramType); }
catch (e) { console.log('PARSE FAIL:\n' + (e.message || e)); process.exit(1); }
```

Run it over **every** domain, not just the one being changed — all eight pass
today, and that is the regression baseline:

```bash
for f in mindmaps/*/mindmap.md; do printf '%-32s ' "$f"; node parse_check.mjs "$f"; done
```

### 6.2 Check the emitted tree

```bash
python3 site/build.py
```

Confirm the topic and note counts look right, and that **every node carries
an explicit `"children": []`, leaves included.** The client's list view walks
`node.children.forEach(...)` unguarded, so a leaf emitted as a bare
`{"name": …}` throws on the first leaf and the whole dataset renders blank.
The graph view *does* guard, which makes the failure look view-specific and
easy to misdiagnose — it cost a full debugging round on core-swe. Site CI
enforces this.

Don't stop at "the JSON parses". Diff the per-node **key shape** against a
known-good dataset: every node should be exactly `('children', 'name')`.

### 6.3 Escaping sweep

Grep for raw `<`, `>` or `"` outside entities before considering a merge
done. See §9 for the two domains that still fail this.

---

## 7. The shared interactive artifact

`https://claude.ai/code/artifact/bc639a95-fbe4-41a4-a4ac-2b1e6f81ad58` — a
single-page collapsible-tree + force-graph viewer, D3 vendored inline.

A dataset dropdown (`#datasetSelect`) is driven by a
`const DATASETS = { key: { label, title, elId } }` object, and each dataset's
tree lives in its own `<script type="application/json" id="tree-data-KEY">`
tag holding a `{"name": …, "children": […]}` tree.

Two things to get right:

- **The JSON uses raw decoded characters, not entities.** The page's own
  `escapeHtml()` escapes at render time, so entity-encoded JSON would
  double-escape on screen.
- **Every node needs `"children": []`** — same trap as §6.2.

To add a domain: parse its `mindmap.md` (decoding `&amp;`/`&lt;`/`&gt;`/
`&quot;` back to literal characters) into the tree format, then make three
edits — one `DATASETS` entry, one `<option>`, one new `<script
type="application/json">` block. Fetch the artifact with WebFetch (the only
way to read a live artifact's full source), locate the `</head><body>` …
`</body></html>` boundaries to extract just the authored content excluding
the platform's injected frame runtime, edit, and redeploy with the existing
`url`.

---

## 8. Domain log

All nine are complete.

| Domain | Source | Notes | Structure |
|---|---|---|---|
| **frontend** | `frontend.txt` | 658 → 652 | 7 streams, 603 leaves (§8.4) |
| **core-swe** | `core.txt` | 1,273 → 1,255 | 13 topic files, 1,175 leaves |
| **backend** | `backend.txt` | 1,530 → 1,512 | 4 streams, 1,417 leaves (§8.3) |
| **devops** | `devops.txt` | 2,593 → 2,242 | 10 streams (§8.1) |
| **data-science** | `all__software-engineering__data-science.txt` | 1,092 → 1,034 | 8 streams, 936 leaves (§8.2) |
| **management** | `management.txt` | 648 → 639 | 6 streams, 518 leaves (§8.7) |
| **general** | `health` + `philosophy` + `thoughts.txt` | 509 | 5 files → 3 branches |
| **music** | `music.txt` | 438 → 422 | 6 streams, 392 leaves (§8.6) |
| **design** | `design.txt` | 148 → 109 | 5 files, **Ukrainian** |

Details worth knowing per domain:

- **core-swe** — topically interleaved, batched by position; introduced the
  stage-then-build-once refinement. Files: OOP & design principles, design
  patterns (Creational/Structural/Behavioral over 22 patterns), databases
  fundamentals, SQL, database internals, system design (incl. rate limiter,
  URL shortener, Twitter, Discord case studies), caching & CDN, networking,
  DSA (largest at 256 leaves), OS & concurrency, security & auth, APIs & web
  protocols, messaging & data processing.
- **devops** — rebuilt from scratch 2026-07-25; the previous 44-file version
  was deleted and its taxonomy discarded. See §8.1.
- **management** — no usable `tags`; topic inferred from parenthetical hints.
  Two batches each produced *two* topic files, because one batch's content
  spanned genuinely distinct sub-domains (marketing strategy vs Google Ads
  mechanics). Splitting at distillation time is fine when a batch isn't
  topically homogeneous.
- **music** — first domain with recursive grouping applied *from the start*
  rather than as a fix. Harmony (11 children), Composition (15) and
  Mixing/Mastering/Production (10, mixing audio engineering with synth sound
  design) were all re-clustered before the merge.
- **design** — **notes are in Ukrainian and must stay in Ukrainian.** The
  user explicitly said not to translate. Every node label, group header and
  root name is Ukrainian; only the artifact's dropdown label is English, and
  that is UI chrome, not content. **If a future deck is in another language,
  keep the content in that language by default.**

### 8.1 devops (rebuilt 2026-07-25)

2,572 notes kept → 20 batches of 130 → 2,242 leaves across 10 streams:
Linux (314), Docker (113), Kubernetes (311), AWS (992), Infrastructure as
Code (140), CI/CD (86), Monitoring & Observability (125), NGINX (23), Git
(54), DevOps Practices (84).

The user's constraints, all met: at least kubernetes/aws/cicd/linux/iac/
monitoring/docker present; **zero notes ungrouped** under any stream (the ask
was "no more than 10", delivered at 0); grouping by real affinity, with
StatefulSets and Ingress as separate subtopics under their true parents.

Max depth 6 including root; no leaf bucket over 16.

This rebuild also resolved the outstanding recursive-grouping gap from §1.2:
AWS now has 14 thematic subtopics — Compute, Storage, Networking & Content
Delivery, Databases & Caching, Serverless, Security & Identity, Messaging &
Integration, Containers, API Gateway, Account & Identity, Application
Deployment, Architecture Patterns, Cloud Concepts, Other Services — each with
its own third level.

### 8.2 data-science (rebuilt 2026-07-25)

1,092 notes parsed, 58 skipped (image-occlusion cards carrying no front or
back text) → 9 sequential batches of ~115 → **936 leaves across 8 streams**:
Python Fundamentals (78), Exploratory Data Analysis (18), Mathematics (141),
Statistics & Probability (203), Econometrics (137), Machine Learning (111),
Deep Learning (165), Frameworks & MLOps (83).

The user's constraint was that python fundamentals, EDA, math, statistics &
probability, econometrics, ML and DL all appear as top-level streams; the
eighth, Frameworks & MLOps, fell out of the corpus itself (PyTorch alone is
43 leaves) rather than being planned.

A further ~98 notes were dropped during distillation: cards whose answer was
an image with no text ("How is vector addition visualized?"), which carry
nothing to state as a leaf. That is the same call as §2.1, just discovered
per-note instead of up front.

Three kinds of build rule were needed, all as data: **rehome** (Box-Cox and
log transformations moved out of statistics into EDA, where data preparation
belongs), **grouping** (statistics came out of distillation with 13
top-level categories, econometrics 13 and ML 13 — folded to 7, 7 and 8), and
**collapse/lift** for the single-child wrappers grouping leaves behind
(`Assumptions & Violations > Endogeneity > Causes`). Max depth 6 including
root; widest leaf bucket 14.

Where the old version split ML across five files by course module
(foundations, NN training, CV, NLP, PyTorch/MLOps), this one splits by
subject: classical ML, DL and the framework/MLOps material are separate
streams, and CV and sequence models are branches of DL rather than peers of
it.

### 8.3 backend (rebuilt 2026-07-25)

1,530 notes parsed, 18 skipped → 12 sequential batches of 126 → **1,417 leaves
across 4 platform streams**: Java (1,075), Node.js & TypeScript (157), Go
(142), Kafka & Messaging (43).

This is the domain §1.1 warns about — the fork-built original cost ~3M tokens
and needed two reconciliation passes. Rebuilt sequentially in the main thread
it came in at a fraction of that, with the taxonomy correct on the first pass.

**The top-level clustering was the user's call, per §2.5.** Offered three
shapes — by platform with Java nested, by capability across languages, or
flat per technology — they chose platform-with-Java-nested. That directly
fixes the original's flat 6-way Java split (core / concurrency / Hibernate /
Spring / security / Kafka as siblings), which was an artefact of batch
origin rather than subject: Java now has ten thematic children and Kafka is
its own stream rather than a Java file.

Distillation produced 25 top-level Java categories, 15 under Spring, 15 under
Persistence and 15 under Concurrency; the build folded them to 10, 5, 7 and 5.
Two further rule kinds earned their place here:

- **Splits that replace rather than nest.** `Relationships & Fetching >
  Relationships > Cardinalities` is one redundant level; the split subgroup
  takes the parent's place instead of sitting under it.
- **Lifting a node whose name restates its group's.** `Web & API Layer > Web
  Layer` was the last depth-7 path in the tree; dissolving it into its parent
  brought the domain back to the depth-6 norm.

The deck's answers occasionally quote Ukrainian course text, but the corpus is
English-dominant and the original build was English, so the leaves are
English — unlike `design/`, where the notes themselves are Ukrainian (§8).

### 8.4 frontend (built 2026-07-25)

658 notes parsed, 6 skipped → 5 sequential batches of 131 → **603 leaves across
7 streams**: HTML & CSS (77), JavaScript (113), TypeScript (16), Browser & Web
APIs (55), React (227), React Native (107), Tooling & Build (8).

The parenthetical hints made the streams obvious — react, js, rn, css, ts — so
unlike backend this needed no clustering question: five clear technologies plus
two cross-cutting streams that emerged during distillation. **Browser & Web
APIs** pulled the DOM, BOM, event phases and the Lighthouse metrics out of
"JavaScript", where they had been staged, because they are browser surface
rather than language; **Tooling & Build** collected Vite, bundling and the
linter/formatter split. React needed a grouping layer (17 top-level categories
folded to 6) and React's own `useEffect` basics were rehomed into the deeper
`Effects` group they belonged with.

This was the first build to come out **§4-clean on the first run** — the four
splits (JavaScript's types, the DOM, RN navigation and RN core components) were
written into the build script from the survey counts rather than discovered by a
failing check afterwards.

### 8.5 The ninth accent

frontend is the domain that finally hit the palette ceiling §9 warned about. The
dataviz reference palette defines exactly eight categorical hues, and the site's
`ACCENTS` already was that palette's dark column in order — so there was no
ninth slot to take.

It was resolved by measuring rather than guessing: candidate hues were run
through the palette validator against this site's surface (`#121214`), and teal
`#00a5b5` passes every gate as slot 9 — lightness band, chroma floor, adjacent
CVD separation, the normal-vision floor and ≥3:1 contrast — while introducing no
new worst pair (the worst adjacent ones stay yellow/aqua and magenta/yellow).
Two candidates failed the lightness band outright and one more the
normal-vision floor, which is exactly why the check is run rather than eyeballed.

The all-pairs gate still fails, as it already did for the eight — no eight-hue
set can clear it — and the mitigation is unchanged and real: every card renders
its title in an `h2` beside the accent, so colour never carries identity alone.

### 8.6 music (rebuilt 2026-07-25)

438 notes parsed, 16 skipped → 4 sequential batches of 106 → **392 leaves
across 6 streams**: Harmony (159), Composition (92), Mixing & Mastering (67),
Orchestration (44), Drumming (16), Counterpoint (14).

The streams are the same six the original had — the parenthetical hints
(harmony, composition, m&m, orchestration, drumming, counterpoint) name them
outright — so this rebuild changed the *inside* rather than the top level.
Harmony came out of distillation with 11 categories and was folded to 5:
Foundations, Tonal Harmony, Modes, Chromatic Harmony and Voicing & Practice.

Two things worth remembering:

- **A grouping value must not equal one of its own children.** Mapping
  `Functional Harmony → Functional Harmony` collapsed the repeat, which is
  right when the child has only subgroups (Modes) but wrong when it has
  leaves of its own — the group then held 14 loose leaves beside 4 subgroups,
  18 children. Renaming the wrapper to `Tonal Harmony` fixed it.
- **Batch boundaries split a subject again.** Phrase material landed under
  `Phrases & Punctuation` in one batch and `Phrases & Texture` in another,
  with three genuinely textural leaves mixed in. The fix belongs in the
  staged records — reassign the three, merge the rest — not in the emitted
  markdown. This is §1.2's rule showing up at leaf level rather than at the
  root.

Sound design (oscillators, envelopes, filters, LFOs) sits under Mixing &
Mastering rather than standing alone, which is where the source deck files it
with the `m&m` hint.

### 8.7 management (rebuilt 2026-07-25)

648 notes parsed, 9 skipped → 5 sequential batches of 128 → **518 leaves
across 6 streams**: Marketing (165), Finance & Accounting (147),
Macroeconomics (95), Microeconomics (69), E-commerce & Digital Business (32),
Strategy & Management (10).

**This rebuild exists to fix §1.2's worked example.** The original merged
finance into two children mirroring the `finance_1` / `finance_2` batch files,
which split Business Valuation Ratios from Business Valuation Approaches and
did the same to the two FOREX files. Pooling every staged record and
re-clustering by subject dissolves that: Finance & Accounting now has four
subject children — Accounting & Statements, Corporate Finance, Entities &
Costs, and Markets & Trading — and valuation is one subtree with the ratios
inside it.

Two hint notes: `VMRG` turned out to be e-business fundamentals (business
models, CRM, the funnel metrics) and merges with `E-comm` into one stream
rather than standing alone; and the ~23 unhinted notes were strategic
management — vision and mission statements, SWOT, external audit — which is a
distinct subject from marketing and became its own small stream.

Marketing needed the most splitting, arriving with buckets of 22 and 23 that
became Google Ads → Objectives & Types / Bidding & Budget / Creatives &
Optimisation, and Brand & Lifecycle → Awareness & Content / Outreach /
Customer Lifecycle.

---

## 9. Known issues

- **The escaping sweep is clean across all eight domains.** The raw `<` and
  `>` that used to sit in `backend/mindmap.md` (Java generics such as
  `ThreadLocal<Integer>`) and `data-science/mindmap.md` went with the two
  2026-07-25 rebuilds, which entity-escape at build time per §5 rule 2.
- **The accent palette is now full at 9 domains** (§8.5). A 10th reuses the
  last colour and the build warns — see README. Extending it again means
  running the dataviz validator against `#121214` and taking only a hue that
  passes every gate, as teal did.
