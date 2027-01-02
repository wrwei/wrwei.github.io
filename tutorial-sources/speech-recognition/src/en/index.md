---
title: Speech Recognition
lead: A mosaic maker dictates a row of colours. A decoder drops one of two repeated words. Trace the error from sample timing to an alignment and a decision to send a row for review.
---

## What can you learn without a recording? {#start}

Each stage has its own small, synthetic inputs. You can check every value without a microphone, network connection or trained model. The aim is to understand how a recogniser could lose a word. The examples do not train a recogniser on real speech. Both editions use the same English colour words so the token counts agree.

Start with [Python lists](../cs/module_03_EN.html#s3) and [basic probability](../math/module_21_EN.html#start). For the transform in Module 2 review [Fourier Analysis](../fourier-analysis/index.html). For the hidden states in Module 4 try [Probabilistic Reasoning](../probabilistic-reasoning/index.html). The lesson on [recurrent networks](../ai/module_04_EN.html) explains one way to learn features over time.

<!-- modules -->

## Rehearse a recognition error {#practice}

Extract the [seven Python labs](speech-recognition-code.zip) and run `python module_01.py` with Python 3.10 or later. Keep assertions on. Use the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html). Try the [alignment grid](module_03_EN.html#trace) and the [blank probability experiment](module_05_EN.html#mass). Then defend a decision in the [workshop project](module_07_EN.html#project).

## Try a second way of counting {#connect}

Could a photograph settle whether the speaker missed a word? In the [Computer Vision experiment](../computer-vision/module_04_EN.html#experiment), changing one rule changes the count even when the selected pixels stay the same. A photograph can help check the intended pattern. You still need the spoken reference to check the transcript. Compare both tasks in the [AI study path](../artificial-intelligence/study-path/#applications).
