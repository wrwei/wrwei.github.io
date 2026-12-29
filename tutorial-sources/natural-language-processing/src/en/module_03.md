---
title: Does the visitor want a map or opening times?
part: 2
minutes: 55
needs: Counts, conditional probability and Python loops
lead: The question “Where is Open Lawn?” seems easy. A classifier counts one clue for directions and one for opening times. Reconstruct the tie from eight training messages.
goals:
  - Define a vocabulary of cues for two languages
  - Estimate a multinomial naive Bayes classifier from counts
  - Explain a tie by examining the context discarded by the features
---

## What may the classifier observe? {#features}

Classify a whole question as `LOC` or `HRS`. We deliberately limit the input to six cues. For English take runs of ASCII letters a through z after case folding and keep only the four words in the table. For Chinese match either of two fixed sequences wherever they occur. This small scanner suits these examples. It would miss many ordinary questions. It works on a comparison copy and produces counts, so it need not provide the [raw offsets](module_01_EN.html#span) required for highlighting.

The eight messages in the lab were labelled by a clerk. Each contributes one cue occurrence. We count a repeated cue again when one appears. These counts discard word order and all text outside the vocabulary. The classifier cannot see which words belong to a name.

| Intent | where | map | 在哪 | hours | open | 几点 |
| --- | --- | --- | --- | --- | --- | --- |
| LOC | 1 | 1 | 2 | 0 | 0 | 0 |
| HRS | 0 | 0 | 0 | 1 | 1 | 2 |

## Smooth occurrences, count messages for priors {#fit}

In [multinomial naive Bayes](https://scikit-learn.org/stable/modules/naive_bayes.html#multinomial-naive-bayes), model the retained cues as independent draws from one distribution per class, given the class and cue count. We use no class-specific length model. The prior $\pi_c$ is the fraction of training **messages** in class $c$, here $1/2$ for each. For each cue $t$, let $n_{ct}$ count its occurrences in this class and $N_c$ the total number of **occurrences** in this class.

A zero count for `open` under directions would make the entire likelihood zero for every directions question containing that word. Apply **add-one smoothing** over the fixed vocabulary of size $V$. The estimated cue probability is $\theta_{ct}=(n_{ct}+1)/(N_c+V)$. Both denominators are ten. The six numerators for directions are 2, 2, 3, 1, 1 and 1, which add to ten.

## Compare class scores {#predict}

For a sequence of observed cues, start with $\pi_c$ and multiply by the corresponding $\theta_{ct}$ once per occurrence. Any multinomial coefficient for the same bag of counts would cancel in a comparison between classes. With `在哪` alone the two scores are 0.15 and 0.05. Dividing the first by their sum gives $3/4$ under the model. This is a prediction based on very little data. Its calibration has not been tested.

::: compute Train the cue model and inspect three decisions
```python
from collections import Counter
from fractions import Fraction as F
import re

train = {
    "LOC": ["Where is Tea Garden?", "Map to Pine Hall", "茶园在哪", "松厅在哪"],
    "HRS": ["Tea Garden hours?", "Is Pine Hall open?", "茶园几点开门", "松厅几点关门"],
}
vocab = {"where", "map", "在哪", "hours", "open", "几点"}

def cues(text):
    return [t for t in re.findall("[a-z]+|在哪|几点", text.casefold())
            if t in vocab]

counts = {c: Counter(t for s in rows for t in cues(s))
          for c, rows in train.items()}
n = sum(len(rows) for rows in train.values())

def score(c, features):
    value = F(len(train[c]), n)
    row = counts[c]
    for t in features:
        value *= F(row[t]+1, row.total()+len(vocab))
    return value

for text in ["茶园门口在哪", "Where is Open Lawn?", "Tea Garden?"]:
    features = cues(text)
    a, b = (score(c, features) for c in ("LOC", "HRS"))
    choice = "review" if a == b else ("LOC" if a > b else "HRS")
    print(features, a, b, choice)
assert score("LOC", ["where", "open"]) == F(1, 100)
```
```output
['在哪'] 3/20 1/20 LOC
['where', 'open'] 1/100 1/100 review
[] 1/2 1/2 review
```
The final two decisions both request review for different reasons. One finds conflicting cues. The other has no recognised cue and therefore falls back to equal priors. Keeping the feature list with a development trace helps distinguish the two cases. Use log scores for long messages to avoid multiplying many small floating-point probabilities. The short lab uses exact fractions.
:::

## Design a test for a repair {#context}

The registered place `Open Lawn` contains an opening-times cue. Compare `Where is Pine Hall?` with `Where is Open Lawn?`. Only the name changes and the intended action stays the same. Hiding the name from the intent classifier could help. Now try `Is Open Lawn open?`. Removing every occurrence of `open` would lose the real question too. We need the exact name span.

## Exercises {#exercises}

:::: exercise Check one smoothed cell {#ex-3-1} ★
What is the estimated probability of `几点` under each class?
::: solution
Its counts are zero and two. Add one to each and divide by ten to get $1/10$ for directions and $3/10$ for hours.
```check
same([Rational(n+1,4+6) for n in (0,2)],[Rational(1,10),Rational(3,10)])
```
:::
::::

:::: exercise Repeat a cue {#ex-3-2} ★★
The scanner finds `where` twice and no other cues. What posterior does the model give directions?
::: solution
Each occurrence contributes a likelihood ratio of two. With equal prior odds this gives odds of four to one, or probability $4/5$. An accidental duplicate could therefore create unwarranted confidence.
```check
same(Rational(2**2,2**2+1**2),Rational(4,5))
```
:::
::::

:::: exercise Remove a training row {#ex-3-3} ★★★
Remove `松厅在哪`, keep the vocabulary fixed and refit the model. For a single `在哪`, which class wins and by what posterior?
::: solution
The scores become $(3/7)(2/9)$ and $(4/7)(1/10)$. Their ratio is $5/3$, so directions wins with probability $5/8$. Both the class prior and the cue distribution changed.
```check
same((Rational(3,7)*2/9)/(Rational(3,7)*2/9+Rational(4,7)/10),Rational(5,8))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What enters the denominator after smoothing one class?
- [x] Its total retained cue count plus the vocabulary size
- [ ] The number of characters in the current question
- [ ] Only the number of distinct cues seen in that class
> Every possible cue receives one extra count.

? Which information does this representation discard?
- [ ] The count of each recognised cue
- [ ] Whether any cue was found
- [x] The order of cues
> Multiplication of the same factors gives the same score in any order.

? Why does the English lawn question about directions produce a tie?
- [ ] No cue is recognised.
- [x] A name carries a cue for the other class.
- [ ] All document counts are zero.
> The two likelihood ratios cancel for equal priors.
```
