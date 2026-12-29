---
title: Glossary
lead: The same row of tiles has a time axis, a sequence of symbols and an error count. Keep their units distinct.
---

## Working with time {#features}

| English | 中文 | Meaning |
| --- | --- | --- |
| Sample | 采样点 | A value measured at a particular instant. |
| Sampling rate | 采样率 | Number of samples per second. |
| Frame | 帧 | A short window of consecutive samples. |
| Hop | 帧移 | Distance between consecutive frame starts. |
| Frequency bin | 频点 | One position in a discrete frequency grid. |
| Feature | 特征 | A measurement derived from the input, such as a band energy. |

## Matching speech to symbols {#models}

| English | 中文 | Meaning |
| --- | --- | --- |
| Dynamic time warping | 动态时间规整 | Least-cost alignment under specified moves and endpoints. |
| Hidden state | 隐藏状态 | A latent variable such as the current colour. |
| Emission | 发射 | An observation generated conditionally on a state in a hidden Markov model. |
| Blank | 空白符 | A CTC symbol that can separate repeated labels and is removed during collapse. |
| Prefix | 前缀 | A possible transcript so far. |
| Beam width | 束宽 | Here the limit on distinct texts retained after a step. |
| Reference | 参考转写 | The independently established transcription used for scoring. |
| Word error rate | 词错误率 | Minimum edit count per reference word under a stated scoring rule. |
