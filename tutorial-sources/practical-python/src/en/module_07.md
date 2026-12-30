---
title: Project · Keep the last good report
part: 3
minutes: 75
needs: Modules 1–6, especially lazy validation and command tests
lead: Two good observations arrive before a malformed one. A volunteer opens yesterday’s report and sees an empty file. Track down the line that destroyed the report, change when the new result becomes visible and test the repair.
goals:
  - Explain why a late input error can destroy a previous report
  - Stage a complete file and identify the operation that replaces the old one
  - Verify a delivered program from a fresh folder using its inputs, outputs and exit status
---

## Decide what must survive {#contract}

The club has a valid report from last night. A new log ends in `2O`, with a capital letter O where the volunteer meant a zero. The first two records are valid. If the program reads three rows and reports the first two, a plausible total of 55 minutes could pass unnoticed. Reject the entire input. A volunteer can correct it and retry.

Our contract covers a local project folder with one writer. Treat the input as read-only. On success the requested output file must contain the complete UTF-8 JSON document followed by a newline. On an input error the program must leave an existing report byte for byte intact, or leave the destination absent if there was no report. The diagnostic goes to standard error and the program exits with status 2.

| Input | Before | Required result |
| --- | --- | --- |
| Valid, three records | Previous report | Complete new report, status 0 |
| Header only | Previous report | Zero observations, zero minutes and an empty station list, status 0 |
| Malformed last field | Previous report | Unchanged previous report, status 2 |
| Missing file | No report | No report, status 2 |

## Identify the first irreversible step {#truncate}

Consider the tempting order of operations. Open `trial.json` in mode `"w"`, call `summarise(observations(source))`, then write the answer. At which step can yesterday’s data disappear?

Opening an existing regular file for writing in that mode truncates it immediately. The call to `observations(source)` creates a generator. The error only appears when `summarise` asks for the third observation. The context manager closes the file on the way out, but closing cannot recreate the old bytes. Even the shell can make this mistake for you. Redirecting standard output to an existing report with `>` can truncate it before Python starts.

First compute the complete document. In `skylog/__main__.py`, follow the path from `summarise` to `json.dumps` and `encode`. At that point even the last record has passed validation. There is a second problem. A write can still fail after only part of the new document reaches disk. Keep the destination untouched during that write too.

## Give the draft a different name {#stage}

Create a temporary directory inside the destination’s parent directory. The draft and the destination normally share a filesystem there. Write the bytes to the draft, close it and use `Path.replace` to replace the destination. The temporary directory context removes leftover files on normal exit or when Python unwinds an exception.

::: compute Interrupt one attempt, then complete the next
```python
from pathlib import Path
from tempfile import TemporaryDirectory


def save_report(path: Path, data: bytes) -> None:
    with TemporaryDirectory(dir=path.parent) as folder:
        staged = Path(folder) / "report.json"
        staged.write_bytes(data)
        staged.replace(path)


with TemporaryDirectory() as work:
    target = Path(work) / "night.json"
    original = b'{"minutes": 40}\n'
    target.write_bytes(original)

    try:
        with TemporaryDirectory(dir=target.parent) as folder:
            staged = Path(folder) / "report.json"
            staged.write_bytes(b'{"minutes": ')
            raise OSError("simulated interruption")
    except OSError as error:
        print(error)
    print(target.read_bytes() == original)
    print([item.name for item in target.parent.iterdir()])

    save_report(target, b'{"minutes": 75}\n')
    print(target.read_text(encoding="utf-8").strip())
```
```output
simulated interruption
True
['night.json']
{"minutes": 75}
```
:::

The short documents here isolate the file operation. The first attempt fails after a partial write. The old bytes survive and the only remaining name is `night.json`. The second attempt calls the same save function as the complete command. After the replacement, opening that name yields the new document.

On a local filesystem supporting atomic replacement, a reader opening the destination sees either the previous file or the replacement. An already open file handle may still refer to the old file. This technique alone gives no guarantee about durability after a power loss, simultaneous writers or the original file’s permissions carrying over. A failure **after** replacement can leave a complete new report even if the caller never sees a success message.

::: widget name=save-report
Compare three ways to save the report. Each run catches input and write errors and exits with status 2 on failure. Start with a bad last record, then switch to an error after a partial write. Which strategies protect yesterday’s report in **both** cases? Repeat with no previous file. The diagram shows the files after each step, assuming the writes shown have reached the file and cleanup succeeds.
:::

Checking all the input first prevents a bad row from clearing the report. Only the draft protects the destination during a partial write as well. See the [replacement operation](https://docs.python.org/3.10/library/os.html#os.replace) and the [path interface](https://docs.python.org/3.10/library/pathlib.html#pathlib.Path.replace) for the conditions on the final step.

## Run the delivered command {#acceptance}

Extract [the complete Skylog project](skylog.zip) into a fresh folder. Open a terminal in the directory containing `skylog`, `tests` and `examples`. Use Python 3.10 or later. The commands below use `python` for that interpreter. Use a fresh trial filename if `trial.json` already exists. Run one line at a time.

```text
python -m skylog examples/night.csv
python -m unittest discover -s tests
python -m skylog examples/night.csv --output trial.json
python -m skylog examples/bad.csv --output trial.json
```

1. Compare the first output with `examples/expected.json`. Compute the totals independently. Station `Ridge, West` contributes 30 minutes in one record and `西湖` contributes 25 and 20 in two. There are three observations and 75 minutes in all.
2. Check that the tests pass. Find the test that seeds a previous report with a distinctive byte sequence. Comparing parsed JSON alone would miss a change in line endings. Also open `tests/test_save.py`. The test temporarily replaces `Path.write_bytes` with a function that writes four bytes and raises an error. This runs the failure case against the project’s own save function.
3. The third command saves the report without printing it. Open `trial.json` and keep a copy of its contents for comparison.
4. The fourth command should fail with `skylog: line 4: minutes must use digits 0 to 9`. The status is 2. The last field ends in a letter. Reopen the report and check that its bytes still match the previous result.

If the report changes, inspect the order of the calls in `main`. If you see a Python traceback, check which exception escaped at the command boundary. If Python cannot find the package, check the working directory before changing the imports.

**Optional follow-up.** The old report survived. Could somebody open it and mistake it for a new one? [Try the complete workflow in a browser](../web-programming/handoff_EN.html#setup).

## Exercises {#exercises}

:::: exercise Empty or missing? {#ex-7-1} ★
A log containing only the header replaces yesterday’s report. A file of zero bytes leaves yesterday’s report in place. Why do we make that distinction?
::: solution nocheck
The header establishes the expected schema, and zero data records are allowed. An empty file supplies no evidence of the schema. The program treats it as invalid input. A different policy could require at least one record, but it would change the acceptance table and its tests.
:::
::::

:::: exercise Detect a misleading success {#ex-7-2} ★★
A colleague tests the bad input against a report that already contains the totals of the first two rows. The test checks only the final total of 55 minutes. Find two ways a broken implementation could pass it.
::: solution nocheck
The program could save a partial report with those totals. It could also silently accept the input and do nothing. Seed the file with distinct bytes, compare every byte afterwards and check the status and both output streams. Add a successful replacement case so a program that never writes cannot pass.
:::
::::

:::: exercise Make a retry observable {#ex-7-3} ★★★
A volunteer closes the terminal after the replacement but before seeing the exit status. Suppose the input is unchanged and nobody else writes the file. What can rerunning the command establish, and what remains unknown?
::: solution nocheck
A successful rerun recreates the same report contents under the same formatting rules. Compare them with the expected document. This cannot tell you whether the first attempt completed, how many times the name was replaced or whether anyone read the previous version. An audit of attempts needs a separate record.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation can erase the old contents before any observation has been read?
- [ ] Constructing a generator
- [x] Opening the destination in mode `"w"`
- [ ] Sorting the station names
> Truncation can occur as soon as the file is opened.

? Why put the temporary directory beside the report?
- [x] To keep the draft and destination on the same filesystem
- [ ] To sort the observations automatically
- [ ] To guarantee the report survives a power loss
> A replacement across filesystems can fail. Durability needs separate consideration.

? A write fails before the replacement. Which assertion checks the strongest preservation claim?
- [ ] The path still exists
- [ ] Its length is unchanged
- [x] Its bytes are identical to the previously saved bytes
> Two different documents can have the same length.
```
