---
title: Natural Language Processing
lead: A botanic garden answers questions in English and Chinese. Can a program highlight the right place and tell whether the visitor wants a map or opening times? Try a lawn whose name contains a misleading clue.
---

## Read a question two ways {#start}

Write down the requested action and underline the name in `Where is Open Lawn?`. Now try `Is Open Lawn open?` and `露天草坪几点开放？`. The same place can take several forms, and the same word can play two roles. You will train a small classifier, decode a sequence of labels and test a complete suggestion system. All names, scores and messages are fictional.

Bring [Python strings](../practical-python/module_01_EN.html#record), sets and [loops](../cs/module_03_EN.html#s2), fractions and basic [conditional probability](../math/module_21_EN.html#s3). The [probability update](../probabilistic-reasoning/module_01_EN.html#update) is useful for Module 3. Both editions keep the original strings so you can compare offsets and run identical experiments. The examples explain the relevant words as they arise.

<!-- modules -->

## Work through the garden cases {#run}

Extract the [seven Python labs](natural-language-processing-code.zip). With Python 3.10 or later and a UTF-8 terminal, run `python module_01.py` with assertions enabled. The scripts use only the standard library. In the [label experiment](module_05_EN.html#trace) try to change the winning path without changing the last token’s scores. Then write a decision for the [desk trial](module_07_EN.html#brief). Use the [reference sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) to check your reasoning.

## Follow the text into other systems {#next}

For finding a relevant document after interpreting the question, try [Information Retrieval](../information-retrieval/index.html). To see how a language model builds its vocabulary, compare [Foundation Models, Module 3](../llm/module_03_EN.html). The same span and evaluation checks still matter when a learned encoder supplies the tag scores.

If a visitor speaks the question, trace what happens when a [speech decoder](../speech-recognition/module_06_EN.html#state) drops the last word of a place name. Check the tagger on both the human transcript and the recognised text. This separates an error already present in its input from one introduced by the tagger. Return to the [AI study path](../artificial-intelligence/study-path/#applications) for related tasks.
