---
title: Common mistakes
lead: Start with the supplied observation log and change one detail at a time. If two reports both say 50 minutes, the observation count can tell you which mistake to look for.
---

## Starting Skylog {#start}

**Python cannot find Skylog, or a relative import fails.** Extract [the full project](skylog.zip). Open a terminal in the folder where `skylog`, `examples` and `tests` sit side by side. Run `python -m skylog examples/night.csv`, substituting your launcher for Python 3.10 or later if needed. The [module launcher](module_05_EN.html#package) gives the imports their package context. Expect 3 observations and 75 minutes.

**The command starts but cannot find the CSV.** Relative paths start in the [working directory](module_02_EN.html#open). Try the supplied file first. If it works, check the spelling and folder of your own file. In the terminal, enclose a path containing spaces in quotes, as in `python -m skylog "night one.csv"`. In a Python argument list, pass that path as [one element](module_05_EN.html#arguments).

## Reading the first error {#input}

**The program cannot decode the file.** Find the original encoding before converting a copy to UTF-8. Check the names against the original. Ignoring invalid bytes could silently turn two distinct station names into one. The decoder can read ahead, so the [CSV line count](module_02_EN.html#errors) cannot reliably locate a decoding problem.

**The header looks right but fails.** Use `id,station,minutes` as the first record. The parsed column names must match exactly. Check for a blank first line and spaces after commas. An exported file can also have an invisible [byte order mark (BOM)](https://docs.python.org/3.10/library/codecs.html#encodings-and-unicode) before the first name. Skylog reads it as part of that name. Try exporting a copy as UTF-8 without that mark. A zero-byte file gives `line 0` because nothing was read. A [header alone](module_02_EN.html#header) produces a valid report with zero observations.

**A station name produces a fourth field.** In `a,"Ridge, West",30` the middle comma belongs to the name. Preserve the quotes and let `csv.reader` [separate the fields](module_02_EN.html#records). If your code uses `split(",")`, even a correctly quoted name breaks into two pieces.

**The line number seems too high.** Count the header, skipped blank lines and every line inside quotes. If a record spans lines 4 and 5, a bad duration is reported on `line 5`. If a quote never closes, the [line count](module_02_EN.html#lines) can reach the end of the file. Look back for the opening quote.

**The minutes look like a number.** In `examples/bad.csv`, line 4 ends in `2O` with a capital O. Check the original observation before correcting it. The [duration rules](module_01_EN.html#digits) require ASCII digits and a value from 1 through 1440 per observation. Thus `01440` passes, `000` is too small and `２` is a full-width digit.

**Two records at different stations have a duplicate ID.** Look for an earlier match anywhere in the same file. The reader strips surrounding whitespace, so `" b "` and `"b"` collide. It preserves case and leading zeros, so `"B"`, `"007"` and `"7"` are three distinct labels. Check the source records before assigning a new ID. The [set of previous IDs](module_03_EN.html#space) grows even when station names repeat.

## Tracking missing minutes {#totals}

**2 observations totalling 50 minutes.** A preview may have taken the first 25 minutes from the same iterator, leaving 30 and 20. Save the first item and [put it back in front of the rest](module_03_EN.html#ex-3-3) for the report. Giving the iterator another name still shares its position.

**3 observations totalling only 50 minutes.** Inspect the station totals. If `西湖` has only 20 minutes, the last value may have overwritten the first 25. With a `Counter`, use `minutes[name] += item.minutes` to [accumulate both visits](module_04_EN.html#counter). The station should have 45 minutes.

**3 observations but zero minutes.** Check for two loops over the same iterator. The count may have used every record, leaving an empty sequence for the sum. [Update both totals in one loop](module_04_EN.html#ex-4-2). Test with an iterator because a list can hide this bug.

**75 minutes but the wrong station got 45.** Sorting only the names can pair them with the wrong values. `zip(..., strict=True)` checks for unequal lengths during iteration. A swap preserves both lengths. [Look up each sorted name](module_04_EN.html#pairing) and check both rows. `Ridge, West` should come first with 30 minutes, followed by `西湖` with 45.

## A preview passes but the report fails {#stream}

**The error appears in the loop.** Calling `observations(path)` creates a generator. Reading begins when the caller requests a record. Include `summarise(items)` in the [`try` block](module_03_EN.html#validation) that handles input errors. With the bad sample, the 55 minutes before the error are only a partial sum. Discard it.

**The reader tries to use a closed file.** Returning a CSV reader from a file’s `with` block closes the file before the caller starts reading. Keep the loop and `yield` inside the block. If you stop after a preview, use [`contextlib.closing`](module_03_EN.html#lifetime) around the generator. Closing releases the file and leaves the remaining rows unchecked.

## Testing the command {#tests}

**The tests passed suspiciously quickly.** From the project folder run `python -m unittest discover -s tests -v`. Look in the [list of test names](module_06_EN.html#discovery) for `test_stdout_and_row_order`. Zero tests give no evidence. The [small experiment](module_06_EN.html#process) deliberately prints `changed 2 1 0`. One of two tests caught a diagnostic sent to the wrong stream.

**The terminal is blank or the JSON parser fails.** Check [the exit status and both streams](module_05_EN.html#streams) before parsing anything. Status 0 with `--output` puts the report in the named file. Without that option the report goes to `stdout`, where an extra progress message can spoil the JSON. On an input rejection expect status 2 and a diagnostic on `stderr`.

**My duplicate-ID test passes even with the check removed.** A missing file also gives status 2. At the same path, first demonstrate success with two distinct IDs. Then [change only the second ID](module_06_EN.html#ex-6-3) to repeat the first and check for rejection.

**The dictionaries match but a byte test fails.** Check the final newline and the literal UTF-8 bytes of `西湖`. Escaping the characters can preserve the parsed name while changing its bytes. Use `ensure_ascii=False` and encode the result as UTF-8. With the project’s [capture settings](module_06_EN.html#oracle), an empty stream is `b""`. Comparing those bytes with the text string `""` will fail.

## Protecting yesterday’s report {#save}

**Skylog says the input and output must differ.** Two paths can point to the same file. The command checks this with [`Path.samefile`](https://docs.python.org/3.10/library/pathlib.html#pathlib.Path.samefile) when the output exists. Choose an unused JSON filename in an existing writable folder. Keep the CSV as your read-only source.

**An invalid input emptied the old report.** Shell redirection with `>` can empty a file before Python starts. Opening it in mode `"w"` also [erases its contents immediately](module_07_EN.html#truncate). Use `--output` so Skylog can validate every row, write a separate draft and [replace the destination](module_07_EN.html#stage) only after closing that draft.

**The file exists but the contents look wrong.** In a fresh folder, follow the [two-run test](module_07_EN.html#acceptance). Save the valid report to a new file named `trial.json`. In a Python session in that folder, run `from pathlib import Path` and `before = Path("trial.json").read_bytes()`. Keep the session open. Run the bad sample in a separate terminal with the same output path. Require status 2, empty standard output and a diagnostic on standard error. Back in Python, `Path("trial.json").read_bytes() == before` should give `True`. Checking only that the file still exists would let an empty file pass.
