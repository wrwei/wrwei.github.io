---
title: Common mistakes
lead: When a ranking surprises you, keep the query fixed and locate the first stage at which the result changed.
---

## A phrase appears where nobody wrote it {#analysis}

Print the positions of the two terms in C before and after deleting common words. Compressing the positions can turn `call in rain` into a match for `call rain`. Test repeated words in B as well. Check the [phrase lab](module_02_EN.html#offsets).

## A word has disappeared {#weight}

Did you use six occurrences of rain as the document frequency? Count unique document IDs to get four. If every query coordinate is zero, stop before dividing by its norm. Log this case separately from a nonzero query with no overlap with a particular document.

## A better scorer cannot rescue F {#candidates}

Inspect the candidate union. At depth one neither branch returns F. At depth three one does. Keep the retrieval depth separate from how many results are displayed. Record the tie rule for A, C and E so another run can reproduce the cutoff.

## A score of one conceals missing results {#evaluation}

The lexical list contains two relevant items, both at perfect precision. Dividing by two would give perfect AP. The panel found three relevant clips, so the correct denominator is three. When only part of a collection has been judged, report the scope of the judgements.

## The average went up {#decision}

Revisit the [recorder test](module_07_EN.html#compare). The answer is still present, but the technician now needs two attempts. A change that helps discovery can breach a requirement for a different task.
