## Four predictions from six beats {#start}

A rhythm recorder uses token 0 for a tap and token 1 for a rest. The two recordings are `[0, 1, 1]` and `[1, 0, 0]`. At each beat with a successor, predict the next token **in that recording**. A colleague reports two probabilities for the first prediction. Each lies between zero and one. Their sum is $25/24$. How did a perfectly legal array division produce that result?

This hour of practice is optional. Start with the [NumPy primer](numpy_primer_EN.html#arrays) and [matrix products](module_10_EN.html#s2). Use the [primer environment](numpy_primer_EN.html#setup) with assertions enabled. Save both scripts in the folder that contains `.venv-math`. Run `.venv-math/bin/python windows.py` on macOS or Linux, or `.\.venv-math\Scripts\python.exe windows.py` in Windows PowerShell. For the second lab replace `windows.py` with `scores.py`. The scripts run independently and need no training data or model download.

Write $B=2$ for recordings per batch, $T=2$ for prediction positions per recording and $V=2$ for possible tokens. Indices start at zero. The equal sizes are deliberate. A calculation can mix up all three axes and still give shape `(2, 2, 2)`.

| Recording $b$ | Position $t$ | Current token `X[b, t]` | Target `Y[b, t]` |
|---|---|---|---|
| 0 | 0 | 0 | 1 |
| 0 | 1 | 1 | 1 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 0 |

We use the current token alone to make each prediction. This tiny model cannot distinguish the two tap inputs, even though their targets differ. It lets us isolate the array operations that also occur in a model with memory.

## Make two windows on the same data {#views}

Put the recordings in a numeric array `rows` of shape `(2, 3)`. In `rows[:, :-1]` the first colon keeps both recordings. The second slice stops just before the last column. In `rows[:, 1:]` it starts at column 1 and runs to the end. These give the input `X` and target `Y`. A recording with $T+1$ tokens supplies $T$ aligned pairs. Flattening both recordings before shifting would introduce a fifth pair across their boundary.

A NumPy **view** is an array that refers to existing storage. Both basic slices above are views. Their common column is easy to miss. The expressions `X[0, 1]` and `Y[0, 0]` both read `rows[0, 1]`. A write through either view changes what the other reads. To edit the inputs independently, first make a separate numeric array with `X.copy()`. Assigning another name to the view still shares it.

::: check
Which expression keeps a column axis, `rows[:, 1]` or `rows[:, 1:2]`? Would keeping that axis protect the original values against an edit?
:::
::: answer
The integer selects one column and removes the axis, yielding `(2,)`. The slice retains it with length one, yielding `(2, 1)`. Both results here are views. The number of axes tells you little about shared storage.
:::

Next give each token a list of $D=3$ features. The two rows of `E` are `[1, 0, 2]` and `[0, 1, 1]`. The integer array in `x = E[X]` selects a whole feature row at each input position. Its two axes replace the token axis of the table, leaving the feature axis. The result has shape `(2, 2, 3)`. This **advanced indexing** read makes a copy. A change to a retrieved vector leaves the table intact. In contrast, an assignment directly to `E[X]` writes into the table. See NumPy's [copies and views](https://numpy.org/doc/1.26/user/basics.copies.html).

## Lab 1 · Which updates survive? {#lab1}

Predict the effect of changing the second input of recording 0. The script does this on a trial copy. It uses [`np.shares_memory`](https://numpy.org/doc/1.26/reference/generated/numpy.shares_memory.html) to check for overlapping elements. Then it counts how often each input token occurs.

{{LAB:lab1}}

The two input tokens each occur twice. Why does `buffered[X] += 1` leave each counter at one? The indexed read gathers four zeros. The addition produces four ones. Writing those back to two destinations writes one repeatedly. [`np.add.at`](https://numpy.org/doc/1.26/reference/generated/numpy.ufunc.at.html) instead applies each addition to the destination as it goes. It counts all four contributions. A shared embedding table likewise needs contributions from **every** occurrence of a token.

## Keep one denominator per position {#keepdims}

A matrix `U` turns each feature row into two scores, or **logits**. Its columns correspond to the two possible next tokens. The [matrix product](https://numpy.org/doc/1.26/reference/generated/numpy.matmul.html) `x @ U` takes each length-three feature row and computes its dot product with each column. The batch and time axes stay in place. The last axis changes from features to possible outcomes.

$$
U=\begin{bmatrix}\ln 2&0\\0&\ln 3\\0&0\end{bmatrix}.
$$

If you store one scoring vector **per row**, as in [Foundation Models, Module 3](../llm/module_03_EN.html#vocab), the table has shape $(V,D)$. Our input vectors multiply from the left, so we store those scoring vectors **as columns** of a matrix of shape $(D,V)$. Both layouts need $DV$ numbers.

Turn scores into probabilities by exponentiating them and dividing by their sum. For numerical stability, first subtract the largest score at that position. This scales every exponential there by the same positive factor, which cancels in the quotient. Our scores are finite. The largest shifted score is zero, so one weight is exactly one.

| Current token | Logits | Shifted exponential weights `w` | Sum | Probabilities |
|---|---|---|---|---|
| 0 | $(\ln 2,0)$ | $(1,1/2)$ | $3/2$ | $(2/3,1/3)$ |
| 1 | $(0,\ln 3)$ | $(1/3,1)$ | $4/3$ | $(1/4,3/4)$ |

Use `axis=-1` for the last axis. In `den = w.sum(axis=-1, keepdims=True)` the [reduction](https://numpy.org/doc/1.26/reference/generated/numpy.sum.html) leaves that axis at length one. Now `w / den` uses the same denominator `den[b, t, 0]` for both outcomes at position $(b,t)$. The maximum needs the same care.

::: worked title="Where the extra probability came from"
Dropping the last axis gives `w.sum(axis=-1)` with shape `(2, 2)`. Broadcasting lines these two axes up with the final two of `w`. The array of sums is
$$
\begin{bmatrix}3/2&4/3\\4/3&3/2\end{bmatrix}.
$$
At index $(b,t,v)$ this division uses the sum at $(t,v)$ where we wanted the sum at $(b,t)$. The recording index drops out. At $(0,0)$ the two weights get **different** denominators. The result is $(1/(3/2),(1/2)/(4/3))=(2/3,3/8)$. Their sum is $25/24$. Check both shape and a property of the values, here that each probability row sums to one.
:::

## Trace the two divisors {#trace}

Keep `t=0`. If you change `b` from 0 to 1, which cells will supply the divisors? Predict first, then try it. Set `keepdims=True` and repeat. Why does the result keep the same shape?

::: widget name=batch-denominators
Each cell shows a sum from `den`. Its label lists the outcomes `v` that use it in the selected prediction. The fractions give the exact values for this example.
:::

With the last axis dropped, `den[t, v]` still reads from the first row of sums when `t=0`, even in recording 1. The weights change to $(1/3, 1)$, so the quotients sum to $2/9 + 3/4 = 35/36$. Keeping the axis lets both outcomes use `den[b, t, 0]`. For recording 1 at this position that gives $1/4 + 3/4 = 1$. Both divisions produce shape `(2, 2, 2)` because all three axes of the weights happen to have the same length.

## Select one target per prediction {#targets}

For each pair $(b,t)$ we need `p[b, t, Y[b, t]]`. For example, at $(1,0)$ the input is 1 and the target is 0. Read the first probability of the second row in the table. It is $1/4$. Doing this for all positions gives
$$
\begin{bmatrix}1/3&3/4\\1/4&2/3\end{bmatrix}.
$$

There are two useful ways to express the selection.

- `np.take_along_axis(p, Y[..., None], axis=-1)` picks along the outcome axis. The ellipsis stands for the existing axes and `None` inserts a length-one axis. The index array and the result both have shape `(2, 2, 1)`. Store the result in `target` and use `target[..., 0]` to remove just the last axis. See [selection along an axis](https://numpy.org/doc/1.26/reference/generated/numpy.take_along_axis.html).
- In `p[b, t, Y]` use `b = np.arange(B)[:, None]` and `t = np.arange(T)[None, :]`. These count from zero down a column and across a row. NumPy [broadcasts the integer index arrays together](https://numpy.org/doc/1.26/user/basics.indexing.html), forming one triple of indices per target. The result has shape `(2, 2)`. With only `p[Y]` you would index the recording axis and retrieve whole tables.

## Read the sum inside einsum {#einsum}

What happens when several predictions use the same matrix? Each position contributes to the gradient of each weight. To practise the array calculation, form `dl` by copying the probabilities, subtracting one at each target and dividing by the number of predictions. In the script `np.put_along_axis` writes the adjusted target values back into the copy. For outcome 0 we obtain

$$
\mathrm{dl}_{:,:,0}=\frac14
\begin{bmatrix}
2/3&1/4\\
-3/4&-1/3
\end{bmatrix}.
$$

**Why subtract one?** At a single position write $z_v$ for the logit of outcome $v$ and $y$ for the observed target. The negative natural logarithm of the target probability is

$$
-\ln p_y=\ln\!\left(\sum_j e^{z_j}\right)-z_y.
$$

Differentiating the first term with respect to $z_v$ gives $e^{z_v}/\sum_j e^{z_j}=p_v$. The second term contributes $-1$ when $v=y$ and zero otherwise. Taking the mean over $BT$ positions divides each derivative by $BT$. Each row of `dl` must therefore sum to zero. See [AI Module 2 on backpropagation](../ai/module_02_EN.html#s3). For the array exercise you can take the four numbers above as given.

Read `np.einsum("btd,btv->dv", x, dl)` as an instruction to pair matching batch and time indices. In this [explicit notation](https://numpy.org/doc/1.26/reference/generated/numpy.einsum.html), the output keeps feature $d$ and outcome $v$, in that order. Sum over the omitted labels $b,t$. One result entry is

$$
G_{dv}=\sum_{b=0}^{B-1}\sum_{t=0}^{T-1}x_{btd}\,\mathrm{dl}_{btv}.
$$

::: worked title="Check one weight that started at zero"
Read the third feature at all four positions in recording order. Its values are $2,1,1,2$. Pair those values with the four entries above.
$$
G_{2,0}=\frac{2(2/3)+1(1/4)+1(-3/4)+2(-1/3)}4=\frac1{24}.
$$
The last row of the starting matrix is zero, so this feature has no effect on the current scores. Its nonzero contribution to the gradient tells us that changing the weight can affect the loss.
:::

## Lab 2 · Check the result two ways {#lab2}

Predict both first-row sums and the shape of the shared matrix before running the script.

{{LAB:lab2}}

The second calculation uses `np.outer` at each position. It multiplies each of three features by each of two score derivatives to make a small table. Adding the four tables checks the contraction independently of the index string. A separate check multiplies the gradient by 24 and compares it with a table of small integers. The tolerance of $10^{-12}$ allows for rounding in this small double-precision example.

## Exercises with solutions {#exercises}

::: exercise #e1 level=1 kind=calculation minutes=4
Suppose `rows` has shape `(5, 7)`. Give the two window shapes. If you edit `X[3, 4]` through the original view, which element of `Y` sees the edit?
:::
::: solution
Each window has shape `(5, 6)`. The edit reaches `rows[3, 4]`. The target window starts one column later, so `Y[3, 3]` sees the change. A copy of the input window made before editing would let you edit that copy independently.
:::

::: exercise #e2 level=2 kind=conceptual minutes=5
Now let `p.shape` be `(1, 5, 3)`. Give the shape of a sum over outcomes with and without the reduced axis retained. Can the shorter shape divide the original array elementwise? What can go wrong with `target.squeeze()` after selecting one outcome per position?
:::
::: solution
The shapes are `(1, 5, 1)` and `(1, 5)`. The trailing lengths 5 and 3 prevent the second shape from broadcasting against the original. The selected values have shape `(1, 5, 1)`. Squeezing all length-one axes loses the batch axis too. Use `target[..., 0]` to get `(1, 5)`.
:::

::: exercise #e3 level=3 kind=coding minutes=7
Keep one matrix per recording by changing only the output labels of the contraction. Predict the two contributions to entry $(2,0)$ before combining them. Keep the original scaling by four.
:::
::: solution
Use `np.einsum("btd,btv->bdv", x, dl)` with shape `(2, 3, 2)`. Only time is summed away. The first recording gives $(4/3+1/4)/4=19/48$ and the second $(-3/4-2/3)/4=-17/48$. Adding along axis 0 gives $2/48=1/24$. Averaging again would count the normalisation twice.
:::

## Check yourself {#quiz}

```quiz
? Which operation reads independent feature rows from the table?
- [ ] `E[:]`
- [x] `E[X]`
- [ ] `E[:, :2]`
> The integer array triggers advanced indexing. Both basic slices share data with the table.

? Why does division still run when the denominator loses an axis in this example?
- [x] The three lengths happen to match.
- [ ] A sum keeps every axis by default.
- [ ] Broadcasting aligns the first axes first.
> The last two lengths match by accident. Broadcasting checks lengths without knowing what the axes represent.

? Which labels disappear in `btd,btv->dv`?
- [ ] `d` and `v`
- [ ] `b` and `d`
- [x] `b` and `t`
> The output specifies exactly which axes remain. Each entry sums all batch and position contributions for a fixed feature and outcome.
```

## Where these operations reappear {#summary}

In [AI Module 1, Lab 1](../ai/module_01_EN.html#lab1), replacing `Xbad = X.copy()` with `Xbad = X` would let the in-place column edits change the original data. In [Foundation Models, Module 5](../llm/module_05_EN.html#training), separate calls to `np.stack` give the inputs and targets their own storage. The [mixture experiment in Module 9](../llm/module_09_EN.html#mixtures) instead slices both windows from one batch. It reads both without modifying either. Its forward pass returns log probabilities, so `np.exp(logp)` supplies the probabilities used to construct `dl`.

::: check
Module 9 trains on all 16 prediction positions in each window. For evaluation it selects target log probabilities, then uses `[:, 8:]`. If the selected array has shape `(5, 16, 1)`, which axis is shortened? How many predictions enter the mean?
:::
::: answer
The slice keeps every recording or sequence, then positions 8 through 15 along the time axis. The final singleton axis stays in place. The shape becomes `(5, 8, 1)`, giving $5\times8=40$ predictions in the mean. Earlier positions still supply context.
:::
