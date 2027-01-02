---
title: Recommender Systems
lead: A neighbourhood sketch club has two places on its Friday home page. Choose a card for someone who saved an archway, make room for a new greenhouse and test how much the old save log can tell you.
---

## Draw the first grid {#start}

Start with [sets](../math/module_03_EN.html#s1), fractions, square roots and [Python dictionaries](../cs/module_03_EN.html#s3). For Module 3 review [vectors and dot products](../linear-algebra/module_01_EN.html) and the idea of a slope. Module 6 uses simple conditional expectations. The examples use a fictional club and synthetic actions. No account or downloaded dataset is needed.

Draw nine rows for members and six columns for cards. Mark a cell each time a member saves a new prompt. The same grid can drive a popularity list, item neighbours and a factor model. A seventh card with no marks will test all three methods. Keep a note of what is known at the moment each list is produced.

<!-- modules -->

## Reproduce the Friday comparison {#lab}

Extract the [seven Python labs](recommender-systems-code.zip) and run `python module_01.py` with Python 3.10 or later and assertions enabled. The labs use only the standard library. Keep the [reference sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) nearby. Use the [interactive ranking](module_04_EN.html#experiment) to predict when the new card enters the top two.

The [final project](module_07_EN.html#project) returns to the original grid after a separate timing rehearsal and a single-position trial. For rankings with explicit search terms and independent relevance judgements, compare [Information Retrieval](../information-retrieval/module_06_EN.html). For a different kind of missing outcome, see [auditing unreviewed requests](../model-evaluation/module_06_EN.html).

## Check the source of a tag {#connect}

Suppose a program assigns the greenhouse tags from its photograph and misses the arch. For a member whose only save is the archway, the [tag overlap](module_04_EN.html#blend) falls from one third to zero. Even a perfect ranking implementation would be using the wrong evidence. Compare this with the [difference between classification and detection](../computer-vision/module_01_EN.html#task), or return to the [AI study path](../artificial-intelligence/study-path/#applications).
