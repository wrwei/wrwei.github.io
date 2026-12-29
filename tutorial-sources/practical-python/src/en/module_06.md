---
title: Test the command from another process
part: 3
minutes: 60
needs: Module 5, the Skylog command and its output contract
lead: A calculation can pass every function test while the command sends an error message into the report. Start a child process and check exactly what the caller receives.
goals:
  - Run the project’s acceptance tests and identify their fixtures
  - Capture exit status and both output streams for success and rejection
  - Expose a specific bug by changing the program while keeping the expectations fixed
---

## Run the real command under test {#discovery}

[Download Skylog](skylog.zip), extract it and open a terminal in the directory containing `skylog` and `tests`. Run `python -m unittest discover -s tests -v`. The [test discovery command](https://docs.python.org/3.10/library/unittest.html#test-discovery) starts in the specified directory. It imports `tests/test_cli.py` and `tests/test_save.py` and looks for methods whose names start with `test` in subclasses of `unittest.TestCase`. The verbose listing lets you check which tests actually ran. If it reports zero tests, check the directory and filenames before accepting the result.

In the command tests, open `test_stdout_and_row_order`. It writes three observations in one order, runs `python -m skylog` with the input path and checks the result. It then reverses the rows and repeats. Calling `summarise` directly would help isolate a calculation bug. Running the command also exercises package startup, argument parsing, file handling and output. These are **acceptance tests** for behaviour visible to a caller.

A **fixture** supplies the conditions for a test. In the command tests, `setUp` creates a [temporary directory](https://docs.python.org/3.10/library/tempfile.html#tempfile.TemporaryDirectory) for each test method. The call `self.addCleanup(folder.cleanup)` registers a function to run afterwards, including if an assertion fails. Adding another pair of parentheses would call the cleanup function immediately. Cases inside one method using `subTest` share the fixture, so the test rewrites its input for each order.

::: example A passing status with a broken report nocheck
Suppose the child returns 0 but prints `Ready` before the JSON. The status check passes and the error stream is empty. Decoding the bytes succeeds too. The first unexpected character is R, so the JSON parser rejects the response. The failure points to a problem at the output boundary even when the totals in the dictionary are correct.
:::

## Decide what counts as a match {#oracle}

Use the arithmetic from [Module 4](module_04_EN.html) to build an independent expected result. The station `Ridge, West` has one record of 30 minutes. The comma belongs to the quoted name. The two `西湖` records last 25 and 20 minutes. This gives station totals of 30 and 45, three observations and 75 minutes overall. Sort the station names by code point. Reversing the input changes none of these expectations.

| Observation | Check | A defect it catches |
| --- | --- | --- |
| Status | Compare `returncode` with the promised integer | Returning success on a rejected file |
| Bytes | Require a final newline and the literal UTF-8 station name | Escaping the name despite the output contract |
| Data | Decode UTF-8, parse JSON and compare the complete object with a hand-built answer | Right total but wrong station order or a missing station |
| Diagnostics | Check the other stream as well | Extra text corrupting a report or an error with no explanation |

Comparing parsed dictionaries allows different indentation and object key order. Comparing the nested list still checks station order. Use separate byte checks for promises that parsing erases. Deriving the expected dictionary with the same reporting function could reproduce its mistake on both sides.

::: widget name=report-tests
Every version returns 0 with an empty error stream. Choose how many checks to run, starting from the top. The second check must parse the document to find the total. The third compares the fields and the ordered station list. The fourth looks for the literal name and a final line feed (LF). Find a defect that only the fourth catches.
:::

## Would the tests notice the wrong stream? {#process}

This standalone experiment creates a smaller command, `probe`, in a temporary directory. It reads one station name and returns JSON, or rejects a blank name. The experiment needs no project download. Predict which test will fail if the diagnostic moves to standard output but the status stays at 2.

::: compute Change just the diagnostic stream
```python
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

source = r'''
import json
from pathlib import Path
import sys

station = Path(sys.argv[1]).read_text(encoding="utf-8").strip()
if not station:
    print("empty station", file=sys.stderr)
    raise SystemExit(2)
text = json.dumps({"station": station}, ensure_ascii=False) + "\n"
sys.stdout.buffer.write(text.encode("utf-8"))
'''

class CommandTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "probe.py").write_text(self.program, encoding="utf-8")

    def invoke(self, label):
        path = self.root / "station name.txt"
        path.write_text(label, encoding="utf-8")
        return subprocess.run(
            [sys.executable, "-E", "-S", "-B", "-m", "probe", path],
            cwd=self.root, capture_output=True, timeout=10,
        )

    def test_station(self):
        result = self.invoke(" 西湖 \n")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stderr, b"")
        self.assertTrue(result.stdout.endswith(b"\n"))
        self.assertIn("西湖".encode("utf-8"), result.stdout)
        self.assertEqual(json.loads(result.stdout.decode("utf-8")), {"station": "西湖"})

    def test_blank(self):
        result = self.invoke("  \n")
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertEqual(result.stdout, b"")
        self.assertTrue(result.stderr.strip())

broken = source.replace("file=sys.stderr", "file=sys.stdout")
for label, program in [("original", source), ("changed", broken)]:
    CommandTests.program = program
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(CommandTests)
    result = unittest.TestResult()
    suite.run(result)
    print(label, result.testsRun, len(result.failures), len(result.errors))
    assert result.testsRun == 2 and not result.errors
    assert len(result.failures) == (0 if label == "original" else 1)
```
```output
original 2 0 0
changed 2 1 0
```
Read each row as the version, number of tests run, assertion failures and unexpected errors. The first version passes both tests. In the changed version the blank-input test sees a diagnostic where it expected zero bytes. Checking only the return code would miss the change. The outer experiment expects this one failure. It leaves the downloaded project untouched.
:::

The loader groups the two methods into a suite. Each run records its outcome in `unittest.TestResult`. A failed `assertEqual` records a failure. An unexpected exception such as an uncaught JSON decoding error records an error. In `self.assertEqual(result.returncode, 0, result.stderr)` the third argument is a message to display on failure. A separate assertion checks whether the diagnostic stream is empty. Compare it with `b""` because the stream contains bytes. The empty text string `""` would fail that comparison.

The list passed to [`subprocess.run`](https://docs.python.org/3.10/library/subprocess.html#subprocess.run) uses `sys.executable` to select the running interpreter. The path containing a space stays one argument. With `cwd` set to the temporary directory, the child can locate the tiny module. Here `-E` ignores Python environment variables, `-S` skips the automatic import of `site` and `-B` prevents bytecode cache writes. The project tests use the project directory as the working directory and keep their input files in a separate temporary directory.

With `capture_output=True` the parent collects the two streams separately as bytes by default. The default `check=False` lets us examine a deliberate nonzero exit status. A timeout raises `TimeoutExpired` instead of returning a normal result. Treat that as a test error to investigate. A process that hangs has not demonstrated a correct rejection.

[Module 7](module_07_EN.html) adds another observable result. If a good report already exists and the last input row is invalid, read the file again after the failed command and check its bytes.

## Exercises {#exercises}

:::: exercise Count cases without double counting {#ex-6-1} ★
A test method checks three bad durations using `subTest`. How many times does its `setUp` run? What must each subcase do?
::: solution nocheck
It runs once for that method. Each subcase must write its own input and restore any other required starting conditions. Separate test methods would receive separate fixtures.
:::
::::

:::: exercise Same object, different bytes {#ex-6-2} ★★
One version changes the indentation of the JSON document. Another escapes the station name so the document contains only ASCII. Which of these changes could a parsed dictionary comparison detect? Which breaks the project contract?
::: solution nocheck
Both changes can preserve the parsed dictionary. Indentation is flexible. Escaping the name violates the promise to retain the original non-ASCII characters in the UTF-8 document. Test for their encoded bytes separately.
:::
::::

:::: exercise A test passes for the wrong reason {#ex-6-3} ★★★
The rejection test accidentally points to a missing file instead of a duplicate-ID fixture. It sees status 2, empty standard output and a diagnostic. Design a stronger test without requiring a particular error sentence.
::: solution nocheck
Write two valid records with distinct IDs to the same path and first establish success. Rewrite only the second ID to match the first. Verify the input bytes before launching the command again. Now require rejection with the specified streams. The paired cases distinguish an ID collision from a path that was always unreadable.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a direct test of the reporting function leave unchecked?
- [ ] The returned dictionary
- [ ] The station totals
- [x] The process exit status
> A direct function call does not exercise the command’s exit path.

? How should the test inspect an expected rejection?
- [ ] Merge the two output streams.
- [x] Capture both streams separately and inspect the nonzero status.
- [ ] Accept any process that produces no standard output.
> The contract requires a specific status, an empty report stream and a diagnostic.

? Why run the deliberately changed command?
- [x] To check whether the tests detect that particular mistake.
- [ ] To prove that the original command has no defects.
- [ ] To obtain a better expected answer.
> The failure shows sensitivity to one change. Other defects can still pass.
```
