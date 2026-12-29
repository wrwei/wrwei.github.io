---
title: Why does the roof come first?
part: 2
minutes: 45
needs: Modules 1–2, logarithms and vector length
lead: Turn each description into a point. A recording of rain on a roof wins the first ranking. Work out which choices gave it that advantage.
goals:
  - Distinguish term frequency from document frequency
  - Compute TF–IDF and normalise a vector
  - Diagnose a surprising cosine score
---

## How much does one occurrence tell us? {#weights}

Take a coordinate for every term in the index. In B, the term frequency of `rain` is three. In the collection it occurs six times across **four** documents. Use the last count for document frequency. If a term occurs everywhere, learning that a document contains it does little to narrow the search.

For an indexed term $t$ choose inverse document frequency $i_t=\ln(N/\mathrm{df}_t)$, with $N=6$. Multiply by the raw count to get the TF–IDF coordinate $v_{d,t}=f_{d,t}i_t$. Use the same rule for the query. In the query both terms have weight $a=\ln(6/4)$, whereas `roof` alone has weight $c=\ln 6$ in B. Other weighting conventions give other rankings.

## Divide by both lengths {#angle}

The [vector space approach (Stanford lecture, PDF)](https://web.stanford.edu/class/cs276/19handouts/lecture6-tfidf-1per.pdf) compares directions. For nonzero vectors use $\cos(q,d)=(q\cdot d)/(\lVert q\rVert_2\lVert d\rVert_2)$. The numerator only receives contributions from shared terms. The denominator includes **every** weighted coordinate. Review [Linear Algebra](../linear-algebra/index.html) for dot products.

B contributes $3a^2$ to the dot product. Its two other terms each occur in just one document, so its score is $3a^2/(\sqrt{2}a\sqrt{9a^2+2c^2})$. A contributes $2a^2$ with two equally rare extra terms. Neither calculation asks whether both query terms occur.

::: compute Rank all six recordings
```python
from collections import Counter
from math import log, sqrt

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
df = Counter(t for s in docs.values() for t in set(s.split()))
idf = {t: log(len(docs)/n) for t, n in df.items()}

def vector(s):
    return {t: n*idf[t] for t, n in Counter(s.split()).items() if t in idf}

def norm(v):
    return sqrt(sum(x*x for x in v.values()))

def cosine(u, v):
    scale = norm(u)*norm(v)
    if not scale:
        return None
    return sum(x*v.get(t, 0) for t, x in u.items())/scale

q = vector("rain owl")
if not norm(q):
    raise ValueError("Query has zero weight. Please reformulate.")
scores = {}
for i, s in docs.items():
    value = cosine(q, vector(s))
    if value is not None:
        scores[i] = value
for i in sorted(scores, key=lambda i: (-scores[i], i)):
    print(i, round(scores[i], 4))
assert cosine(q, vector("thunder")) is None
```
```output
B 0.306
C 0.2632
A 0.2207
E 0.2207
D 0.0916
F 0.0
```
C beats A. Its extra word `in` occurs in F too, so it lengthens the vector less than `after` does in A. B wins with one term repeated. F has a genuine direction orthogonal to the query. An unknown query such as `thunder` gives the zero vector instead. We return no score in that case and would ask for a reformulation.
:::

## Test the effect of repetition {#scale}

Concatenate two copies of the same description while keeping the index weights fixed. The dot product doubles and so does the document norm. The score is unchanged. Repeating **only** a query word changes the proportions and can rotate the document towards the query. In the next module we limit how much one word can contribute.

## Exercises {#exercises}

:::: exercise Count once per document {#ex-3-1} ★
What IDF would you obtain for `rain` if you used its collection count by mistake?
::: solution
$\ln(6/6)=0$. The term would disappear even though it is absent from D and F.
```check
same(log(Rational(6,6)),0)
```
:::
::::

:::: exercise Recover C’s length {#ex-3-2} ★★
What is its squared norm?
::: solution
$2a^2+c^2+(\ln 3)^2$. The singular form of the call occurs once, and the preposition occurs in two documents.
```check
same(sum(log(Rational(6,n))**2 for n in [4,1,2,4]),2*log(Rational(3,2))**2+log(6)**2+log(3)**2)
```
:::
::::

:::: exercise Restrict the coordinates {#ex-3-3} ★★★
Discard every nonquery coordinate before normalising. How do A and B compare now?
::: solution
A points exactly along the query and scores one. B has only the first coordinate and scores $1/\sqrt{2}$. Changing the dimensions used for length changed the winner.
```check
same([(x+y)/(sqrt(2)*sqrt(x*x+y*y)) for x,y in [(1,1),(3,0)]],[1,1/sqrt(2)])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which count appears in IDF for owl?
- [x] 4
- [ ] 1
- [ ] 6
> A, C, D and E contain the word.

? What can increase a document norm without changing its dot product with this query?
- [ ] Permuting the words
- [ ] Removing a zero coordinate
- [x] An extra positive coordinate outside the query
> The added coordinate contributes its square to the squared length.

? What is the cosine for a zero query vector?
- [ ] 0
- [x] Undefined
- [ ] 1
> The denominator vanishes.
```
