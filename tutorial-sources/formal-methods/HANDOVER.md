# Formal Methods with Isabelle: how the series is made and maintained

The series at `docs/tutorials/formal-methods/` is generated from this folder.
Edit the model-verification project's Markdown directly under
`docs/tutorials/formal-methods/model-verification/`. See
[`../isabelle/README.md`](../isabelle/README.md) for the project's separate Isabelle session and checks.

## Layout

| Path | What |
|---|---|
| `PLAN.md` | The design: readers, principles, modules, page structure, dialect, tools |
| `notes/AUTHORING.md` | The brief for writing a module (voice, dialect, Isabelle workflow, checks) |
| `notes/TRANSLATION.md` | Rules and terms for the Chinese edition |
| `notes/FACTS.md` | Facts about Isabelle2026 that the pages state, each with its source |
| `src/en/*.md`, `src/zh/*.md` | The pages: `index`, `module_NN`, `cheatsheet`, `troubleshooting`, `glossary` |
| `src/figures/_gen/` | Figure generator: `figs.py` (runner), `figlib.py` (style), `figs_NN.py` (one per module) |
| `src/figures/en/`, `src/figures/zh/` | Generated SVG figures (committed) |
| `src/images/` | Screenshots of Isabelle/jEdit (made with `tools/shots/jedit-shots.sh`) |
| `src/widgets/` | Interactive widgets: `_core.js` (shared) and one file per widget |
| `src/assets/` | Style sheet, page script, favicon, Isabelle's fonts (with their licence files) |
| `tools/isa.py` | Checks every Isabelle block with Isabelle and writes Isabelle's real output into the pages |
| `tools/md.mjs`, `tools/build.mjs` | Renderer and site builder |
| `tools/check.mjs` | Structure, links, English–Chinese parity and prose style checks |
| `tools/widget-test.mjs`, `tools/widget-tests/` | Scripted tests of the widgets in a headless browser |
| `tools/shot.mjs`, `tools/shot-parts.mjs` | Screenshots of built pages, for checking layout |
| `out/` | Build output (ignored by Git) |

## Replay and reference audit (30 December 2026)

Both editions share the proof inputs. A fresh Isabelle2026 replay checked all 14 modules.
The 889 Isabelle blocks comprise 799 ordinary inputs and solution blocks, 87 deliberate
failures in separate probes and three display-only templates. Of 507 output blocks, 502
are compared with captured messages. The five marked `varies` require a result, which
can differ between runs. The published ZIP built independently as `Formal_Methods`.
All 28 theory files, the session file, README and licence matched the fresh archive.

The references now include local search over 368 bilingual glossary terms and 62 diagnostics.
A glossary row has the same fragment in both editions even though the tables sort differently.
The original project and new optional [trace lab](../isabelle/README.md) are separate
downloads and both work in Isabelle2026.

From the repository root, run `python3 -BI tutorial-sources/formal-methods/tools/test_isa.py`
for verifier regression tests. After the strict site build, run
`node tutorial-sources/formal-methods/tools/page-test.mjs /path/to/site` for the full bilingual
course. It uses the shared local browser helper and checks four widths, navigation, language
switching, quiz feedback, worked solutions, search and clipboard handling.

## Earlier review (17 November 2026)

- **English content audit (17 November 2026):** Modules 1–14 have been revised for mathematical scope,
  modelling assumptions and teaching clarity. `notes/reviews/module_01.md` through `module_14.md`
  record the changes and sources. Isabelle and captured-output blocks are unchanged; the
  fresh prover run is recorded above.
  Modules 6–10 clarify proof-system guarantees, quantifier scope, total functions versus executable
  code, automation limits and Isar fact passing; Figure 9.2 was corrected and regenerated in English.
  Modules 11–14 clarify induction strategies, specification preconditions, amortised queue costs,
  bounded counterexample searches, safety versus liveness, refinement and compiler trust boundaries.
  Their 299 Isabelle blocks, 143 output blocks and proof tree remain unchanged.
  The English source checker, HTML/MkDocs builds, desktop/mobile rendering checks and 14 natural-deduction
  widget checks passed. Wide proof trees still scroll within the existing containers.
- **English edition: complete and published** (`docs/tutorials/formal-methods/`, built with `--lang en`).
  Every module was written, reviewed by a second reader (logs in `notes/reviews/`) and checked with
  Isabelle2026. There are 117 exercises, 84 quiz questions, 44 figures and 5 widgets. The downloadable
  theories build as one session.

## Chinese edition (24 November 2026)

The Chinese edition includes all 14 modules, the three reference pages and the model-verification
project. The main course shares the existing Isabelle2026 theory ZIP and captured outputs across
both languages. The project shares its separate Isabelle2025-2 ZIP and proof record. Edit its
Chinese guide, exercises and reference under `docs/tutorials/formal-methods/model-verification/zh/`.

Use `notes/TRANSLATION.md` when changing either edition. Run `node tools/check.mjs` to verify
structure, links and proof parity, then build both languages to generate the language switches.
The project checker at `tutorial-sources/isabelle/check.py` verifies the excerpts and download.

## Requirements

- Isabelle2026 (from isabelle.in.tum.de). `tools/isa.py` looks for it at the path in `ISABELLE_TOOL`
  (the `bin/isabelle` script), on the command path or at `--isabelle PATH`. It checks the version
  before collecting proof logs. A missing log, a failed ordinary session or an unexpected error
  also stops `--update` and prevents packaging unchecked inputs.
- Node.js 20 or later, then `npm ci` in `tools/` (markdown-it, KaTeX, puppeteer-core).
- Python 3.10 or later (standard library only).
- For screenshots and widget tests: Chromium (set `CHROME_PATH` if it is not at
  `/opt/pw-browsers/chromium`).

## Everyday commands (from this folder)

```bash
python3 -I tools/isa.py                 # check all Isabelle blocks; writes out/theories and the ZIP
python3 -I tools/isa.py --module 05 --update   # check one module and fill in its output blocks
python3 -I src/figures/_gen/figs.py     # redraw all figures (both languages)
node tools/check.mjs                    # structure, links, parity, style
node tools/build.mjs                    # build the site into out/site
node tools/widget-test.mjs --lang both  # test every widget in English and Chinese
node tools/build.mjs --out ../../docs/tutorials/formal-methods   # build both site editions
```

`isa.py` assembles the Isabelle blocks of each module page into theories (`Module_NN`, with the
exercise solutions in `Module_NN_Solutions`), builds them with `isabelle build -o show_states`, reads
every message with `isabelle build_log`, and compares each `output` block with what Isabelle printed.
A block marked `fails` must produce an error; it is checked in a separate probe theory. Output blocks
marked `varies` (Sledgehammer) are captured once and not compared. The full run (no `--module`) also
writes `out/formal-methods-theories.zip`, which the build copies to the site.

## Updating to a new Isabelle release

1. Install the new release and point `ISABELLE_TOOL` at it; change `VERSION` in `tools/isa.py`.
2. `python3 -I tools/isa.py` and read every reported difference. Most are harmless changes in
   wording; some reveal renamed lemmas or changed behaviour. Fix the Isabelle text where it no longer
   works, then `python3 -I tools/isa.py --update` and re-read the prose around every changed output.
3. Copy the Chinese pages' Isabelle and output blocks from the English ones (they must be identical;
   `node tools/check.mjs` reports every difference).
4. Re-check `notes/FACTS.md` against the new release (download page, installation page, jEdit's
   panels and labels) and update the install section of Module 1.
5. Retake the screenshots with `tools/shots/jedit-shots.sh` and look at each one.
6. Replace "Isabelle2026" in the pages, `tools/build.mjs` and `notes/` with the new name.

## Conventions worth knowing

- Every Isabelle output on the pages comes from `isa.py`; never edit an output block by hand.
- Each module's theory is self-contained (it imports `Main` or a HOL library theory, not other
  modules), so modules can be checked and downloaded independently.
- Figures are drawn in both languages by `figs_NN.py`; captions are in the pages.
- Widgets are plain JavaScript with no dependencies; each registers itself with `FMWidgets.register`
  and gets its strings in both languages from `api.t(en, zh)`.
