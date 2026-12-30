## Check the interpreter and run a file {#setup}

Use a text editor, a terminal and Python 3.11 or later for this primer. The terminal is where you issue commands. The Python interpreter reads the code in a `.py` file. If you see the Python prompt `>>>`, enter `exit()` to return to the terminal before typing a command such as `python orientation.py`.

If you need Python, see the official [downloads and installation information](https://www.python.org/downloads/). This script and Modules 01–08 use only the standard library. If you are also preparing for Module 09, check the [NumPy setup guide](numpy_primer_EN.html#setup) first. The numerical labs use a specific combination of Python and NumPy versions.

Save [orientation.py](labs/primer/orientation.py) in a folder for this lesson. If your browser displays the code, use the download link in the [lab](#lab1). The NumPy lesson has a different script with the same filename. Open a terminal in the folder you chose. The first command checks the interpreter version and the second runs the file.

**Windows PowerShell**

```powershell
py --version
py orientation.py
```

If your installation provides `python` instead of `py`, use `python --version` and `python orientation.py`.

**macOS or Linux**

```bash
python3 --version
python3 orientation.py
```

If the version check works but Python cannot open the file, check the current folder and its contents. Use `Get-Location` and `Get-ChildItem` in PowerShell, or `pwd` and `ls` on macOS or Linux. Check the exact filename, including any extra extension such as `orientation.py.txt`. The script should finish with a line starting with `Caught`. You will explain that line [at the end](#errors).

## Assignments, expressions and comparisons {#notation}

`x = 3` binds the name `x` to the integer three. Evaluating `x + 1` gives four and leaves `x` unchanged. To update the name, write `x = x + 1`. Python computes the right side using the old value, then assigns the result. Now `x == 3` and `x < 0` both give the Boolean value `False`. An `if` statement runs its indented block when its condition is true.

Write powers as `x ** 2`. For integers, `x ^ 2` performs [bitwise exclusive OR](https://docs.python.org/3.11/reference/expressions.html#binary-bitwise-operations). For instance, three and two have binary representations `11` and `10`. Only the last bits differ, so `3^2` gives one. Squaring with `3**2` gives nine.

::: check
Predict `-3**2` and `(-3)**2`. Which one squares a negative number?
:::
::: answer
In `-3**2` the power is evaluated first, giving `-(3**2)` or minus nine. The parentheses in `(-3)**2` make minus three the base, so the result is nine.
:::

A list stores values in order. After `values = [0, 1, 2]`, the first entry is `values[0]`. A `for` loop runs its indented body once for each item. In the lab, `enumerate(values)` supplies both an index starting at zero and the value at that index. These happen to coincide in this list. Try changing the first entry to see which one changes.

The [range function](https://docs.python.org/3/tutorial/controlflow.html#the-range-function) leaves out the stop value. Iterating over `range(4)` gives `0, 1, 2, 3`. Iterating over `range(1, 5)` gives `1, 2, 3, 4`. The function `sum` adds the values it receives.

Use four spaces for each level of indentation. In the script, the `print` inside the loop runs three times. Each of the next two `print` calls runs once after the loop. Indenting both lines by four spaces would move both into the loop and repeat them on every iteration.

## Functions, return values and imports {#functions}

The line `def square(x):` starts a function definition. Its indented `return x * x` gives the result to the caller. In `square(-3)` the local name `x` receives minus three and the call returns nine. Printing a value displays it. A function that reaches the end without a `return` gives the caller `None`.

::: worked title="Trace one line of output"
In `f"square={square(value)}"` the leading `f` tells Python to evaluate the expression in braces and insert its result into the text. When `value` is two, the call returns four, so this part of the line reads `square=4`. The outer `print` displays the completed line.
:::

Later scripts use `import math` to load the standard library's mathematical functions. By default `math.log(x)` computes the natural logarithm. For a real logarithm, check that the input is positive before calling the function.

An [assertion](https://docs.python.org/3.11/reference/simple_stmts.html#the-assert-statement) such as `assert square(-3) == 9` checks one prediction. A false condition raises `AssertionError` in a normal run. CPython skips assertions when run with `-O`, so leave optimisation off for these exercises. Use explicit checks for invalid input. Passing a few examples cannot prove a formula for all inputs.

## Run the orientation script {#lab1}

Predict the three lines printed by the loop, then the sum and the two operations on three and two. Compare your predictions with the captured output. For the exercises, edit a copy and save it before each run.

{{LAB:lab1}}

::: exercise #e1 level=1 kind=calculation minutes=3
Set `values = [-2, 0, 3]`. Predict each index, value and square. Does `sum(range(4))` change?
:::
::: solution
The triples are `(0, -2, 4)`, `(1, 0, 0)` and `(2, 3, 9)`. The index counts positions. The square uses the value. The sum is still six because its input comes from `range(4)`, independently of the list.
:::

::: exercise #e2 level=2 kind=coding minutes=4
Calculate $1+2+3+4$ with `sum` and `range`. Why does `sum(range(1, 4))` give the same result as the original sum? Add a check to your copy.
:::
::: solution
The first attempt omits four. Adding zero to the front of `1, 2, 3` leaves their sum unchanged, which explains the match. Use `assert sum(range(1, 5)) == 10` to include four. A successful assertion prints nothing.
:::

## Read errors and choose the next step {#errors}

For an unhandled exception in this script, read the exception type near the end of the [traceback](https://docs.python.org/3.11/tutorial/errors.html). Look just above it for the filename, line number and expression. A `NameError` often points to a misspelt or undefined name. A `SyntaxError` points to a problem in the code's structure. Check the preceding line too, especially for a missing closing bracket.

Inside a `try` block the script deliberately evaluates `1 / 0`. The matching `except ZeroDivisionError as error:` catches the exception. Here `type(error).__name__` gives the type name and `error` supplies the message when formatted. The script prints both and finishes. In a real calculation, decide whether to reject the input or correct the formula. Catching the exception does not give the quotient a value.

::: exercise #e3 level=3 kind=coding minutes=5
Append `assert square(3) == 6` on a new, unindented line. Run the copy. Which error stops it? Find the line in the traceback and repair the check. Then replace just the function's `return x * x` with `print(x * x)`. Why does an earlier check now fail?
:::
::: solution
The appended check raises `AssertionError` because the square is nine. Correct it to `assert square(3) == 9`. After the second edit the function displays nine for minus three but returns `None`, so `assert square(-3) == 9` fails first. Restore `return x * x` and run again.
:::

You are ready for [Module 01](module_01_EN.html) when you can run the file, predict what a loop will print and explain why one exception was caught while another stopped execution. The [Python tutorial](https://docs.python.org/3/tutorial/) is available for reference.

To prepare for a programming project, open [Computer Science Fundamentals](../cs/index.html) and review lists, dictionaries and functions in [Module 3](../cs/module_03_EN.html). Then try [Practical Python](../practical-python/index.html), where you turn a CSV observation log into a report and test the command that produces it.
