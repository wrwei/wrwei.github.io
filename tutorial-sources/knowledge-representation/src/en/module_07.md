---
title: Project — audit the museum guide
part: 3
minutes: 85
needs: Typed joins, hold registers and countermodels from Modules 4–6
lead: The layout desk receives two entries called Dawn and no entry for Ferry. Decide which print to send, which to hold and which still needs evidence. Give the editor enough information to check every decision.
goals:
  - Produce a decision and its evidence for every print ID
  - Check supported conclusions by independently enumerating models
  - Replay changes to witnesses and the scope of a register
---

## A handover the editor can verify {#project}

Freeze snapshot V1. Use the three print IDs, four credits, three addresses and three photographs in the [two ledgers](module_04_EN.html#schema). The only recorded special feature is `b`. The noon register lists `b` and certifies coverage for all three IDs. The credits are already deduplicated. Retain the [source slips](module_01_EN.html#objects) to explain why the two Reed slips count as one credit. All records and rules describe this fictional edition.

Use three positive rules. A matching credit and northern address imply a northern tag. That tag together with a photo implies eligibility. A special feature also implies eligibility. The two index tags from Module 3 are outside the project. No other facts directly assert the northern tag or eligibility. Apply the [four editorial actions](module_05_EN.html#policy) only after collecting the positive evidence.

Before running the program, write one row per ID. List every distinct studio witness for the ordinary route and any special-feature evidence. Keep the eligibility result separate from the action. For an unknown result, supply two models that disagree. Then predict how the report changes if one northern address is withdrawn and if both are withdrawn.

## Check the result in a different way {#independent}

The report builder loops over recorded credits and looks up addresses. An independent checker tries every assignment to the three northern tags and three eligibility flags, $2^6=64$ in total. It tests each rule over the full typed domain. A print is eligible in every surviving assignment precisely when the intersection of their eligibility sets contains it. Check that at least one model survives before intersecting.

Why can the checker fix the input ledgers at their recorded rows while answering this open-world question? Any model with more credits, addresses, photographs or features remains a model after removing the extra input rows and preserving its tag and eligibility values. Those inputs occur only in positive premises, so removing them cannot create a new obligation. Conversely, keeping exactly the recorded inputs is allowed. This argument would need revisiting if a rule could infer a new input row or require one to be absent.

::: compute Compare the evidence report with all 64 assignments
```python
from itertools import product

ids = 'abc'
studios = {'reed','lark','heron','kite'}
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
addresses = {('reed','north'), ('lark','north'), ('heron','south')}
photos, features = set('abc'), {'b'}
subsets = [{x for x,bit in zip(ids,bits) if bit}
           for bits in product([0,1], repeat=len(ids))]

def model(based, north, eligible):
    for x,s in product(ids,studios):
        if (x,s) in made and (s,'north') in based and x not in north:
            return False
    for x in ids:
        if x in north and x in photos and x not in eligible:
            return False
        if x in features and x not in eligible:
            return False
    return True

def report(based, holds, covered):
    assert holds <= set(ids) and covered <= set(ids)
    assert all(s in studios and d in {'north','south'} for s,d in based)
    reasons = {x:[] for x in ids}
    for x,s in sorted(made):
        if (s,'north') in based and x in photos:
            reasons[x].append('photo+' + s)
    for x in features:
        reasons[x].append('feature')

    answers = [e for n,e in product(subsets, repeat=2) if model(based,n,e)]
    assert answers
    supported = {x for x in ids if reasons[x]}
    assert supported == set.intersection(*answers)
    rows = {}
    for x in ids:
        action = ('held' if x in holds else 'research' if x not in supported
                  else 'queue' if x in covered else 'verify')
        rows[x] = (reasons[x], action)
    queued = {x for x in ids if rows[x][1] == 'queue'}
    assert queued == (supported & covered) - holds
    return rows

holds, covered = {'b'}, set(ids)
first = report(addresses, holds, covered)
for x in ids:
    print('V1', x, *first[x])
once = addresses - {('reed','north')}
twice = once - {('lark','north')}
for version,ledger in [('V2',once), ('V3',twice)]:
    print(version, 'a', *report(ledger,holds,covered)['a'])

assert model(addresses, {'a'}, {'a','b'})
assert model(addresses, {'a','c'}, set(ids))
assert report(addresses, holds, {'b','c'})['a'][1] == 'verify'
assert report(addresses, {'a','b'}, covered)['a'][1] == 'held'
```
```output
V1 a ['photo+lark', 'photo+reed'] queue
V1 b ['feature'] held
V1 c [] research
V2 a ['photo+lark'] queue
V3 a [] research
```
Each `photo+` entry abbreviates a proof from three facts. Look up the print's credit to that studio, that studio's northern address and the print's photograph. The `feature` entry cites the curator's direct selection. A missing reason gives an empty list. The two model checks in the last block agree on all inputs yet disagree on the eligibility of `c`. The final two assertions vary coverage and exceptions independently of the ledgers.
:::

## Read the report like an editor {#handover}

At V1 send only `a`. Its two distinct studio matches share a photo, so losing that photo would break both ordinary proofs. Keep `b` on hold while preserving its feature citation. Ask for Kite's address for `c`. In the first checked model only `a` has a northern tag and exactly `a` and `b` qualify. In the second model `c` also has the tag and qualifies. The rules run in one direction, so the second model need not specify a studio witness. Adding a northern address for Kite would supply one explicitly.

V2 drops the Reed address. The Lark proof survives. V3 drops both northern addresses. Rebuilding from the remaining rows removes the last proof for `a` and sends it for research. The old V1 certificate cannot justify the new decision. Submit the three snapshots, the report, one replayed proof, the two counterexamples to a definite answer for `c` and one failing test with a repair. State the scope and time of the hold guarantee on every report.

## Exercises {#exercises}

:::: exercise Replay one proof from the slips {#ex-7-1} ★
At V2, which slip for `a` still supports an ordinary proof? How many such proofs use it?
::: solution
Slip 3 records Lark. The Lark address remains in the north, and the photo is on file. This is the only surviving ordinary proof. Slips 1 and 2 record Reed, whose address is no longer available.
```check
same([i for i,s in [(1,'reed'),(2,'reed'),(3,'lark')] if (s,'north') in {('lark','north'),('heron','south')}],[3])
```
:::
::::

:::: exercise Challenge the shared premise {#ex-7-2} ★★
Return to V1 and withdraw the photo of `a`. How many northern witnesses survive? What action follows?
::: solution
Both studio witnesses survive. Neither ordinary proof can use a photo now, and the feature belongs to `b`. Put `a` into research. The example shows why counting studio witnesses alone cannot measure resilience to every type of correction.
```check
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
north = {('reed','north'), ('lark','north'), ('heron','south')}
proofs = {(x,s) for x,s in made if (s,'north') in north}
photos, feature, holds = set('bc'), {'b'}, {'b'}
eligible = ({x for x,s in proofs} & photos) | feature
same([len({s for x,s in proofs if x=='a'}),'a' in eligible | holds],[2,False])
```
:::
::::

:::: exercise Audit the model count {#ex-7-3} ★★★
With V1 inputs held fixed, count the surviving assignments out of 64. How many of those make `c` eligible? Explain why the ratio is insufficient to estimate its chance of qualifying.
::: solution
For `a` both bits must be one. For `b` eligibility is forced and the northern bit is free. For `c` the pair of northern and eligibility bits can be 00, 01 or 11. This gives $1\cdot2\cdot3=6$ models, four with `c` eligible. The logic assigns no probability weights to those models.
```check
from itertools import product
models = []
for north_a,north_b,north_c,ea,eb,ec in product([0,1],repeat=6):
    if north_a and eb and (not north_a or ea) and (not north_b or eb) and (not north_c or ec):
        models.append(ec)
same([len(models),sum(models)],[6,4])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which report key keeps the two copies of Dawn separate?
- [ ] Title alone
- [x] Print ID
- [ ] District name alone
> The print ID survives title collisions and address updates.

? What does agreement with the model intersection check?
- [x] The set of supported eligibility conclusions under the stated rules
- [ ] The authenticity of each photograph
- [ ] The completeness of the hold register
> The model test uses only the positive rules and given inputs.

? Which change makes `a` require verification while its two ordinary proofs remain valid?
- [ ] Remove both northern addresses.
- [ ] Add `a` to the hold list.
- [x] Remove `a` from the certified coverage without recording a hold.
> Verification is needed when a supported print has no recorded hold and the register cannot establish its absence.
```
