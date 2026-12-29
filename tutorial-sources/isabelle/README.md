# Isabelle model verification project

Edit the guide, exercises and quick reference under
`docs/tutorials/formal-methods/model-verification/`. The three corresponding files
under `zh/` are the Simplified Chinese edition. MkDocs renders both with the site theme.
The original article URLs under `docs/tutorials/isabelle/` forward queries and fragments.

## Two separate downloads

- [The original project](../../docs/tutorials/isabelle/examples/) contains
  `Isabelle_Tutorial.thy`, `Exercise_Answers.thy`, `ROOT`, `README.txt` and
  `proof-status.json`. Its `isabelle-tutorial.zip` adds a copy of the [code licence](../../LICENSE).
  The answer to Exercise 6 is already in the imported tutorial. The other seven answers are in
  the solutions theory.
- [The trace lab](trace-lab/) has its own `ROOT`, `README.txt` and `Lid_Traces.thy`.
  `trace_lab.py` adds the canonical `Isabelle_Tutorial.thy`, builds the new session in a
  temporary directory, then packages the inputs, licence and proof record as
  `docs/tutorials/isabelle/lid-traces.zip`. Keep the two extracted projects in separate folders.

On 30 December 2026, the original `Isabelle_Web_Tutorial` session and the new
`Lid_Trace_Lab` session both built successfully on Isabelle2026. The original project
still contains the proof record for the unchanged files on Isabelle2025-2.
Refresh that record and its ZIP only after a successful build of the specified inputs.
Regenerate the trace lab if the shared theory changes.

## Reproduce the checks

Run these commands from the repository root. Set `ISABELLE_TOOL` to the executable in the
distribution, or put `isabelle` on the command path. The browser test uses the same
[local browser helper](../maths/local_browser.mjs) as the other tutorial guides.

```sh
isabelle build -D docs/tutorials/isabelle/examples
python3 tutorial-sources/isabelle/trace_lab.py
python3 tutorial-sources/isabelle/check.py
python3 -m mkdocs build --strict --site-dir /path/to/site
python3 tutorial-sources/isabelle/check.py --site /path/to/site
node tutorial-sources/isabelle/browser.mjs /path/to/site
```

With only `ISABELLE_TOOL` set, replace the first `isabelle` with `"$ISABELLE_TOOL"`.
Keep each `<!-- checked: Theory.thy -->` excerpt in sync with its source after Isabelle
symbol conversion. The checker compares the two editions' snippets, inline code, links
and section IDs. It compares the entire trace lesson's code with the checked declarations.

The guard explorer evaluates individual integer cases in JavaScript. Isabelle proves the
general statements separately. The browser test tries 196 combinations per language and
width, including both angle boundaries. It also checks invalid input, the submitted expression,
reset, the last eight decisions, duplicate readings, expandable solutions, redirects and
the fallback example with JavaScript disabled.
