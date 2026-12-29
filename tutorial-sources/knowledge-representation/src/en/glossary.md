---
title: Knowledge representation and reasoning glossary
lead: Match the terms to the catalogue entries, the worlds used to evaluate them and the evidence supplied with each decision.
---

## Describing records {#language}

| English | 中文 | Meaning |
| --- | --- | --- |
| Domain | 论域 | Objects available to the variables in an interpretation. |
| Predicate | 谓词 | A named property or relation with ordered argument places. |
| Arity | 元数 | Number of argument places in a predicate. |
| Signature | 签名 | Here, the ordered argument types of a predicate. |
| Ground atom | 基原子式 | A single predicate applied to specific objects with no variables remaining. |
| Assertion | 断言 | A statement placed in the knowledge base as given. |
| Query | 查询 | A question about a claim or the substitutions that satisfy a pattern. |
| Substitution | 代入 | Replacing each variable consistently throughout an expression. |
| Witness | 见证 | A particular object that makes an existential claim hold. |
| Join | 连接 | Combining tuples whose shared variables agree. |
| Projection | 投影 | Keeping selected columns and, under set semantics, merging duplicate results. |

## Evaluating a claim {#reasoning}

| English | 中文 | Meaning |
| --- | --- | --- |
| Interpretation | 解释 | Here, an assignment of truth values to the ground atoms with objects fixed. |
| Model | 模型 | An interpretation satisfying every statement in the knowledge base. |
| Consistency | 一致性 | Existence of at least one model in this setting. |
| Implication | 蕴含式 | A conditional that forbids a true premise with a false conclusion. |
| Entailment | 逻辑后承 | A conclusion holding in every model of the premises. |
| Countermodel | 反模型 | A model of the premises that falsifies the proposed conclusion. |
| Definite clause | 确定子句 | Here, an implication with a conjunction of positive atoms as body and one atom as head. An empty body gives a fact. |
| Forward chaining | 前向链推 | Adding conclusions of rules whose premises are all available. |
| Closure | 闭包 | The smallest superset of the initial facts closed under the rules. |
| Least model | 最小模型 | A model whose true atoms are a subset of those in every model. |
| Soundness | 可靠性 | Every derived conclusion follows from the premises. |
| Completeness | 完备性 | Every entailed answer in the stated query class can be derived. |

## Explaining decisions {#policy}

| English | 中文 | Meaning |
| --- | --- | --- |
| Open-world assumption | 开放世界假设 | Lack of support by itself does not establish falsity. |
| Closed-world assumption | 封闭世界假设 | Treat unsupported instances as false within a declared scope. |
| Monotonicity | 单调性 | Adding premises preserves earlier consequences. |
| Provenance | 来源信息 | Records and derivations that account for a claim. |
| Proof certificate | 证明证书 | A supplied derivation that can be checked against named facts and rules. |
