## Reading NumPy arrays before linear algebra {#start}

One vector with three coordinates can be stored in a flat array, a row or a column. Add two of these arrays and you might get three numbers or nine. By the end of this primer you should be able to predict which result you will see and check whether it answers your question.

Allow about thirty minutes before the first numerical lab in Module 09. This optional preparation is additional to the module study time. Review lists, loops, calls and running scripts in the [Python primer](python_primer_EN.html) if needed. Module 09 explains the geometry of dot products and lengths. If you already use NumPy, try the [exit check](#summary).

## Use the tested numerical environment {#setup}

Modules 01–08 use only the standard library. The numerical labs were tested on a Windows CPU with CPython 3.11.8 and NumPy 1.26.4. The commands below use Python 3.11. If you already have Python 3.12, you can replace `3.11` with `3.12` in the interpreter command. [NumPy 1.26.4 supports Python 3.9–3.12](https://github.com/numpy/numpy/releases/tag/v1.26.4), so if you use a newer Python elsewhere, select 3.11 or 3.12 for this environment.

**For downloaded labs**, save [orientation.py](labs/numpy_primer/orientation.py) and [requirements.txt](labs/requirements.txt) together in a fresh folder. This script is different from the Python primer's file of the same name. If a file opens as text, use your browser’s **Save link as** command. Check both filenames and open a terminal in that folder.

Choose the commands for your system. They create a local [virtual environment](https://docs.python.org/3.11/library/venv.html), install the required NumPy version there and run the script using the same interpreter. No activation step is needed.

**Windows PowerShell**

```powershell
py -3.11 -m venv .venv-math
.\.venv-math\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-math\Scripts\python.exe orientation.py
```

If you have no `py` launcher and `python --version` reports Python 3.11 or 3.12, use `python -m venv .venv-math` for the first command.

**macOS or Linux**

```bash
python3.11 -m venv .venv-math
.venv-math/bin/python -m pip install -r requirements.txt
.venv-math/bin/python orientation.py
```

**For a repository checkout**, run the same three commands from the repository root, replacing `requirements.txt` with `tutorial-sources/math/requirements.txt` and `orientation.py` with `tutorial-sources/math/labs/numpy_primer/orientation.py`. The root requirements file is for building the website.

The script's first output line should show `NumPy: 1.26.4`. If you see `ModuleNotFoundError` for NumPy, check that installation finished and that your terminal or editor runs the interpreter inside `.venv-math`. For later scripts saved in this folder, repeat the last command with their filename.

## Arrays, values and shapes {#arrays}

`import numpy as np` gives the package the short name `np`. Let `v = np.array([1, 2, 3], dtype=float)`. The lab calls this array `vector`. The argument `dtype=float` requests floating-point storage. For two Python lists, `+` concatenates them. For two numeric NumPy arrays, `+` adds entries whose positions correspond under the shape rules below.

| Expression | Value or meaning |
|---|---|
| `v.shape` | `(3,)`, a tuple containing the length of each axis |
| `v.ndim` | `1` axis |
| `v.size` | `3` entries in total |
| `v[None, :]` | Insert an axis at the front, making one row of shape `(1, 3)` |
| `v[:, None]` | Insert an axis at the end, making one column of shape `(3, 1)` |
| `v.T` | Reverse the order of the axes. A flat array keeps shape `(3,)` |

The comma in `(3,)` marks a one-element tuple. The number of axes, `ndim`, is distinct from the dimension of a vector space and the rank of a matrix. A table with shape `(100, 3)` has two axes, one hundred rows and three coordinates per row.

::: worked title="Which axis disappears?"
The lab's `table` has rows `[1, 2, 3]` and `[4, 5, 6]`. Axis zero indexes rows and axis one indexes columns. Indexing starts at zero. A colon selects the whole axis. So `table[1, :]` selects the second row and `table[:, 0]` selects the first column. Their shapes are `(3,)` and `(2,)` because choosing a single integer index removes that axis.

A **reduction** combines several values. Here `table.sum(axis=1)` sums across the columns, leaving the row sums `[6, 15]`. In `table.sum(axis=0)` the row axis disappears, leaving the column sums `[5, 7, 9]`. Both sets of sums total 21 because each includes every entry once.
:::

## Operators, broadcasting and a common mistake {#operations}

`v * v` multiplies corresponding entries and gives `[1, 4, 9]`. For two flat real arrays of equal length, `@` adds the pairwise products. Here the dot product `v @ v` is $1+4+9=14$. In `2 * v` the scalar multiplies every entry. [Module 10](module_10_EN.html#s2) develops matrix multiplication.

**Broadcasting** aligns shapes from the last axis backwards. Each pair of aligned lengths must be equal or include a one. A missing leading axis acts like an axis of length one. When adding arrays of shapes `(3, 1)` and `(3,)`, the second aligns like `(1, 3)`. Each entry of the column is paired with every entry of the flat array, so the result has shape `(3, 3)`.

::: worked title="When addition makes nine pairs"
In `v[:, None] + v` the first row adds one to all three entries. The rows are `[2, 3, 4]`, `[3, 4, 5]` and `[4, 5, 6]`. For one sum per original coordinate, use `v[:, None] + v[:, None]`. Both columns have shape `(3, 1)` and the result is one column containing `2, 4, 6`. Both operations are valid. Which one you need depends on which values should be paired.
:::

::: check
Can [`np.allclose`](https://numpy.org/doc/1.26/reference/generated/numpy.allclose.html) report agreement between arrays of different shapes?
:::
::: answer
Yes. `np.allclose(np.ones((3, 1)), np.ones(3))` returns `True`. Broadcasting compares nine pairs of ones. Check the expected shape first, then compare values with tolerances appropriate to their scale. [Module 29](module_29_EN.html#s1) explores floating-point error.
:::

## Run the introductory script {#lab1}

Predict the results of adding two lists, two arrays and a column to a flat array. Compare your predictions with the output captured from the script. It also checks the paired shape and the dot product. The last addition deliberately uses incompatible shapes. The script catches the resulting `ValueError` so it can explain the failure.

{{LAB:lab1}}

## Exit check and further reading {#summary}

::: exercise #e1 level=1 kind=conceptual minutes=2
Why do `(3,)`, `(1, 3)` and `(3, 1)` describe the same number of entries? Which expression turns the lab's flat `vector` into a column?
:::
::: solution
The product of the axis lengths is three in each case. The flat array has one axis, so reversing the axes with `vector.T` changes nothing. Use `vector[:, None]` to add a second axis of length one.
:::

::: exercise #e2 level=2 kind=calculation minutes=2
A table has four rows and two columns. You have an adjustment for each column. What happens if you add a flat array of shape `(2,)`? What if it has shape `(4,)`?
:::
::: solution
The two adjustments line up with the two columns and repeat for every row. The result has shape `(4, 2)`. Four adjustments would align with the last axis too. Four and two differ and neither is one, so the second addition raises `ValueError`.
:::

::: exercise #e3 level=3 kind=coding minutes=3
In a copy of the lab, append `offsets = np.array([10.0, 20.0])`. Add ten to every entry of the first row of `table` and twenty to every entry of the second. Why did the script reject the flat offsets? Predict one entry from each row before running.
:::
::: solution
The table has shape `(2, 3)`. A flat pair would have to match three columns, which is impossible. Turn it into a column of shape `(2, 1)` so that each row gets its own value. Append `print((table + offsets[:, None]).tolist())`. The rows become `[11.0, 12.0, 13.0]` and `[24.0, 25.0, 26.0]`.
:::

For more practice, see the [NumPy beginner guide](https://numpy.org/doc/1.26/user/absolute_beginners.html) and [broadcasting rules](https://numpy.org/doc/1.26/user/basics.broadcasting.html). Once you can explain both the axes and the pairings, continue to [vectors in Module 09](module_09_EN.html) or return to the [course overview](index.html).

After matrix multiplication in Module 10, try the optional [NumPy sequence lab](numpy_batches_EN.html). Find the division that runs without an error yet produces probabilities summing to more than one.
