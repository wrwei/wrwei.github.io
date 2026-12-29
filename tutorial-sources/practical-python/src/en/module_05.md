---
title: Turn the report into a Python command
part: 3
minutes: 55
needs: Modules 1–4, paths and functions with return values
lead: A person can ignore a progress message above the report. Another program trying to read JSON may reject the entire response. Give both callers a predictable interface.
goals:
  - Locate the entry point of a Python package and follow a relative import
  - Trace command arguments to paths, functions and exit status
  - Send one UTF-8 JSON document to the selected destination
---

## Which file runs first? {#package}

[Download the Skylog project](skylog.zip) and extract it. Open a terminal in the directory containing `skylog`, `examples` and `tests`. From there run `python -m skylog examples/night.csv` with Python 3.10 or later. Use your usual Python launcher if its name differs. You should get three observations totalling 75 minutes.

A **module** here is a Python source file. A **package** groups modules under a common name. This project uses a regular package. Python normally searches the current directory first when [running a module](https://docs.python.org/3.10/using/cmdline.html#cmdoption-m) this way. Work in the trusted project directory. A local file named `json.py` could hide the standard library module.

| File inside the package | Responsibility |
| --- | --- |
| `__init__.py` | Initialise the package. Here it contains only a description. |
| `model.py` | Define `Observation`, `LogError` and `parse_row`. |
| `reader.py` | Open the CSV and yield validated records with `observations`. |
| `report.py` | Consume the records with `summarise` and return the report dictionary. |
| `__main__.py` | Connect the argument parser, reader, report and output destination. |

For this invocation, Python first initialises the package and then runs its `__main__.py` as the main module. In `from .reader import observations` the dot means the current package, so the function comes from `skylog.reader`. Running `python skylog/__main__.py` directly loses the package context needed by that import. If Python cannot find the package, check the working directory before editing any imports.

Compare `from skylog.report import summarise` in a Python session. Importing the report module makes the function available without starting the command. This separation lets a test supply records directly. Keep argument parsing and printing out of the modules that compute the answer. In the entry point, `if __name__ == "__main__":` guards the call that starts the command. If you import the entry module by its qualified name `skylog.__main__`, the definitions are loaded but this guard is false.

## Follow the arguments {#arguments}

Consider `python -m skylog examples/night.csv --output "club report.json"`. Use a fresh output name for practice as the command can replace that file. The shell groups the quoted name into one argument. The program receives the input path, the option name and the output path. The quotes used for grouping are gone.

The [`argparse` module](https://docs.python.org/3.10/library/argparse.html) builds the parser for this command-line interface (CLI). Our parser requires the positional input. The call `parser.parse_args(argv)` returns an object whose attributes hold the parsed values. The named option `--output` takes one value when supplied. The conversion `type=Path` constructs a path without opening or validating a file. Relative paths start at the working directory. Without the option, `args.output` is `None`. In the project, `main(argv=None)` lets the parser take arguments from the command line. Passing a list instead lets us try both routes without launching another process.

::: example Where does the request stop? nocheck
Try `python -m skylog --output`. There is no value after the option. The parser reports a usage error and exits with status 2 before the reader runs. Now compare `python -m skylog examples/missing.csv` in a fresh project. This time the parser succeeds. The attempt to open the missing file fails when the reader starts. The same exit status can therefore have two different explanations. Read the diagnostic before changing the CSV.
:::

The next experiment takes the dictionary from [Module 4](module_04_EN.html) as its starting point. To share the result with another program, we serialise it as JSON, a text format. The dictionary becomes an object with string keys and the list becomes an array. The order of the entries within that array matters.

::: compute Predict the destination before opening a file
```python
import argparse
import json
from pathlib import Path

def arguments(argv):
    parser = argparse.ArgumentParser(prog="skylog")
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path)
    return parser.parse_args(argv)

def encode(report):
    text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    return text.encode("utf-8")

report = {
    "observations": 3, "minutes": 75,
    "stations": [
        {"station": "Ridge, West", "observations": 1, "minutes": 30},
        {"station": "西湖", "observations": 2, "minutes": 45},
    ],
}
data = encode(report)
assert data.endswith(b"\n") and "西湖".encode("utf-8") in data
assert json.loads(data.decode("utf-8")) == report

for extra in ([], ["--output", "club report.json"]):
    args = arguments(["night.csv", *extra])
    destination = args.output.name if args.output is not None else "stdout"
    print(args.input.name, "->", destination)
    print("total minutes", json.loads(data)["minutes"])
print("西湖", len("西湖"), len("西湖".encode("utf-8")))
```
```output
night.csv -> stdout
total minutes 75
night.csv -> club report.json
total minutes 75
西湖 2 6
```
The function `encode` turns the dictionary into the bytes a caller will receive. The list expansion `*extra` inserts either zero or two arguments. Passing the filename as a single list element keeps the space. The experiment prints our predictions and opens no files. The real command sends only the report to its destination.

The last line counts two Unicode code points and six UTF-8 bytes. [`json.dumps`](https://docs.python.org/3.10/library/json.html#json.dumps) returns text. The setting `ensure_ascii=False` preserves the two characters in the JSON text. Encoding that text produces bytes. The final newline makes successive terminal output easier to read. Decoding and parsing recover the dictionary. That round trip alone would also pass with escaped characters, so we check for the original bytes separately.
:::

## Read all three results {#streams}

A caller can inspect the process exit status, standard output (`stdout`) and standard error (`stderr`). These are separate channels even when a terminal displays both streams together. Skylog uses the following contract for report requests.

| Outcome | Status | Standard output | Standard error |
| --- | --- | --- | --- |
| Report to terminal or pipe | 0 | One JSON document with a final newline | Empty |
| Report saved with `--output` | 0 | Empty | Empty |
| Invalid arguments, invalid input or an expected file error | 2 | Empty | Diagnostic |

The help request `python -m skylog --help` is a separate operation. It displays usage information and exits successfully without reading a log.

The entry point evaluates `summarise(observations(args.input))` before writing. In `examples/bad.csv` the final duration is `2O` with the letter O. The first two observations contribute 55 minutes, but there is no valid report for the whole file. Iterating in the summariser triggers the error. The command catches `LogError`, `UnicodeError` and `OSError` around the operation and sends an explanation to `sys.stderr`. Argument syntax errors are handled by the parser itself.

On success without an output file, `sys.stdout.buffer.write(data)` sends the encoded bytes to the command's binary output stream. The final `raise SystemExit(main())` turns the returned integer into the process status. Calling the function and ignoring its return value could make a rejected file look successful. In [Module 6](module_06_EN.html) we inspect these results from a second Python process.

::: widget name=command
Choose a file and an output option. The wrapped lines show one command. Assume a fresh project folder with a writable destination. Try the bad file with a missing option value, then supply the value. The status stays the same. What changed about the diagnosis?
:::

## Exercises {#exercises}

:::: exercise Count the arguments {#ex-5-1} ★
For an input called `night one.csv` and an output called `night one.json`, what list should you pass to `arguments`?
::: solution nocheck
Use `["night one.csv", "--output", "night one.json"]`. Each filename occupies one element. The interpreter and module name are already accounted for when the parser runs.
:::
::::

:::: exercise A misleading success {#ex-5-2} ★★
A colleague prints a progress message before the JSON on standard output. The command returns 0. How could this break a caller, and where should the message go?
::: solution nocheck
A caller parsing the whole stream as one document encounters non-JSON text before the opening brace. Suppress the progress message for normal runs. If the interface later adds a verbose mode, specify diagnostics on standard error for that mode and leave the report stream unchanged.
:::
::::

:::: exercise A late exception {#ex-5-3} ★★★
A rewrite catches errors only while evaluating `items = observations(path)`. It calls `summarise(items)` after the handler. What happens with the bad sample? Propose a repair.
::: solution nocheck
Calling the generator function creates an iterator. Reading starts when the summariser asks for records, so the last row can raise an exception outside the handler. Move consumption into the protected region. Emit the report only once consumption succeeds. Catch the expected errors at the command boundary so unexpected defects remain visible.
:::
::::

## Check yourself {#quiz}

```quiz
? Which command preserves the package context from the project root?
- [ ] `python skylog/__main__.py`
- [x] `python -m skylog examples/night.csv`
- [ ] `python skylog/report.py`
> The module launcher locates the package and runs its entry point with relative imports available.

? What does the path conversion in the parser establish?
- [x] The argument has been converted to a path object.
- [ ] The file contains a valid CSV header.
- [ ] The path is writable.
> Constructing a path does not open the file or inspect its contents.

? A successful run with an output filename leaves both streams empty. What should a caller inspect next?
- [ ] The first line of standard error
- [ ] A second JSON copy on standard output
- [x] The selected file
> The option routes the single document to that file.
```
