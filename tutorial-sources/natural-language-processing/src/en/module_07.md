---
title: Project — should the desk hide a place name?
part: 3
minutes: 85
needs: The cue counts, raw spans and error analysis from Modules 1–6
lead: A place called Open Lawn confuses the map and opening-times classifier. Compare two complete systems on ten new messages. A right intent with the wrong highlight still sends the clerk to the wrong place.
goals:
  - Connect a place recogniser to an intent classifier without using reference spans at prediction time
  - Measure the cost of declining to suggest a card
  - Explain a failed trial and design an independent retest
---

## Agree on a trial before looking at the messages {#brief}

The garden desk wants a suggestion of the form **start, end, intent**. A clerk will use the highlighted text to find the right place card. Each trial question has one named place and one intent. If the system has no suggestion, the clerk handles the message from scratch. Call this a review. We charge a full error for a proposed answer with any wrong field.

Before seeing the results the desk requires suggestions for at least four of the five questions in **each language**, with **no wrong suggestion** across the batch. These fictional trial rules measure workload and correctness separately. Rejecting every message would avoid wrong suggestions but fail the workload test.

## Freeze the two alternatives {#systems}

Both systems use the same **gazetteer**, a list of known place names. It contains `Tea Garden`, `Pine Hall`, `Open Lawn` and their Chinese names `茶园`, `松厅`, `露天草坪`. Recognise literal names in the raw text with the casing shown here. English matches cannot touch another ASCII letter on either side. The Chinese entries may touch other characters. Use nonoverlapping matches and require exactly one match, otherwise request review. This simple extractor lets us isolate the effect of a change to the classifier input.

The **raw** system sends the whole question to the [cue classifier](module_03_EN.html#fit). The **masked** system replaces the predicted name with one space in a copy sent to the classifier. Both retain the original offsets for display. Both request review on a score tie. Neither may read the reference while predicting.

## Open the test sheet {#test}

The row IDs are local to this trial. When combining logs, store the batch ID too. Write down a predicted span and a class or a review decision for every row before running the lab. Submit both results by language, the IDs that change and a decision with reasons. Treat the following strings as new probes of the known failure modes. They share vocabulary and sentence frames with development and cannot establish performance on arbitrary visitor messages.

| ID | Message | Reference place | Intent |
| --- | --- | --- | --- |
| E1 | Where exactly is Open Lawn? | Open Lawn | LOC |
| E2 | Is Open Lawn open today? | Open Lawn | HRS |
| E3 | Map of Tea Garden | Tea Garden | LOC |
| E4 | When is Pine Hall open? | Pine Hall | HRS |
| E5 | Tea Garden Annex hours? | Tea Garden Annex | HRS |
| Z1 | 请问茶园在哪？ | 茶园 | LOC |
| Z2 | 松厅今天几点开门？ | 松厅 | HRS |
| Z3 | 露天草坪在哪？ | 露天草坪 | LOC |
| Z4 | 请问松厅何时关门？ | 松厅 | HRS |
| Z5 | 露天草坪几点开放？ | 露天草坪 | HRS |

## Compare only what changed {#run}

The prior is equal in the two classes and every cue denominator is ten for both. For each message the factors $1/2$ and $10^{-m}$ are common to both scores, where $m$ is the number of retained cues for that input. Compare just the products of the smoothed numerators. A model refitted on different counts may lose that cancellation.

::: compute Keep the references outside the prediction function
```python
import re
from math import prod

places = re.compile(
    r"(?<![A-Za-z])(?:Tea Garden|Pine Hall|Open Lawn)(?![A-Za-z])"
    r"|茶园|松厅|露天草坪"
)
loc = {"where": 1, "map": 1, "在哪": 2}
hrs = {"hours": 1, "open": 1, "几点": 2}

def predict(text, mask):
    matches = list(places.finditer(text))
    if len(matches) != 1:
        return None
    i, j = matches[0].span()
    view = text[:i]+" "+text[j:] if mask else text
    features = [t for t in re.findall("[a-z]+|在哪|几点", view.casefold())
                if t in loc or t in hrs]
    a, b = (prod(row.get(t, 0)+1 for t in features) for row in (loc, hrs))
    if a == b:
        return None
    return i, j, "LOC" if a > b else "HRS"

cases = {
    "E1": ("Where exactly is Open Lawn?", (17,26,"LOC")),
    "E2": ("Is Open Lawn open today?", (3,12,"HRS")),
    "E3": ("Map of Tea Garden", (7,17,"LOC")),
    "E4": ("When is Pine Hall open?", (8,17,"HRS")),
    "E5": ("Tea Garden Annex hours?", (0,16,"HRS")),
    "Z1": ("请问茶园在哪？", (2,4,"LOC")),
    "Z2": ("松厅今天几点开门？", (0,2,"HRS")),
    "Z3": ("露天草坪在哪？", (0,4,"LOC")),
    "Z4": ("请问松厅何时关门？", (2,4,"HRS")),
    "Z5": ("露天草坪几点开放？", (0,4,"HRS")),
}

def audit(mask):
    offered = {"E": 0, "Z": 0}
    reviews, errors = [], []
    for key, (text, gold) in cases.items():
        result = predict(text, mask)
        if result is None:
            reviews.append(key)
            continue
        offered[key[0]] += 1
        if result != gold:
            errors.append((key, result))
    passed = min(offered.values()) >= 4 and not errors
    print(offered, reviews, errors, passed)

audit(False)
audit(True)
assert predict("Where is Tea Garden or Pine Hall?", True) is None
assert predict("Hours?", True) is None
```
```output
{'E': 4, 'Z': 4} ['E1', 'Z4'] [('E5', (0, 10, 'HRS'))] False
{'E': 5, 'Z': 4} ['Z4'] [('E5', (0, 10, 'HRS'))] False
```
Read the columns as offers by language, reviews, wrong suggestions with their predictions, and the overall decision. The first row uses raw text. Only E1 changes. Masking removes a misleading opening-times cue there, while E2 still has the cue `open` after the name. Z4 uses `何时`, outside the cue vocabulary. Both systems correctly decline to guess from equal scores.
:::

## Write the decision and a test for the repair {#decision}

The raw system offers eight suggestions with seven correct. The masked system offers nine with eight correct. Each meets the workload requirement. Neither passes the trial. E5 refers to a separate place missing from the gazetteer. Both systems offer the shorter name and the correct intent. An intent-only audit of answered questions would miss the failure.

Ask the catalogue team to confirm the full name. Add it ahead of the shorter alternative at the same start position and repeat both cases with and without the suffix. Keep this batch for regression tests. Before another trial freeze the new rules and gather fresh questions, placing all paraphrases of the same request together in either development or test. Include new names, mixed scripts and messages about two places. The [CheckList paper](https://aclanthology.org/2020.acl-main.442/) develops tests for specific language behaviours.

## Exercises {#exercises}

:::: exercise Check both uses of open {#ex-7-1} ★
For E2 what probability does the cue model assign to opening times before and after masking?
::: solution
Two copies of the cue produce odds of four to one, giving $4/5$. One copy gives odds of two to one, or $2/3$. The label stays the same even though the score changes.
```check
same([Rational(2**n,2**n+1) for n in (2,1)],[Rational(4,5),Rational(2,3)])
```
:::
::::

:::: exercise Report the two denominators {#ex-7-2} ★★
For the masked system, what share of suggestions is correct? What share of all messages gets a correct suggestion?
::: solution
There are eight correct suggestions, nine offers and ten questions. The two shares are $8/9$ and $8/10$. Counting a review as a success would inflate the second.
```check
same([Rational(9-1,9),Rational(9-1,10)],[Rational(8,9),Rational(4,5)])
```
:::
::::

:::: exercise Guard an unknown suffix {#ex-7-3} ★★★
Suppose the masked system now declines E5 and changes nothing else. Would it pass on replay? Can we approve the change from that alone?
::: solution
Offers fall to four in each language with zero wrong suggestions. The replay passes. We used the observed failure to design this rule, so we still need a fresh trial. Include valid names followed by ordinary nouns to check how often the new guard causes unnecessary reviews.
```check
holds(min(5-1,4)>=4 and (1-1)==0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which offsets does the masked system return?
- [ ] The positions in the shorter classifier input
- [x] The positions in the original question
- [ ] The byte positions in the gazetteer
> Only the classifier reads the masked copy.

? Which error blocks both systems?
- [x] A partial place name in E5
- [ ] Too few suggestions in Chinese
- [ ] A wrong intent in E1 after masking
> The missing suffix sends the clerk to a different place card.

? What should stay together when creating a fresh split?
- [ ] Every question in Chinese
- [ ] Only the incorrect predictions
- [x] Paraphrases of the same underlying request
> Near copies on both sides would make generalisation hard to assess.
```
