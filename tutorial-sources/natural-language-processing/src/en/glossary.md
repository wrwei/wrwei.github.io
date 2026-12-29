---
title: Natural language processing glossary
lead: The desk handles whole requests, pieces of text and catalogue entries. The examples below show which kind of object each term refers to.
---

## Text and annotation {#text}

| English | 中文 | Meaning here |
| --- | --- | --- |
| Code point | 码点 | A numbered position in the Unicode codespace. Python indexes a string by code points. |
| Grapheme cluster | 字素簇 | A text unit that can include a base letter and a combining accent. |
| Normalisation | 规范化 | Applying a rule such as NFC so canonically equivalent spellings compare alike. |
| Offset | 偏移量 | The number of units before a specified position in a particular source. |
| Span | 文本跨度 | A contiguous range with a start included and an end excluded. |
| Token | 词元 | One piece in a sequence to be processed or labelled. |
| Word segmentation | 分词 | Choosing word boundaries under a specified convention. |
| Alignment | 对齐 | Correspondence between positions in two representations of the text. |

## What a system predicts {#tasks}

| English | 中文 | Meaning here |
| --- | --- | --- |
| Intent | 意图 | The action sought by the visitor, such as showing directions. |
| Feature | 特征 | An input to a model, such as a cue count. |
| Bag of words | 词袋 | Word counts with order discarded. |
| Smoothing | 平滑 | Here, adding one count per vocabulary entry and adjusting the denominator. |
| Mention | 提及 | One occurrence of a name in a particular message. |
| Named entity recognition | 命名实体识别 | Locating and typing mentions, restricted to places in this course. |
| Entity linking | 实体链接 | Connecting a mention to an entry such as a particular place in the catalogue. |
| Gazetteer | 地名词典 | A list of known names used to recognise place mentions. |

## Decoding and evaluation {#sequence}

| English | 中文 | Meaning here |
| --- | --- | --- |
| Sequence tagging | 序列标注 | Assigning one label to each token in order. |
| BIO tagging | BIO 标注 | Encoding a mention with a start followed by zero or more continuations. |
| Viterbi decoding | 维特比解码 | Finding a best path by keeping a best prefix per state at each position. |
| Backpointer | 回溯指针 | A record of the predecessor that produced the selected prefix. |
| Exact match | 精确匹配 | Agreement on every required field, including the two span boundaries. |
| Micro F1 | 微平均 F1 | F1 computed after pooling counts over the groups. |
| Macro F1 | 宏平均 F1 | Mean of the separate group F1 scores. |
| Abstention | 弃答 | Withholding a suggestion and leaving the decision to a clerk. |
