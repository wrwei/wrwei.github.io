---
title: From notation to syntax trees
part: 1
minutes: 45
needs: Functions, trees, induction and recursive Python functions
lead: A calculator gives 5 for 9 − 3 − 1. Another gives 7. Work out what each calculator read before deciding whether its arithmetic is wrong.
goals:
  - Distinguish a string, a tree and a value
  - Specify a language by constructors and an evaluator by cases
  - Prove a property for every finite expression tree
---

## Three objects on the desk {#three}

The string `9 - 3 - 1` has five tokens after we discard spaces. A **grammar** gives rules for building expressions. Suppose that a numeral is an expression and that two expressions separated by a minus sign also form an expression. The last rule can split this string at either minus sign. Two different trees can thus explain the same input. We call the grammar **ambiguous**.

::: example The first subtraction nocheck
Under left association we read `(9 - 3) - 1`, giving $6-1=5$. The other tree reads `9 - (3 - 1)` and gives $9-2=7$. Declare subtraction left associative in the absence of parentheses and both calculators have an unambiguous contract. They can still use different algorithms to build the chosen tree.
:::

Concrete syntax includes punctuation. **Abstract syntax** retains the structure needed for later decisions. Parentheses have already done their job once the children are fixed. A value loses further information. Both `3 - 1` and `4 - 2` give 2. Recovering the original string from the answer is impossible in general.

## Build exactly the trees we mean {#construct}

Write $N(n)$ for a leaf carrying an integer $n$, and $S(a,b)$ for a node with two **ordered** children. Expressions form the smallest set closed under these constructors. This rules out cycles and infinite branches. Negative results are allowed even if we restrict the source numerals to nonnegative numbers.

Give the tree an integer meaning $V$ by **structural recursion**. Set $V(N(n))=n$ and $V(S(a,b))=V(a)-V(b)$. A recursive call only sees a proper subtree, so the number of nodes decreases. Every integer subtraction is defined in this model. Together these observations explain why every finite expression has a unique result.

::: compute Print the structure before the answer
```python
def inspect(tree):
    if type(tree) is int:
        return str(tree), tree, 1, 0
    a, b = tree
    left, x, leaves, nodes = inspect(a)
    right, y, other, more = inspect(b)
    return f"({left} - {right})", x-y, leaves+other, nodes+more+1

for tree in [9, ((9, 3), 1), (9, (3, 1)), ((1, 2), (4, 8))]:
    text, result, leaves, nodes = inspect(tree)
    print(text, result, leaves, nodes)
    assert leaves == nodes + 1
```
```output
9 9 1 0
((9 - 3) - 1) 5 3 2
(9 - (3 - 1)) 7 3 2
((1 - 2) - (4 - 8)) 3 4 3
```
A pair represents subtraction. Each row ends with counts of leaves and subtraction nodes. Both shapes with three leaves satisfy the same count even when they disagree on the answer.
:::

## One proof for every shape {#induction}

Let $L$ count leaves and $B$ count binary nodes. We claim $L(e)=B(e)+1$. For a leaf the counts are 1 and 0. For $S(a,b)$ assume the claim for **each** child. Then

$$

L(a)+L(b)=B(a)+1+B(b)+1=B(S(a,b))+1.

$$

These cases cover exactly the constructors. This is **structural induction**. A traversal that reads each node once visits $2B(e)+1$ nodes, counting the root. Constructing printable strings can cost more because the program may repeatedly copy the same text.

## Exercises {#exercises}

:::: exercise Reverse the operands {#ex-1-1} ★
Evaluate `(9, (1, 3))` in the Python representation.
::: solution
The right subtree has value $1-3=-2$, so the result is $9-(-2)=11$. The sign of the inner answer matters.
```check
same(9-(1-3),11)
```
:::
::::

:::: exercise When does grouping make no difference? {#ex-1-2} ★★
For integers $a,b,c$, when do $(a-b)-c$ and $a-(b-c)$ agree?
::: solution nocheck
The difference of the second result and the first is $2c$. It vanishes exactly when $c=0$. This calculation assumes mathematical integers.
:::
::::

:::: exercise Add a unary node {#ex-1-3} ★★★
Add unary negation. Does $L=B+1$ survive? Does the visit count survive?
::: solution nocheck
Negation changes neither $L$ nor $B$, so the induction adds a case that uses the child hypothesis directly. If there are $U$ unary nodes the visit count becomes $2B+1+U$.
:::
::::

## Check yourself {#quiz}

```quiz
? What makes this grammar ambiguous?
- [ ] It allows negative results.
- [x] One input has two parse trees.
- [ ] Two trees can have the same value.
> Ambiguity concerns a single input and its possible structures.

? What decreases on each recursive call?
- [x] The subtree size
- [ ] The absolute value of the result
- [ ] The largest integer
> Every child is strictly smaller in nodes.

? How many binary nodes accompany five leaves here?
- [ ] Six
- [ ] Five
- [x] Four
> Subtract one from the number of leaves.
```
