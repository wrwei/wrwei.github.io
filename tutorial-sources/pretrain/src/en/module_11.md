---
title: Evaluating and releasing
part: 3
minutes: 90
needs: [Foundation Models Modules 8](../llm/module_08_EN.html), [10](../llm/module_10_EN.html) and [13](../llm/module_13_EN.html); this series' Modules 2, 4 and 9
lead: Score a base model the way lm-evaluation-harness and OLMES score it, check the scores for contamination and the run against a law fitted to its own shorter runs, and release the weights in the format other people's code loads.
goals:
  - Score multiple-choice tasks as lm-evaluation-harness 0.4.13 and OLMES do, in cloze or lettered form, with a stated normalisation and an interval: on a 1,000-item OLMES sample a score near 30% has a nominal 95% margin of about ±2.8 points
  - Check test items for 13-gram overlap with the training data, and check a run's final loss against a law fitted to shorter runs branched off it
  - Export the weights as safetensors in Hugging Face's Llama layout, with tokenizer files, a model card, a datasheet and a licence: the series' 124M model is 494 MB in float32 and 247 MB in bf16
---

A run's last checkpoint is not yet a result. A result is a set of scores that someone else can reproduce, and a set of files that someone else's code can load. Module 9 planned two kinds of evaluation during the run: a held-out loss at short intervals, and a benchmark suite at longer ones. This lesson runs the second kind the way the field's tools run it, then makes two checks a team owes its readers before it publishes a number: how much test text overlaps with training and how closely the final loss matches the prediction from smaller runs. Then it releases the model: weights in safetensors, a configuration and weight names that Hugging Face's Llama code accepts, the tokenizer's files, a model card, a datasheet for the data and a licence. Foundation Models has the ideas: scoring and intervals in [Module 13](../llm/module_13_EN.html#scoring), contamination in [Module 8](../llm/module_08_EN.html#contamination), scaling laws in [Module 10](../llm/module_10_EN.html#chinchilla) and documentation in [Module 9](../llm/module_09_EN.html#documentation). This lesson is the tools and the formats. The core has no multiple-choice scorer and no export; the lesson adds both, with a contamination check and a scaling-law check, and the compute block runs all four on Module 4's run.

## Benchmarks with the harness {#harness}

One widely used tool for scoring base models is EleutherAI's [**lm-evaluation-harness**](https://github.com/EleutherAI/lm-evaluation-harness/tree/v0.4.13) (Biderman and others, 2024), here version 0.4.13, installed as `pip install "lm_eval[hf]==0.4.13"`; the `hf` extra brings accelerate, without which the Hugging Face back end does not start. A **task** is a YAML file: where the data is, how a document becomes a prompt, what the answer choices are, and which metrics to report. A model answers three kinds of request: the log-likelihood of a continuation after a context, which multiple-choice tasks use; the rolling log-likelihood of a whole text, for perplexity and bits per byte; and generation up to a stop string, for tasks scored on the text produced.

A standard text-completion task (`output_type: multiple_choice`) sends one conditional request per choice: the prompt as the context, and the choice, after a space (`target_delimiter`), as the continuation. The harness encodes context and continuation together and gives the continuation the tokens that come after the context's own encoding (`_encode_pair` in `lm_eval/api/model.py`), first moving any trailing space from the context to the continuation, so that a word keeps the token it has in running text. A pair longer than the model's context loses tokens from the left. Three scores use these log-likelihoods directly. `acc` takes the choice with the largest sum. `acc_norm` divides each sum by the choice's length in characters, `acc_bytes` by its length in UTF-8 bytes. A fourth, `acc_mutual_info`, makes an extra request per choice and subtracts the choice's log-likelihood after an empty context, which the Hugging Face back end fills with the tokenizer's beginning-of-text token, or its end-of-text token if it has none. The paper calls `acc_norm` byte-length normalisation; in [version 0.4.13's code](https://github.com/EleutherAI/lm-evaluation-harness/blob/v0.4.13/lm_eval/api/task.py#L1379-L1399) (`process_results` in `lm_eval/api/task.py`) it divides by `len(choice)`, characters, not counting the space before the choice, and the byte count is `acc_bytes`. On ASCII text the two agree. None of these four rules divides by token count.

Check how each standard error was computed. The paper says that the harness reports bootstrapped standard errors by default. In 0.4.13 an accuracy, which is a mean, gets the closed form $s/\sqrt n$, with $s$ the sample standard deviation of its 0s and 1s, so that for an accuracy $p$ the standard error is $\sqrt{p(1-p)/(n-1)}$; only a listed few without a closed form, such as F1, BLEU or a median, are bootstrapped, with 100,000 resamples by default, and the rest get none (`stderr_for_metric` in `lm_eval/api/metrics.py`). Near 0% or 100% the Wilson interval of [Foundation Models, Module 13](../llm/module_13_EN.html#sure) is safer, and two checkpoints compared on the same questions call for the paired test there.

Small choices around these numbers move scores by several points ([Foundation Models, Module 13](../llm/module_13_EN.html#prompts)). [**OLMES**](https://arxiv.org/pdf/2406.08446) (Gu and others, 2024) fixes them for ten multiple-choice benchmarks, from ARC to WinoGrande. Questions are written as `Question:` and the question, then `Answer:`; PIQA's start with `Goal:`, and the cloze forms of HellaSwag and WinoGrande, whose answers simply continue the text, have no prefix at all. Five curated examples from the task's training set make the **few-shot** prompt, separated by blank lines. The test split is used where its labels are public, the validation split otherwise, and a set of more than 1,500 questions is sampled down to 1,000 with Python's `Random(1234)`. Each input with its continuation is limited to 2,048 tokens. Two formulations are scored. In the **cloze formulation** (CF) each answer's text is scored as a continuation, as above. In the **multiple-choice formulation** (MCF) the options are listed after letters, for example ` A.` to ` D.`, and the model is scored on the letter that follows `Answer:`; OLMES writes a space before each label, so that the letter in the list and the letter of the answer are the same token. OLMES reports the higher of the two task-level accuracies. Small or early models sit at chance in MCF: OLMo-7B-0424 began to answer MMLU in that form only after about 400 billion tokens of training, while its CF score was already rising. Strong models outgrow CF, which cannot score an answer such as "none of the above" fairly: Llama 3 70B scored 93.7% on ARC-Challenge in MCF and 69.0% in CF.

For CF, OLMES chose a normalisation per task from experiments on 15 models, from 1 to 70 billion parameters. **Pointwise mutual information** (PMI) subtracts the answer's log-likelihood after the prompt `Answer:` alone, so that answers likely in any context gain nothing; it suits tasks whose right answers are often unusual phrases. BoolQ's answers, "yes" and "no", are one token each, and WinoGrande's are the same continuation after different prompts, so neither needs a normalisation. Two details differ from the harness: OLMES counts the space before an answer as one of its characters, and its unconditional prompt is `Answer:`, not an empty context.

| CF normalisation | OLMES tasks |
|---|---|
| per character, space counted | ARC-Easy, HellaSwag, MMLU, PIQA, Social IQa |
| PMI after `Answer:` | ARC-Challenge, CommonsenseQA, OpenBookQA |
| none | BoolQ, WinoGrande |

During pretraining, a team scores tasks that give an early signal, in CF, at every benchmark evaluation, with the prompts and rules fixed so that checkpoints compare. Module 9's 124M plan scores HellaSwag's 10,042 validation questions every 1,000 steps, the way llm.c scores its runs. A small model's accuracy stays near chance for a long time, while a likelihood measure, such as the average log-probability of the right answer, moves first. Llama 3's team used that to forecast its flagship's ARC-Challenge score (Grattafiori and others, 2024): from training compute to the normalised log-likelihood of the right answer, fitted on models of up to $10^{22}$ FLOPs, then from that log-likelihood to accuracy, with a sigmoid fitted on those models and Llama 2's ([Foundation Models, Module 10](../llm/module_10_EN.html#beyond)). Extrapolated over four orders of magnitude, the forecast slightly underestimated the final score. DataDecide found the same for choosing data with small models ([Foundation Models, Module 20](../llm/module_20_EN.html#ablations)).

::: example One model, four HellaSwag scores
[llm.c's HellaSwag script](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py) scores GPT-2 small on the 10,042 validation questions with each ending as a continuation of the raw context, and records 28.59% by the sum and 29.55% per token. Its notes also record the harness's 28.92% (`acc`) and 31.14% (`acc_norm`, per character), with the harness's own prompt, which [in 0.4.13](https://github.com/EleutherAI/lm-evaluation-harness/blob/v0.4.13/lm_eval/tasks/hellaswag/utils.py) puts the activity label in front and strips WikiHow's bracketed artefacts. At 29.55% on 10,042 questions the standard error is $\sqrt{0.2955\times0.7045/10{,}042}\approx0.00455$, so the 95% half-width is ±0.89 points. The four scores span 2.55 points, 2.9 times that half-width, illustrating how protocol choices affect the scores on a fixed sample. This is a historical comparison. To estimate uncertainty in a difference, pair the results by question. Module 9's plan follows llm.c, so its target is 29.55%, not 31.14%. On OLMES's 1,000 questions a score near 30% has a half-width of ±2.8 points. The harness's standard error divides by $n-1$, which here changes it by a factor of $\sqrt{10{,}042/10{,}041}\approx1.00005$.
```check
p11_ = Rational(2955, 10000)
se11_ = sqrt(p11_*(1 - p11_)/10042)
rounds(se11_, "0.00455")
rounds(Rational(196, 100)*se11_*100, "0.89")
same(Rational(3114 - 2859, 100), Rational(255, 100))
rounds(Rational(255, 100)/(Rational(196, 100)*se11_*100), "2.9")
rounds(Rational(196, 100)*sqrt(Rational(3, 10)*Rational(7, 10)/1000)*100, "2.8")
rounds(sqrt(Rational(10042, 10041)), "1.00005")
```
:::

The compute block uses a temporary export and keeps the questions in memory. To reproduce its harness test, append this snippet to a local copy of the block and run it once. Remove exactly one leading space from each choice because the YAML adds it back.

```python norun
# Append to the compute block in a fresh working directory, before the process exits.
shutil.copytree(folder, "release")
os.makedirs("tasks", exist_ok=True)
with open("tasks/fineweb_cloze.jsonl", "x", encoding="utf-8") as f:
    for item in clean:
        record = {"context": item["text"], "label": item["gold"],
                  "endings": [s.removeprefix(" ") for s in item["endings"]]}
        f.write(json.dumps(record, ensure_ascii=False) + "\n")
```

Save the YAML below as `tasks/fineweb_cloze.yaml`. Pass the directory to `--include_path`. The last command is a separate example for an exported 124M checkpoint.

```bash norun
pip install "lm_eval[hf]==0.4.13"
lm-eval validate --tasks fineweb_cloze --include_path tasks/          # parses the YAML below
# the block's cloze test, on the exported model (float32, as trained)
lm-eval run --model hf --model_args pretrained=release/ dtype=float32 \
    --tasks fineweb_cloze --include_path tasks/ --device cpu --batch_size 16 \
    --output_path results/ --log_samples                                # per-item log-likelihoods too
# the 124M model's checkpoints on GPU: HellaSwag, ARC-Easy and PIQA in cloze form, zero-shot
lm-eval run --model hf --model_args pretrained=release-step-019073/ dtype=bfloat16 \
    --tasks hellaswag arc_easy piqa --num_fewshot 0 --device cuda:0 --batch_size 64 \
    --output_path results/step-019073 --seed 1234
```

```yaml norun
# tasks/fineweb_cloze.yaml: the compute block's test, one JSON object per line:
# {"context": "...", "endings": ["...", "...", "...", "..."], "label": 3}
task: fineweb_cloze
dataset_path: json
dataset_kwargs:
  data_files:
    test: tasks/fineweb_cloze.jsonl
output_type: multiple_choice
test_split: test
doc_to_text: "{{context}}"
doc_to_choice: endings          # a field of the document holding the list of choices
doc_to_target: label            # the index of the right one
target_delimiter: " "           # the default: a space between context and choice
num_fewshot: 0
# few-shot, from a separate split, never the test split:
#   data_files: {test: ..., train: tasks/fineweb_cloze_shots.jsonl}
#   fewshot_split: train
#   fewshot_config: {sampler: first_n}
#   num_fewshot: 5
metric_list:
  - metric: acc                 # the sum
  - metric: acc_norm            # per character, without the leading space
  - metric: acc_mutual_info     # minus the log-likelihood after an empty context
metadata:
  version: 1.0
```

Run on the compute block's exported folder, this YAML gives exactly the block's `acc`, `acc_norm` and `acc_mutual_info`, to the four decimals the harness prints, with the same standard errors. That agreement needs care in building the items: the context is stored as text, so each item's 40 context tokens must come back as the same 40 tokens when the text is encoded again, and the block keeps only items for which they do. The few-shot fields were checked too, and with a trap: when the shot file held copies of test items, the harness put the test question itself, answer included, into the prompt for it. Shots must come from data the test does not contain.

## Contamination, and a law for the run {#checks}

A test item present in training may reward memorisation ([Foundation Models, Module 8](../llm/module_08_EN.html#contamination)). The standard check looks for long n-grams shared by test items and training documents. [GPT-3's team](https://arxiv.org/pdf/2005.14165#page=43) (Brown and others, 2020) defined a gram as a lowercase word, split on whitespace, with punctuation removed. Before training they searched the training data for 13-grams shared with any test or development set they used, and removed each colliding 13-gram with a 200-character window around it; pieces shorter than 200 characters were dropped, and documents cut into more than ten pieces were removed. They ignored 13-grams found in more than ten training documents, which were mostly common phrases and legal boilerplate. A bug left part of the overlap in, so after training they also split every benchmark: an example was **dirty** if any of its $N$-grams occurred anywhere in the training data, with $N$ the 5th-percentile example length in words, at least 8 for natural text and at most 13, and they compared the score on the clean examples with the score on all. The test errs towards flagging: 94% of DROP's examples were dirty, because the training data held DROP's passages, though none of its questions and answers.

Do not count on the harness for this. Version 0.4.13 still has the task fields `should_decontaminate` and `doc_to_decontamination_query`, the overlap code in `lm_eval/decontamination/`, and the scripts that build a training set's 13-grams; for the Pile, generating them took its authors about four days and sorting them about five more. But its evaluator never calls the overlap code, its `decontaminate` filter does nothing, and its documentation still describes the earlier procedure, 13-grams throughout "for simplicity", with clean scores reported under a `decontaminate` suffix. Run the check yourself, in the same shape as that code: collect the test items' n-grams, then stream the training data past them, so that you only need one training document's n-grams at a time.

[Llama 3's team](https://arxiv.org/pdf/2407.21783#page=34) (Grattafiori and others, 2024) followed Singh and others (2024) instead. An example counts as contaminated if at least a share $T_D$ of its tokens lies in 8-grams that occur at least once in the pretraining corpus, with $T_D$ chosen for each data set as the value that shows the largest significant **estimated performance gain**, the score on the whole set minus the score on the unflagged part. On HellaSwag 85% of examples counted as contaminated, with an estimated gain of 14.8 points for the 8B and 70B models; on Natural Questions 52% did, with a gain of at most 1.6 points. For MMLU, MMLU-Pro, HumanEval and MBPP even high thresholds left so much flagged that no gain could be estimated. This is a descriptive gap. Unflagged items may be harder and the threshold was chosen using the scores, so the gap cannot establish how much exposure helped. A team that fixes its evaluation sets before the run can also do GPT-3's first half, removing the overlap from the training data, and must check the annealing data of Module 10 as well as the main mixture.

The second check asks whether the run is as good as its recipe should make it. A smooth loss curve can still sit too high, from a data bug, a learning rate off its optimum or a faulty kernel. The defence is a prediction written down before the run: a law fitted to small runs of the same recipe, extrapolated to the run's size and tokens, with the final loss compared against it. Chinchilla's three methods fit such laws across sizes ([Foundation Models, Module 10](../llm/module_10_EN.html#chinchilla)), and Llama 3's isoFLOP fits set its flagship's size ([Module 10](../llm/module_10_EN.html#beyond)). Small runs stay cheap only if each length does not need a run of its own. With a cosine schedule it does, because a cosine decay is shaped for one length. With warmup–stable–decay (Module 4) a decay can branch off any checkpoint of the stable phase. Hägele and others (2024) trained one constant-rate run for each model size, from 33 to 360 million parameters, branched cooldowns of 20% of the steps at 10, 20 and 30 tokens per parameter, and matched what separate cosine runs reached, for about half the compute and GPU-hours; with 10% cooldowns, they estimated, Chinchilla's own suite would have cost $2.36\times10^{23}$ FLOPs instead of $5.59\times10^{23}$.

The compute block does the token axis of this at toy scale. Module 4's run of the width-32 model, 640 steps, gets three decays branched off its stable phase at the steps where runs of 120, 240 and 480 steps would start theirs, so four runs cost 808 steps instead of 1,480. At a fixed model size the law is $L(D)=E+B/D^\beta$, with the model term of [Foundation Models, Module 10](../llm/module_10_EN.html#power)'s law folded into $E$. Through three runs whose lengths double, with losses $L_1$, $L_2$ and $L_3$, it has a closed form: each doubling divides the gain by $2^\beta$, and the gains still to come add up to a geometric series,
$$
\begin{aligned}
2^\beta&=\frac{L_1-L_2}{L_2-L_3},\\
E&=L_3-\frac{L_2-L_3}{2^\beta-1},
\end{aligned}
$$
and then $L(D)=E+(L_3-E)(D_3/D)^\beta$ for any other length $D$ (Exercise 11.3). Here $D_3$ is the longest fitted length. A positive, diminishing gain requires $L_1-L_2>L_2-L_3>0$. If this fails, the three points cannot determine a decaying law of this form with $B,\beta>0$.

::: example A law through three runs
The compute block's branches end at 5.886, 5.173 and 4.696 nats per token after 120, 240 and 480 steps. The gains are 0.713 and 0.477, a ratio of 1.495, so $\beta=\log_2 1.495\approx0.58$, and $E=4.696-0.477/0.495\approx3.73$. For 640 steps the law gives $3.73+(4.696-3.73)\times(480/640)^{0.58}\approx4.548$, which the block, from unrounded losses, prints as 4.55, with $\beta$ and $E$ to two decimals too: a fit through three points magnifies the last digits of its losses (Exercise 11.3). The run measured 4.567, 0.019 nats per token worse, 0.42%.
```check
L1_, L2_, L3_ = Rational(5886, 1000), Rational(5173, 1000), Rational(4696, 1000)
g1_, g2_ = L1_ - L2_, L2_ - L3_
same([g1_, g2_], [Rational(713, 1000), Rational(477, 1000)])
rounds(g1_/g2_, "1.495")
beta_ = log(g1_/g2_, 2)
rounds(beta_, "0.58")
E_ = L3_ - g2_/(g1_/g2_ - 1)
rounds(E_, "3.73")
rounds(g1_/g2_ - 1, "0.495")
pred_ = E_ + (L3_ - E_)*Rational(480, 640)**beta_
rounds(pred_, "4.548")
rounds(Rational(4567 - 4548, 1000), "0.019")
rounds(Rational(19, 4567)*100, "0.42")
same(640 + 24 + 48 + 96, 808)
same(120 + 240 + 480 + 640, 1480)
```
:::

## Releasing the model {#release}

A released model is a folder that other people's code can load without yours. In the layout that transformers and the harness read, it holds `config.json`, the architecture and its sizes; the weights, in `model.safetensors`; the tokenizer, as `tokenizer.json` and `tokenizer_config.json`; and the model card, as `README.md`. A model larger than `save_pretrained`'s shard size, 50 GB by default in transformers 5.27.1, is split into numbered files listed in `model.safetensors.index.json`.

[PyTorch checkpoints](https://docs.pytorch.org/docs/stable/notes/serialization) normally store pickled metadata and tensor storage in a ZIP archive. With the default pickle module, `torch.load` in PyTorch 2.16 uses `weights_only=True` by default. This restricts the unpickler to an allowlist. Setting `weights_only=False` can allow arbitrary code execution. Load only trusted checkpoints. The [**safetensors** format](https://github.com/huggingface/safetensors#format) represents tensors and optional string metadata without pickled objects. The teaching reader below assumes trusted files. Its first 8 bytes give the length of a JSON header as a little-endian unsigned 64-bit integer. The header maps each tensor's name to its `dtype` (`F32`, `BF16`, ...), its `shape` and its `data_offsets`, where its bytes start and end in the data that follows, and may hold a `__metadata__` map of strings to strings. Then come the tensors' bytes, little-endian and row-major, which must cover the data exactly, with no gaps. The library pads the header with spaces to a multiple of 8 bytes, orders the tensors by dtype, the widest first, then by name, and refuses a header over 100 MB. A reader can map the file and read one tensor without the others, which lets each GPU of a sharded job read only its part. The compute block writes and reads the format by hand; with the library installed (safetensors 0.8.0), `safetensors.torch.save` writes matching bytes in the examples tested here, and `load_file` reads the block's files. Tied embeddings are one tensor under two names, and the library's `save_file` refuses tensors that share memory. The Llama layout stores the matrix once, as `model.embed_tokens.weight`, and `"tie_word_embeddings": true` tells the loader to use it as `lm_head.weight` too.

transformers' `LlamaForCausalLM` (version 5.27.1, `models/llama/modeling_llama.py`) is Module 4's decoder: RMSNorm before each sublayer and at the end, RoPE, a SwiGLU MLP, grouped-query attention, optionally tied embeddings, and no biases unless asked for. Its `config.json` holds the fields of `LlamaConfig`; in version 5 the rotary settings sit in `rope_parameters`, and an older file's top-level `rope_theta` is converted when it is loaded. The weights take Llama's names, all under `model.` except `lm_head`, each ending in `.weight`; block $i$'s names start with `blocks.i.` in the core and `layers.i.` in Llama's:

| The core | `LlamaForCausalLM` |
|---|---|
| `tok_emb` | `embed_tokens` |
| `attn.wq`, `wk`, `wv`, `wo` | `self_attn.q_proj`, `k_proj`, `v_proj`, `o_proj` |
| `mlp.w1`, `w3`, `w2` | `mlp.gate_proj`, `up_proj`, `down_proj` |
| `norm1`, `norm2` | `input_layernorm`, `post_attention_layernorm` |
| `norm`; `head` | `norm`; `lm_head`, if untied |

One difference is not in the names. The core turns each pair $(x_{2i},x_{2i+1})$ of a head's vector through the angle $t\theta_i$, as [Foundation Models, Module 17](../llm/module_17_EN.html#positions) writes RoPE. [Hugging Face's code](https://github.com/huggingface/transformers/blob/v5.27.1/src/transformers/models/llama/modeling_llama.py#L108-L137) turns the pairs $(x_i,x_{i+d_h/2})$, one from each half of the head (`rotate_half`), through the same angles. The fix is to reorder the rows of $W_q$ and $W_k$ within each head, the even rows first and then the odd ones. Queries and keys are reordered alike, so every score $q\cdot k$ is unchanged, and the values, which RoPE does not turn, stay as they are. Leave the step out and nothing fails: the model loads, runs and generates, with its queries and keys turned at the wrong frequencies. In the compute block that costs 0.085 nats per token on eight held-out windows, a loss no shape check catches. A μP model (Module 4) needs one more fold: a Llama loader knows nothing of the output multiplier $d_0/d$, but because the multiplier scales the final norm's output, multiplying the final norm's gain by it gives the same logits.

The tokenizer travels as `tokenizer.json`, the file that `Tokenizer.save` writes in tokenizers 0.23.3: vocabulary, merges, pre-tokenizer, decoder and special tokens in one file. transformers 5.27.1 loads it on its own, but then knows no end-of-text token, so `tokenizer_config.json` names it, here also as the beginning-of-text token, which the harness uses to fill an empty context. Its class name `PreTrainedTokenizerFast` is read as version 5's `TokenizersBackend`. With transformers 5.27.1 installed, `AutoModelForCausalLM.from_pretrained` on the compute block's folder builds a `LlamaForCausalLM` with tied weights whose logits match the core model's to within float32 rounding, greedy decoding gives the same tokens, and `AutoTokenizer` gives the same ids. The checker cannot import transformers, so the block checks the files with `llama_logits`, a forward pass written from `modeling_llama.py`. For the series' 124M model the configuration reads:

```python norun
# config.json for the series' 124M model (Module 9), saved in bf16: the fields the compute block's llama_config
# writes, which are LlamaConfig's in transformers 5.27.1 (src/transformers/models/llama/configuration_llama.py)
config = {
    "architectures": ["LlamaForCausalLM"], "model_type": "llama",
    "vocab_size": 50304,                 # GPT-2's 50,257 tokens, padded to a multiple of 64
    "hidden_size": 768, "intermediate_size": 2048, "num_hidden_layers": 12,
    "num_attention_heads": 12, "num_key_value_heads": 12, "head_dim": 64,
    "hidden_act": "silu",                # SwiGLU: down_proj(silu(gate_proj(x)) * up_proj(x))
    "max_position_embeddings": 1024, "rms_norm_eps": 1e-5,
    "rope_parameters": {"rope_type": "default", "rope_theta": 10000.0},   # q_proj and k_proj rows permuted
    "tie_word_embeddings": True,         # lm_head.weight is not stored
    "attention_bias": False, "mlp_bias": False,
    "bos_token_id": 50256, "eos_token_id": 50256,   # GPT-2's <|endoftext|>
    "dtype": "bfloat16",                 # what from_pretrained's default dtype="auto" loads
}
weights = {name: w.bfloat16() for name, w in weights.items()}   # before safetensors_bytes: 247,174,656 bytes of data

# the reader's side, with transformers 5.27.1
from transformers import AutoModelForCausalLM, AutoTokenizer
model = AutoModelForCausalLM.from_pretrained("release/")    # LlamaForCausalLM, 123,587,328 parameters, bf16
tokenizer = AutoTokenizer.from_pretrained("release/")
```

::: example The 124M model on disk
The series' 124M model stores 110 tensors: the embedding, nine for each of the 12 blocks (four attention matrices, three MLP matrices and two norm gains) and the final norm. Its 123,587,328 numbers take 494,349,312 bytes in float32, 494 MB, and 247,174,656 in bf16, 247 MB; for float32 the block's padded JSON header adds 12,224 bytes plus an 8-byte length field. Untied, the output layer would add another 50,304 × 768 matrix, 154,533,888 bytes in float32. Module 9's full checkpoint, with Adam's two moments, holds 12 bytes per parameter, 1.48 GB: a float32 release is a third of it and a bf16 release a sixth. Exercise 11.2 writes the start of the header.
```check
N124_ = 123587328
same(1 + 12*(4 + 3 + 2) + 1, 110)
same(4*N124_, 494349312)
same(2*N124_, 247174656)
same(50304*768*4, 154533888)
rounds(Rational(12*N124_, 10**9), "1.48")
same(Rational(4*N124_, 12*N124_), Rational(1, 3))
same(Rational(2*N124_, 12*N124_), Rational(1, 6))
import json
import math
parts124_ = {"self_attn.q_proj": [768, 768], "self_attn.k_proj": [768, 768], "self_attn.v_proj": [768, 768],
             "self_attn.o_proj": [768, 768], "mlp.gate_proj": [2048, 768], "mlp.up_proj": [2048, 768],
             "mlp.down_proj": [768, 2048], "input_layernorm": [768], "post_attention_layernorm": [768]}
shapes124_ = {"model.embed_tokens.weight": [50304, 768], "model.norm.weight": [768]}
shapes124_.update({f"model.layers.{i_}.{k_}.weight": v_ for i_ in range(12) for k_, v_ in parts124_.items()})
head124_, off124_ = {"__metadata__": {"format": "pt"}}, 0
for k_ in sorted(shapes124_):
    size124_ = 4*math.prod(shapes124_[k_])
    head124_[k_] = {"dtype": "F32", "shape": shapes124_[k_], "data_offsets": [off124_, off124_ + size124_]}
    off124_ += size124_
text124_ = json.dumps(head124_, separators=(",", ":"))
same(len(shapes124_), 110)
same(off124_, 494349312)
same(len(text124_) + (-len(text124_) % 8), 12224)
```
:::

A **model card** (Mitchell and others, 2019) says what a model is for and how it was measured, in nine sections: model details (who made it, when, what kind of model, its licence), intended use (and uses out of scope), factors (the groups and conditions across which its performance may vary), metrics, evaluation data, training data, quantitative analyses, ethical considerations, and caveats and recommendations. On the Hugging Face Hub the card is the folder's `README.md`, and a YAML block at its top carries the part that machines read: `license`, `datasets`, `language`, `library_name`, `pipeline_tag`, `base_model` and evaluation results (`ModelCardData` in huggingface_hub). The compute block writes a card for its model, with the numbers of its own runs.

A **datasheet** (Gebru and others, 2021) does the same for a data set, in seven groups of questions that follow its life: motivation, composition, collection process, preprocessing (with cleaning and labelling), uses, distribution, and maintenance. For a pretraining corpus the answer on composition is the manifest of [Foundation Models, Module 9](../llm/module_09_EN.html#documentation): every source with its snapshot, licence, filters and token count. [FineWeb-Edu's own card](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu) answers for the collection: an educational-quality classifier, trained on scores that Llama 3 70B Instruct gave to FineWeb pages (500,000 by the card, 460,000 by the paper, as Module 2 says), kept pages with a rounded score of 3 or more on a scale of 0 to 5, which removed 92% of FineWeb. For the series' corpus:

| Question | The series' sample |
|---|---|
| Motivation | Examples that run offline |
| Composition | The first 2,000 documents of one FineWeb-Edu shard: id, URL, score, text |
| Collection | Common Crawl pages, kept by FineWeb-Edu's classifier at a rounded score of 3 or more |
| Preprocessing | Split by a hash of each id; tokenizer trained on the training split (Module 2) |
| Uses | Teaching; too small for a model anyone relies on |
| Distribution | ODC-By 1.0 and Common Crawl's terms; attribution in `data/DATA.md` |
| Maintenance | Fixed with the series |

The licence says what others may do with the model. FineWeb-Edu is released under the Open Data Commons Attribution License (ODC-By) 1.0, and its use is also subject to Common Crawl's terms of use. The series' sample is redistributed under the same terms, with the attribution in `data/DATA.md`. Check that you can grant the proposed rights for the weights, then record their licence in the [model card](https://huggingface.co/docs/hub/model-cards)'s `license` field with one of the Hub's identifiers (`apache-2.0`, `odc-by` and others), or as `other` with a `license_name` and the text in a `LICENSE` file. Whether a model is a work derived from its training data is a legal question, unsettled and different from country to country ([Foundation Models, Module 9](../llm/module_09_EN.html#documentation)). What a release can always do is name every data set it was trained on, with its licence, in the card and the datasheet. The compute block's card says Apache 2.0, as an example.

::: compute Score, check and release Module 4's run
The core's data, model and training code, with Module 4's log line (training losses to 2 decimals); Module 4's run used no μP, so those additions are left out, and so are `generate` and the helpers for several processes. Four additions are marked "Module 11": a multiple-choice scorer that tokenizes and scores as lm-evaluation-harness does, a 13-gram contamination check, a safetensors writer and reader, and an export to Hugging Face's Llama layout with a forward pass written from transformers' `modeling_llama.py` to check it. The run is Module 4's, with its seeds: the width-32 model, 640 steps of 16 × 64 tokens, WSD at $2^{-8}$, clipping at 1 and a z-loss of $10^{-4}$. At the steps where runs of 120, 240 and 480 steps would start their decays, a checkpoint goes into a fresh model that decays as such a run would, and a law through those three runs predicts the full one. The test comes from the held-out documents: each item is a sentence of 10 to 40 words cut after half its words, with the 40 tokens before the cut as context, the rest of the sentence as the right ending, and the endings of three sentences from other documents as the wrong ones. One item made from a training document is planted for the contamination check to find. The 640-step model is scored by four rules and every run by the best, with 95% Wilson intervals. Then the model is exported, read back into a fresh model, and its card printed. The label “clean” in the output means no matching 13-gram in the context plus correct ending. The distractors are outside this check. The block picks the highest-scoring rule on the same 254 items it reports and takes up to three items per document. Its Wilson intervals are illustrative item-level intervals. For a confirmatory comparison, choose the rule on separate development data and account for dependence between questions from the same document, for example by resampling documents.
```python
import atexit
import contextlib
import gzip
import io
import json
import math
import os
import random
import re
import shutil
import sys
import tempfile
import time
import zlib
from dataclasses import dataclass, replace

import numpy as np
import torch
import torch.distributed as dist
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]


# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:   # Module 4: the training loss to 2 decimals, which reproduces on other CPUs
            print(f"step {stats['step']:4d}  loss {stats['loss']:.2f}  grad norm {stats['grad_norm']:.2f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]




# --------------------------------------------------------------------- Module 11: multiple-choice scoring

SENTENCE = re.compile(r"[A-Z][^.!?\n]*[.!?](?=\s|$)")   # from a capital letter to . ! or ?, within one line


def candidates(docs, tok, context=40, longest=24):
    """Cloze candidates from documents: every sentence of 10 to 40 words, cut after half its words. The
    context is the 40 tokens before the cut, as text, and the ending the rest of the sentence, from the space
    before its next word. Endings longer than 24 tokens are skipped, and so are cuts with fewer than 40
    tokens before them or whose 40 tokens do not survive decoding and encoding again."""
    out = []
    for d, doc in enumerate(docs):
        text = doc["text"]
        for m in SENTENCE.finditer(text):
            words = list(re.finditer(r"\S+", m.group()))
            if not 10 <= len(words) <= 40:
                continue
            cut = m.start() + words[len(words) // 2 - 1].end()
            ending = text[cut:m.end()]
            if ending[0] != " " or ending[1].isspace() or len(tok.encode(ending).ids) > longest:
                continue
            ids = tok.encode(text[max(0, cut - 600):cut]).ids[-context:]   # 600 characters hold 40 tokens and more
            before = tok.decode(ids)   # the context as text, which must encode back to the same 40 tokens
            if len(ids) == context and tok.encode(before).ids == ids:
                out.append({"doc": d, "before": before, "ending": ending})
    return out


def encode_pair(tok, context, continuation):
    """lm-evaluation-harness's split of a pair into tokens (_encode_pair): encode the whole text, and take
    the continuation's tokens as those after the context's own encoding. (The harness first moves a context's
    trailing spaces to the continuation; these contexts end in a word.)"""
    context_ids = tok.encode(context).ids
    return context_ids, tok.encode(context + continuation).ids[len(context_ids):]


def make_item(cand, pool, rng, tok):
    """One item: a candidate's context, its own ending, and three endings of other documents' sentences, with
    the right one at a random position. Every ending is tokenized after the item's context."""
    wrong = []
    while len(wrong) < 3:
        other = rng.choice(pool)
        if other["doc"] != cand["doc"] and other["ending"] not in wrong + [cand["ending"]]:
            wrong.append(other["ending"])
    gold = rng.randrange(4)
    endings = wrong[:gold] + [cand["ending"]] + wrong[gold:]
    pairs = [encode_pair(tok, cand["before"], e) for e in endings]
    return {"text": cand["before"], "context": pairs[0][0], "endings": endings, "ending_ids": [e for _, e in pairs],
            "gold": gold}


@torch.no_grad()
def continuation_logprobs(model, rows, batch_size=64):
    """The summed log-probability of each row's continuation given its context: rows of (context ids,
    continuation ids), right-padded into batches, since padding after a row's last token changes nothing
    before it in a causal model."""
    was_training = model.training
    model.eval()
    out = []
    for first in range(0, len(rows), batch_size):
        chunk = rows[first:first + batch_size]
        x = torch.zeros(len(chunk), max(len(c) + len(e) for c, e in chunk) - 1, dtype=torch.long)
        for r, (c, e) in enumerate(chunk):
            x[r, :len(c) + len(e) - 1] = torch.tensor((c + e)[:-1])
        logp = torch.log_softmax(model(x).float(), dim=-1)
        for r, (c, e) in enumerate(chunk):
            out.append(logp[r, torch.arange(len(c) - 1, len(c) + len(e) - 1), torch.tensor(e)].sum().item())
    model.train(was_training)
    return np.array(out)


def scores(model, items, eot):
    """Each item's four endings scored under four rules: the summed log-probability (the harness's acc), the
    same divided by the ending's tokens, divided by its characters without the leading space (the harness's
    acc_norm), and minus its log-probability after end-of-text alone (acc_mutual_info, whose empty context
    the harness fills with a prefix token, here end-of-text). Returns the scores and the right endings."""
    rows = [(it["context"], e) for it in items for e in it["ending_ids"]]
    total = continuation_logprobs(model, rows).reshape(-1, 4)
    alone = continuation_logprobs(model, [([eot], e) for _, e in rows]).reshape(-1, 4)
    tokens = np.array([[len(e) for e in it["ending_ids"]] for it in items])
    chars = np.array([[len(e) - 1 for e in it["endings"]] for it in items])
    rules = {"sum (acc)": total, "per token": total / tokens, "per character (acc_norm)": total / chars,
             "pmi (acc_mutual_info)": total - alone}
    return rules, np.array([it["gold"] for it in items])


def wilson(k, n, z=1.96):
    """A 95% interval for a proportion k/n (Foundation Models, Module 13)."""
    centre = (k / n + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half


# ------------------------------------------------------------------------- Module 11: contamination check

def grams(text, n=13):
    """GPT-3's n-grams for decontamination: lowercase words split on whitespace, punctuation removed."""
    words = re.sub(r"[^\w\s]", "", text.lower()).split()
    return words, [" ".join(words[i:i + n]) for i in range(len(words) - n + 1)]


def contamination(queries, docs, n=13):
    """For each query, the share of its words inside an n-gram that also occurs in the documents; and how
    many distinct n-grams the queries have and how many the documents gave. Like the harness's
    decontaminate.py, it collects the queries' n-grams and scans the documents for them, so the corpus's
    own n-grams are never held in memory."""
    wanted = set().union(*(grams(q, n)[1] for q in queries))
    found, scanned = set(), 0
    for doc in docs:
        doc_grams = grams(doc["text"], n)[1]
        scanned += len(doc_grams)
        found.update(wanted.intersection(doc_grams))
    shares = []
    for q in queries:
        words, qg = grams(q, n)
        covered = np.zeros(len(words), dtype=bool)
        for i, g in enumerate(qg):
            if g in found:
                covered[i:i + n] = True
        shares.append(covered.mean() if len(words) else 0.0)
    return np.array(shares), len(wanted), scanned


# ----------------------------------------------------------------------------------- Module 11: release

DTYPES = {torch.int64: "I64", torch.float32: "F32", torch.bfloat16: "BF16", torch.float16: "F16"}   # the library's order


def safetensors_bytes(tensors, metadata=None):
    """The safetensors format: 8 bytes holding the header's length as a little-endian unsigned 64-bit
    integer, the header (JSON: each tensor's dtype, shape and [begin, end) offsets in the data, padded with
    spaces to a multiple of 8 bytes, as the library pads it), then the tensors' bytes, row-major and
    little-endian, one after another with no gaps. As the library does, tensors go by dtype, the widest
    first, which keeps every tensor aligned to its own size, and then by name."""
    assert sys.byteorder == "little"
    header, chunks, offset = {}, [], 0
    if metadata:
        header["__metadata__"] = metadata
    for name in sorted(tensors, key=lambda k: (list(DTYPES).index(tensors[k].dtype), k)):
        t = tensors[name].detach().contiguous().cpu()
        raw = t.reshape(-1).view(torch.uint8).numpy().tobytes()
        header[name] = {"dtype": DTYPES[t.dtype], "shape": list(t.shape), "data_offsets": [offset, offset + len(raw)]}
        chunks.append(raw)
        offset += len(raw)
    text = json.dumps(header, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 8)
    return len(text).to_bytes(8, "little") + text + b"".join(chunks)


def read_safetensors(blob):
    """Tensors from safetensors bytes, checking what the format promises: a JSON header starting with "{",
    offsets that tile the data exactly, and sizes that match each dtype and shape."""
    n = int.from_bytes(blob[:8], "little")
    header = json.loads(blob[8:8 + n])
    assert blob[8:9] == b"{" and n <= 100_000_000
    metadata = header.pop("__metadata__", None)
    data, out, end = memoryview(blob)[8 + n:], {}, 0
    dtypes = {v: k for k, v in DTYPES.items()}
    for name, info in sorted(header.items(), key=lambda kv: kv[1]["data_offsets"]):
        begin, stop = info["data_offsets"]
        dtype = dtypes[info["dtype"]]
        assert begin == end and stop - begin == math.prod(info["shape"]) * dtype.itemsize
        out[name] = torch.frombuffer(bytearray(data[begin:stop]), dtype=dtype).reshape(info["shape"])
        end = stop
    assert end == len(data), "the data must be covered exactly, with no holes"
    return out, metadata


def permute_halves(w, heads):
    """Reorder each head's rows from the core's RoPE pairs (2i, 2i+1) to the pairs (i, i + head width/2)
    that Hugging Face's rotate_half turns. Queries and keys are permuted alike, so q.k is unchanged."""
    return w.view(heads, -1, 2, w.size(1)).transpose(1, 2).reshape(w.shape)


def unpermute_halves(w, heads):
    return w.view(heads, 2, -1, w.size(1)).transpose(1, 2).reshape(w.shape)


def llama_names(cfg):
    """The core's parameter names and the names transformers' LlamaForCausalLM uses (modeling_llama.py,
    transformers 5.27.1). With tied embeddings the output layer is not stored: tie_word_embeddings rebuilds it."""
    names = {"tok_emb.weight": "model.embed_tokens.weight", "norm.weight": "model.norm.weight"}
    for i in range(cfg.layers):
        b, m = f"blocks.{i}.", f"model.layers.{i}."
        names.update({b + "attn.wq.weight": m + "self_attn.q_proj.weight", b + "attn.wk.weight": m + "self_attn.k_proj.weight",
                      b + "attn.wv.weight": m + "self_attn.v_proj.weight", b + "attn.wo.weight": m + "self_attn.o_proj.weight",
                      b + "mlp.w1.weight": m + "mlp.gate_proj.weight", b + "mlp.w3.weight": m + "mlp.up_proj.weight",
                      b + "mlp.w2.weight": m + "mlp.down_proj.weight",
                      b + "norm1.weight": m + "input_layernorm.weight", b + "norm2.weight": m + "post_attention_layernorm.weight"})
    if not cfg.tied:
        names["head.weight"] = "lm_head.weight"
    return names


def llama_config(model, eot):
    """config.json for a Llama-style loader: the fields of transformers 5.27.1's LlamaConfig."""
    cfg = model.cfg
    assert (cfg.norm, cfg.pos, cfg.mlp, cfg.bias) == ("rmsnorm-pre", "rope", "swiglu", False), "not a Llama block"
    return {"architectures": ["LlamaForCausalLM"], "model_type": "llama",
            "vocab_size": cfg.vocab, "hidden_size": cfg.width, "intermediate_size": model.blocks[0].mlp.w1.out_features,
            "num_hidden_layers": cfg.layers, "num_attention_heads": cfg.heads, "num_key_value_heads": cfg.kv_heads,
            "head_dim": cfg.width // cfg.heads, "hidden_act": "silu", "max_position_embeddings": cfg.context,
            "rms_norm_eps": 1e-5, "rope_parameters": {"rope_type": "default", "rope_theta": cfg.rope_base},
            "tie_word_embeddings": cfg.tied, "attention_bias": False, "mlp_bias": False,
            "bos_token_id": eot, "eos_token_id": eot, "dtype": "float32"}


def export(model, tok, folder, card):
    """Write the model as Hugging Face expects a Llama-style model: config.json, model.safetensors (with the
    metadata transformers writes), tokenizer.json and tokenizer_config.json, and the model card as README.md."""
    eot = tok.token_to_id(EOT)
    state = model.state_dict()
    weights = {hf: state[core] for core, hf in llama_names(model.cfg).items()}
    for core, heads in (("attn.wq.weight", model.cfg.heads), ("attn.wk.weight", model.cfg.kv_heads)):
        for i in range(model.cfg.layers):
            hf = llama_names(model.cfg)[f"blocks.{i}.{core}"]
            weights[hf] = permute_halves(weights[hf], heads)
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, "model.safetensors"), "wb") as f:
        f.write(safetensors_bytes(weights, {"format": "pt"}))
    with open(os.path.join(folder, "config.json"), "w") as f:
        json.dump(llama_config(model, eot), f, indent=2)
    tok.save(os.path.join(folder, "tokenizer.json"))
    with open(os.path.join(folder, "tokenizer_config.json"), "w") as f:
        json.dump({"tokenizer_class": "PreTrainedTokenizerFast", "bos_token": EOT, "eos_token": EOT,
                   "model_max_length": model.cfg.context, "clean_up_tokenization_spaces": False}, f, indent=2)
    with open(os.path.join(folder, "README.md"), "w") as f:
        f.write(card)


def load_exported(folder):
    """A fresh core model from the exported files alone: the configuration from config.json, the weights
    from model.safetensors with the query and key rows put back in the core's order."""
    with open(os.path.join(folder, "config.json")) as f:
        c = json.load(f)
    cfg = GPTConfig(vocab=c["vocab_size"], context=c["max_position_embeddings"], width=c["hidden_size"],
                    layers=c["num_hidden_layers"], heads=c["num_attention_heads"], kv_heads=c["num_key_value_heads"],
                    hidden=c["intermediate_size"], rope_base=c["rope_parameters"]["rope_theta"], tied=c["tie_word_embeddings"])
    with open(os.path.join(folder, "model.safetensors"), "rb") as f:
        weights, _ = read_safetensors(f.read())
    torch.manual_seed(1)   # other initial weights: loading must replace every one of them
    model = GPT(cfg)
    state = {core: weights[hf] for core, hf in llama_names(cfg).items()}
    for i in range(cfg.layers):
        state[f"blocks.{i}.attn.wq.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wq.weight"], cfg.heads)
        state[f"blocks.{i}.attn.wk.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wk.weight"], cfg.kv_heads)
    if cfg.tied:
        state["head.weight"] = state["tok_emb.weight"]
    model.load_state_dict(state)
    return model, c


@torch.no_grad()
def llama_logits(w, c, idx):
    """Logits from the exported weights, computed the way transformers' modeling_llama.py does: RMSNorm in
    float32, RoPE as cos and sin of cat(freqs, freqs) applied with rotate_half, attention as an explicit
    softmax, the SwiGLU as down_proj(silu(gate_proj(x)) * up_proj(x))."""
    hd, B, T = c["head_dim"], idx.size(0), idx.size(1)
    inv_freq = 1.0 / (c["rope_parameters"]["rope_theta"] ** (torch.arange(0, hd, 2, dtype=torch.float) / hd))
    freqs = torch.arange(T, dtype=torch.float)[:, None] * inv_freq
    cos, sin = torch.cat((freqs, freqs), dim=-1).cos(), torch.cat((freqs, freqs), dim=-1).sin()
    rms = lambda x, g: g * (x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + c["rms_norm_eps"]))
    rotate_half = lambda x: torch.cat((-x[..., hd // 2:], x[..., :hd // 2]), dim=-1)
    mask = torch.full((T, T), float("-inf")).triu(1)
    x = w["model.embed_tokens.weight"][idx]
    for i in range(c["num_hidden_layers"]):
        p = f"model.layers.{i}."
        h = rms(x, w[p + "input_layernorm.weight"])
        q, k, v = ((h @ w[p + f"self_attn.{n}_proj.weight"].T).view(B, T, -1, hd).transpose(1, 2) for n in "qkv")
        q, k = q * cos + rotate_half(q) * sin, k * cos + rotate_half(k) * sin
        k = k.repeat_interleave(q.size(1) // k.size(1), dim=1)   # grouped-query attention: repeat_kv
        v = v.repeat_interleave(q.size(1) // v.size(1), dim=1)
        a = torch.softmax(q @ k.transpose(-1, -2) * hd ** -0.5 + mask, dim=-1)
        x = x + (a @ v).transpose(1, 2).reshape(B, T, -1) @ w[p + "self_attn.o_proj.weight"].T
        h = rms(x, w[p + "post_attention_layernorm.weight"])
        x = x + (F.silu(h @ w[p + "mlp.gate_proj.weight"].T) * (h @ w[p + "mlp.up_proj.weight"].T)) @ w[p + "mlp.down_proj.weight"].T
    head = w["model.embed_tokens.weight"] if c["tie_word_embeddings"] else w["lm_head.weight"]
    return rms(x, w["model.norm.weight"]) @ head.T


# ------------------------------------------------------------------------------- this lesson's runs

data = prepare_data(vocab_size=1024)   # Module 4's small vocabulary, so that the blocks hold most of the weights
train_docs, val_docs = split_documents(read_documents())
tok, eot, V, T = data.tokenizer, data.tokenizer.token_to_id(EOT), 1024, 64

# 1. Module 4's run (width 32, 640 steps of 16 x 64 tokens, WSD), with decays branched off its stable phase at
#    the points where runs of 120, 240 and 480 steps would start theirs: four runs for 1.26 runs' steps
cfg = GPTConfig(vocab=V, context=T, width=32, layers=2, heads=2, kv_heads=2)
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
torch.manual_seed(0)
model = GPT(cfg)
opt, loader = make_optimizer(model, tc), Loader(data.train, 16, T, seed=1)
runs, step = {}, 0
for steps in (120, 240, 480):
    start = steps - round(tc.decay_frac * steps)   # where a run of this length starts its decay
    train(model, opt, loader, tc, start=step, stop=start)
    step = start
    saved = io.BytesIO()
    save_checkpoint(saved, model, opt, loader, step)
    saved.seek(0)
    torch.manual_seed(1)   # other initial weights and another loader seed: the checkpoint must replace them
    short = GPT(cfg)
    short_opt, short_loader = make_optimizer(short, tc), Loader(data.train, 16, T, seed=2)
    load_checkpoint(saved, short, short_opt, short_loader)
    train(short, short_opt, short_loader, replace(tc, steps=steps), start=step)   # the decay of a shorter run
    runs[steps] = short
train(model, opt, loader, tc, start=step)
runs[640] = model
held = {steps: evaluate(m, data.val, data.token_bytes, T, max_windows=128) for steps, m in runs.items()}
print(f"width 32, {model.num_params():,} parameters; held-out loss after each run's decay (128 windows of {T} tokens)")
for steps, r in held.items():
    print(f"  {steps:3d} steps, {steps * 16 * T:7,} tokens: {r['loss']:.3f} nats/token, {r['bpb']:.3f} bits/byte")

# 2. The scaling-law check: fit L(D) = E + B / D^beta through the three short runs, whose lengths double,
#    and predict the full run
L1, L2, L3 = (held[steps]["loss"] for steps in (120, 240, 480))
beta = math.log2((L1 - L2) / (L2 - L3))   # each doubling of the tokens divides the gain by 2^beta
E = L3 - (L2 - L3) / (2**beta - 1)        # the floor: what the remaining doublings add up to
predicted = E + (L3 - E) * (480 / 640) ** beta
print(f"fit to 120, 240, 480 steps: beta {beta:.2f}, E {E:.2f} nats/token; predicted for 640 steps {predicted:.2f}, "
      f"measured {held[640]['loss']:.3f}")   # 2 decimals: the fit magnifies the losses' last digits

# 3. A multiple-choice test from held-out documents: which ending finishes the sentence? Plus one item made
#    from a training document, to be caught by the contamination check
rng = random.Random(0)
pool = candidates(val_docs, tok)
by_doc = {}
for cand in pool:
    by_doc.setdefault(cand["doc"], []).append(cand)
items = [make_item(cand, pool, rng, tok) for d in sorted(by_doc)
         for cand in rng.sample(by_doc[d], min(3, len(by_doc[d])))]   # up to 3 items per document
planted = make_item(dict(candidates(train_docs[:1], tok)[0], doc=-1), pool, rng, tok)
print(f"{len(items)} items from {len(by_doc)} of the {len(val_docs)} held-out documents ({len(pool)} candidate sentences), "
      f"4 endings each; context {len(items[0]['context'])} tokens")
it = items[0]
print(f"  item 1, after ...{it['text'][-40:]!r}:")
for i, e in enumerate(it["endings"]):
    print(f"    {'*' if i == it['gold'] else ' '} {e!r}")

# 4. Decontamination: 13-gram overlap of every item (context and right ending) with the training split
queries = [x["text"] + x["endings"][x["gold"]] for x in items + [planted]]
share, distinct, scanned = contamination(queries, train_docs)
flagged = np.flatnonzero(share > 0)
print(f"13-gram check: {distinct:,} distinct 13-grams in the {len(queries)} items, looked up among the {scanned:,} "
      f"of the {len(train_docs):,} training documents; items flagged: {len(flagged)}")
for i in flagged:
    print(f"  item {i + 1}{' (the planted one)' if i == len(items) else ''}: {share[i]:.0%} of its words in a shared 13-gram")
clean = [x for i, x in enumerate(items) if share[i] == 0]

# 5. Scoring: the full run under four rules, with Wilson intervals; then every run under the best rule
rules, gold = scores(model, clean, eot)
right = {rule: s.argmax(1) == gold for rule, s in rules.items()}
n = len(clean)
print(f"640-step model on the {n} clean items, chance 0.250:")
print("  rule                        accuracy   95% interval   harness stderr")
for rule, r in right.items():
    low, high = wilson(r.sum(), n)
    stderr = r.std(ddof=1) / math.sqrt(n)   # what lm-evaluation-harness reports for a mean: sample std / sqrt(n)
    print(f"  {rule:26s}  {r.mean():8.3f}   {low:.3f}-{high:.3f}   {stderr:.4f}")
lengths = np.array([[len(e) for e in x["ending_ids"]] for x in clean])
shortest = lengths == lengths.min(1, keepdims=True)
print(f"  endings of the fewest tokens: chosen by the sum in {shortest[np.arange(n), rules['sum (acc)'].argmax(1)].sum()} "
      f"items, the right ending in {shortest[np.arange(n), gold].sum()}")
best = max(right, key=lambda rule: right[rule].mean())
print(f"each run's final model: accuracy by {best}, and the right ending's mean log-probability per character")
for steps, m in runs.items():
    rs, _ = scores(m, clean, eot)
    r = rs[best].argmax(1) == gold
    low, high = wilson(r.sum(), n)
    per_char = rs["per character (acc_norm)"][np.arange(n), gold].mean()
    print(f"  {steps:3d} steps: {held[steps]['bpb']:.3f} bits/byte, accuracy {r.mean():.3f} ({low:.3f}-{high:.3f}), "
          f"log-probability {per_char:.3f} nats/character")

# 6. Release: export in Hugging Face's Llama layout, read it back into a fresh model, and compare
folder = tempfile.mkdtemp(prefix="release-")
atexit.register(shutil.rmtree, folder, ignore_errors=True)
acc, (low, high) = right[best].mean(), wilson(right[best].sum(), n)
card = f"""---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 11: a width-32 rehearsal model

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), {cfg.layers} layers, width {cfg.width}, {cfg.heads} heads,
vocabulary {V}, context {T}: {model.num_params():,} parameters. Trained on CPU with the series' project code. Licence: Apache 2.0.
## Intended use
Teaching: a model to test an evaluation and release pipeline end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way cloze test with a 95% Wilson interval.
## Evaluation data
{n} items from {len(by_doc)} held-out FineWeb-Edu documents (split by a hash of the document id), after removing
the items that share a 13-gram with the training split ({len(flagged)}).
## Training data
{len(train_docs):,} documents of a 2,000-document FineWeb-Edu sample ({len(data.train):,} tokens); {640 * 16 * T:,} tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use. See the corpus datasheet.
## Quantitative analyses
Held-out: {held[640]['bpb']:.3f} bits/byte on 128 windows of {T} tokens. Cloze test, {best}: {acc:.3f} ({low:.3f}-{high:.3f}); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model is too small to produce reliable text.
## Caveats and recommendations
Scores at this scale are near chance on standard benchmarks; use held-out loss and cloze-style items.
"""
export(model, tok, folder, card)
sizes = {name: os.path.getsize(os.path.join(folder, name)) for name in sorted(os.listdir(folder))}
print("exported: " + ", ".join(f"{name} {size:,} bytes" for name, size in sizes.items()))
with open(os.path.join(folder, "model.safetensors"), "rb") as f:
    blob = f.read()
weights, metadata = read_safetensors(blob)
print(f"  model.safetensors: header {int.from_bytes(blob[:8], 'little'):,} bytes, {len(weights)} tensors, "
      f"{sum(t.numel() for t in weights.values()):,} numbers, metadata {metadata}")
print("  " + blob[8:8 + 160].decode() + " ...")
fresh, hf_cfg = load_exported(folder)
probe = torch.from_numpy(data.val[:8 * T].astype(np.int64).reshape(8, T))
model.eval()
fresh.eval()
with torch.no_grad():
    ours, theirs = model(probe), fresh(probe)
print("fresh model from the files: logits identical to the trained model's:", torch.equal(ours, theirs))
print("logits computed as transformers' Llama computes them, from the files: within 1e-5:",
      (llama_logits(weights, hf_cfg, probe) - ours).abs().max().item() < 1e-5)
unpermuted = dict(weights)   # the same files with the query and key rows left as the core holds them
for i in range(cfg.layers):
    for name, heads in (("q_proj", cfg.heads), ("k_proj", cfg.kv_heads)):
        key = f"model.layers.{i}.self_attn.{name}.weight"
        unpermuted[key] = unpermute_halves(weights[key], heads)
for label, w in (("as exported", weights), ("with q and k left in the core's order", unpermuted)):
    logits = llama_logits(w, hf_cfg, probe)
    loss = F.cross_entropy(logits[:, :-1].flatten(0, 1), probe[:, 1:].flatten()).item()
    print(f"  Llama-style loss on 8 held-out windows, {label}: {loss:.3f} nats/token")
from tokenizers import Tokenizer
reread = Tokenizer.from_file(os.path.join(folder, "tokenizer.json"))
print("tokenizer.json read back: same ids on every held-out document:",
      all(reread.encode(d["text"]).ids == tok.encode(d["text"]).ids for d in val_docs))
print(card)
```
```output
width 32, 59,552 parameters; held-out loss after each run's decay (128 windows of 64 tokens)
  120 steps, 122,880 tokens: 5.886 nats/token, 3.337 bits/byte
  240 steps, 245,760 tokens: 5.173 nats/token, 2.934 bits/byte
  480 steps, 491,520 tokens: 4.696 nats/token, 2.663 bits/byte
  640 steps, 655,360 tokens: 4.567 nats/token, 2.590 bits/byte
fit to 120, 240, 480 steps: beta 0.58, E 3.73 nats/token; predicted for 640 steps 4.55, measured 4.567
254 items from 91 of the 97 held-out documents (1081 candidate sentences), 4 endings each; context 40 tokens
  item 1, after ...'lled cocoa plum. It is made into a sweet':
      ' claim for the paramount empire of his own nation.'
      ' miracle when it was built in the 1960s.'
      ' in the case of information leakage when there are smudges or worn keys?'
    * ' conserve which is largely exported from Cuba.'
13-gram check: 3,310 distinct 13-grams in the 255 items, looked up among the 1,512,713 of the 1,903 training documents; items flagged: 1
  item 255 (the planted one): 95% of its words in a shared 13-gram
640-step model on the 254 clean items, chance 0.250:
  rule                        accuracy   95% interval   harness stderr
  sum (acc)                      0.224   0.177-0.280   0.0262
  per token                      0.291   0.239-0.350   0.0286
  per character (acc_norm)       0.311   0.257-0.370   0.0291
  pmi (acc_mutual_info)          0.406   0.347-0.467   0.0309
  endings of the fewest tokens: chosen by the sum in 215 items, the right ending in 60
each run's final model: accuracy by pmi (acc_mutual_info), and the right ending's mean log-probability per character
  120 steps: 3.337 bits/byte, accuracy 0.311 (0.257-0.370), log-probability -2.238 nats/character
  240 steps: 2.934 bits/byte, accuracy 0.331 (0.276-0.391), log-probability -1.977 nats/character
  480 steps: 2.663 bits/byte, accuracy 0.346 (0.291-0.407), log-probability -1.789 nats/character
  640 steps: 2.590 bits/byte, accuracy 0.406 (0.347-0.467), log-probability -1.739 nats/character
exported: README.md 1,537 bytes, config.json 553 bytes, model.safetensors 240,272 bytes, tokenizer.json 53,365 bytes, tokenizer_config.json 181 bytes
  model.safetensors: header 2,056 bytes, 20 tensors, 59,552 numbers, metadata {'format': 'pt'}
  {"__metadata__":{"format":"pt"},"model.embed_tokens.weight":{"dtype":"F32","shape":[1024,32],"data_offsets":[0,131072]},"model.layers.0.input_layernorm.weight": ...
fresh model from the files: logits identical to the trained model's: True
logits computed as transformers' Llama computes them, from the files: within 1e-5: True
  Llama-style loss on 8 held-out windows, as exported: 4.822 nats/token
  Llama-style loss on 8 held-out windows, with q and k left in the core's order: 4.907 nats/token
tokenizer.json read back: same ids on every held-out document: True
---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 11: a width-32 rehearsal model

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), 2 layers, width 32, 2 heads,
vocabulary 1024, context 64: 59,552 parameters. Trained on CPU with the series' project code. Licence: Apache 2.0.
## Intended use
Teaching: a model to test an evaluation and release pipeline end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way cloze test with a 95% Wilson interval.
## Evaluation data
254 items from 91 held-out FineWeb-Edu documents (split by a hash of the document id), after removing
the items that share a 13-gram with the training split (1).
## Training data
1,903 documents of a 2,000-document FineWeb-Edu sample (3,818,871 tokens); 655,360 tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use. See the corpus datasheet.
## Quantitative analyses
Held-out: 2.590 bits/byte on 128 windows of 64 tokens. Cloze test, pmi (acc_mutual_info): 0.406 (0.347-0.467); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model is too small to produce reliable text.
## Caveats and recommendations
Scores at this scale are near chance on standard benchmarks; use held-out loss and cloze-style items.
```
:::

The run is Module 4's to the last digit, 4.567 nats per token and 2.590 bits per byte, and the three branches cost 168 steps, about a quarter of it. Each doubling of the tokens bought less than the one before, 0.713 nats and then 0.477, and the law using the three short runs' printed losses predicted 4.548 for the full run, 0.019 better than it measured. That looks like a passed check, and it is partly luck. Rerun with four other seeds for the weights and the batches, the same fit predicted from 0.003 too high to 0.068 too low, while the five seeds' final losses spread over 0.083, from 4.567 to 4.650. Three points fix the curve exactly and leave no residual to warn of a misfit, and in some seeds the 120-step run is still in the steep early fall, where the gains barely shrink and the fitted floor plunges. At this scale the check catches a fault of a few tenths of a nat, not a shortfall of a few hundredths. A real check fits more runs than it has parameters, in the range where the law holds, and knows the spread between seeds.

The contamination check flagged one item, the planted one, with 95% of its words inside 13-grams shared with the training split; none of the held-out items shared a 13-gram with the training split. Splitting by document (Module 2) keeps the two apart, but not text that several documents carry, which is why the check runs anyway. With other seeds for the items, two of five samples drew a held-out sentence that it flagged: the disclaimer of a licensed medical encyclopedia, "Any duplication or distribution of the information contained herein is strictly prohibited", which two training pages from other hospitals' sites carry too. GPT-3's team found legal boilerplate among the 13-grams that matched more than ten training documents and ignored those; the matching text here occurs in two training documents, so that exception would not apply. The scoring rules also differ. The sum chose the right ending 22.4% of the time, no better than chance: it chose an ending of the fewest tokens in 215 of the 254 items, while the right ending was one in only 60. Dividing by tokens or characters lifts it to 29.1% and 31.1%, and PMI to 40.6%; the intervals of the last two lie above chance. One possible explanation for PMI’s lead is that the wrong endings are real sentence endings, each likely on its own; subtracting an ending's log-probability without the context leaves what the context adds. In five reruns with other seeds for the items, four with other seeds for the run as well, PMI stayed best, its interval above chance every time, and the sum kept choosing a shortest ending in more than 200 items. The other three rules stayed between 21.7% and 32.8%, in an order that changed from seed to seed, and per character's interval did not always clear chance: PMI had the most consistent ranking here.

Across the four runs the accuracy by PMI rose from 31.1% to 40.6%, but neighbouring runs' intervals overlap: from 240 to 480 steps it rose by four items, 1.6 points, and in each of the five reruns it fell between 480 and 640 steps, by 0.8 to 4.4 points. The right ending's mean log-probability per character moved steadily, from −2.238 to −1.977, −1.789 and −1.739 nats, and improved from each run to the next in every rerun. The likelihood tracked progress more consistently here. Overlap of separate intervals cannot settle a paired comparison.

**Reproducing the scores.** In a macOS replay, PMI got 78 and 102 items right at steps 120 and 640 (0.307 and 0.402), one fewer at each checkpoint than in the reference output. The other two counts and the printed losses agreed. All 1,016 choices passed a token-boundary check in the replay. No two top scores tied at any checkpoint, but at step 120 the smallest margin was only about $3.1\times10^{-5}$ nats. Fixed seeds do not guarantee [bitwise agreement across platforms in PyTorch](https://docs.pytorch.org/docs/2.16/notes/randomness.html). Compare token ids first, then per-item scores and winning margins. Aggregate counts alone cannot identify which answers changed.

The export is 240,272 bytes of safetensors: the 8-byte length, a 2,056-byte header and 59,552 numbers of 4 bytes each. The model built from the files alone gives logits identical to the trained model's, bit for bit, and the forward pass written from transformers' code agrees to within $10^{-5}$. With the query and key rows left in the core's order, the same pass scores 4.907 nats per token on eight held-out windows against 4.822: worse, but not broken enough to notice without a comparison. The card at the end of the output is what goes on the Hub as `README.md`.

::: example Reading the run's scores
On 254 items the four accuracies are 57, 74, 79 and 103 right answers: 0.224, 0.291, 0.311 and 0.406. PMI's Wilson interval runs from 0.347 to 0.467, and per character's from 0.257: both above 0.25, while per token's starts at 0.239. The harness's standard error for PMI is $\sqrt{0.406\times0.594/253}\approx0.0309$, as printed. The sum chose a shortest ending in 85% of the items, though the right ending was a shortest one in 24%. The 255 items gave 3,310 distinct 13-grams, about 13 per item. An item of $w$ words has $\max(0,w-12)$ positions for 13-grams. Counting repeats gives 3,334 positions here. All 255 items have at least 13 words, so they contain $3{,}334+12\times255=6{,}394$ words, about 25 per item. The safetensors file is $8+2{,}056+4\times59{,}552=240{,}272$ bytes.
```check
n11_ = 254
same([round(Rational(k_, n11_)*1000) for k_ in (57, 74, 79, 103)], [224, 291, 311, 406])
def wilson11_(k0_, n0_, z0_=Rational(196, 100)):
    c0_ = (Rational(k0_, n0_) + z0_**2/(2*n0_))/(1 + z0_**2/n0_)
    h0_ = z0_*sqrt(Rational(k0_, n0_)*(1 - Rational(k0_, n0_))/n0_ + z0_**2/(4*n0_**2))/(1 + z0_**2/n0_)
    return c0_ - h0_, c0_ + h0_
lo_, hi_ = wilson11_(103, n11_)
rounds(lo_, "0.347")
rounds(hi_, "0.467")
rounds(wilson11_(79, n11_)[0], "0.257")
rounds(wilson11_(74, n11_)[0], "0.239")
holds(wilson11_(79, n11_)[0] > Rational(1, 4) and wilson11_(74, n11_)[0] < Rational(1, 4))
rounds(sqrt(Rational(103, n11_)*(1 - Rational(103, n11_))/(n11_ - 1)), "0.0309")
rounds(Rational(215, 254)*100, "85")
rounds(Rational(60, 254)*100, "24")
rounds(Rational(3310, 255), "13")
same(13 + 12, 25)
same(8 + 2056 + 4*59552, 240272)
rounds(Rational(4907 - 4822, 1000), "0.085")
rounds(Rational(88 - 84, 254)*100, "1.6")
rounds(Rational(4567 - 4548, 1000), "0.019")
same(24 + 48 + 96, 168)
rounds(Rational(168, 640), "0.26")
```
:::

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 13](../llm/module_13_EN.html#scoring) scores answers by log-likelihood, with and without normalisation, puts [intervals](../llm/module_13_EN.html#sure) on scores and compares models on the same questions; [Module 8](../llm/module_08_EN.html#contamination) explains contamination and canary strings; [Module 9](../llm/module_09_EN.html#documentation) covers datasheets, manifests and the law around training data; [Module 10](../llm/module_10_EN.html#chinchilla) fits scaling laws and [predicts abilities from the loss](../llm/module_10_EN.html#beyond); [Module 20](../llm/module_20_EN.html#ablations) chooses data with small runs and annealing tests. [Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#standard-error) derives the standard error and [paired comparisons](../ai-maths/module_18_EN.html#paired). [AI Module 8](../ai/module_08_EN.html#s3) deduplicates and decontaminates a real corpus and [evaluates during the run](../ai/module_08_EN.html#s12); [AI Module 7](../ai/module_07_EN.html#s12) shows how to read a claim about a model. In this series, Module 2 made the held-out split and bits per byte, Module 4 trained the run scored here, Module 9 planned the evaluation schedule, Module 10 steers a run and averages its checkpoints, and Module 12 runs this lesson's evaluation and release on the 124M model.

## Exercises {#exercises}

:::: exercise What HellaSwag can resolve {#ex-11-1} ★
Module 9's 124M plan scores HellaSwag's 10,042 validation questions every 1,000 steps. Two checkpoints score 29.0% and 29.9%. Treated as independent samples, is the difference significant at 95%? How large would it have to be on OLMES's 1,000 questions? How many questions would make the 95% half-width of an unpaired difference near 30% half a point, and what does that say about comparing checkpoints?
::: solution
The standard errors are $\sqrt{0.29\times0.71/10{,}042}$ and $\sqrt{0.299\times0.701/10{,}042}$, and the difference's is the square root of the sum of their squares, about 0.00643: a half-width of ±1.26 points, more than the 0.9-point difference, so it is not significant as independent samples. On 1,000 questions near 30% the difference's half-width is $1.96\sqrt{2\times0.21/1{,}000}\approx4.0$ points. For ±0.5 points, $n=2\times0.21\times(1.96/0.005)^2\approx64{,}500$ questions **per sample**, about six times HellaSwag. Checkpoints are scored on the same questions, so compare them paired ([Foundation Models, Module 13](../llm/module_13_EN.html#sure)): only the questions on which they disagree carry noise, and with the per-item log-likelihoods that `--log_samples` writes, the paired test needs no extra run.
```check
s1_ = sqrt(Rational(29, 100)*Rational(71, 100)/10042)
s2_ = sqrt(Rational(299, 1000)*Rational(701, 1000)/10042)
sd_ = sqrt(s1_**2 + s2_**2)
rounds(sd_, "0.00643")
rounds(Rational(196, 100)*sd_*100, "1.26")
holds(Rational(9, 10) < Rational(196, 100)*sd_*100)
rounds(Rational(196, 100)*sqrt(2*Rational(21, 100)/1000)*100, "4.0")
nq_ = 2*Rational(21, 100)*(Rational(196, 100)/Rational(5, 1000))**2
rounds(nq_/1000, "64.5")
rounds(nq_/10042, "6.4")
```
:::
::::

:::: exercise The start of a safetensors header {#ex-11-2} ★★
Write the first three entries of the 124M model's header as the compute block's writer orders them, float32 and tied: names, shapes and data offsets. Where in the order do the tensors of block 10 fall, and why must a reader go by the offsets? What do the three entries become in bf16?
::: solution
All tensors are `F32`, so they go by name. `model.embed_tokens.weight` sorts first (`e` before `l`), with shape [50304, 768] and offsets [0, 154533888]. Then come block 0's tensors in alphabetical order: `model.layers.0.input_layernorm.weight`, [768], at [154533888, 154536960], and `model.layers.0.mlp.down_proj.weight`, [768, 2048], at [154536960, 160828416]; `model.norm.weight` is last. Names sort as strings, so `model.layers.10.` comes after `model.layers.1.` and before `model.layers.2.`, since "." sorts before "0": the order in the file says nothing about the model's order, and a reader finds each tensor by its offsets. The data after the header is 494,349,312 bytes. In bf16 the dtype is `BF16` and every size halves: [0, 77266944], [77266944, 77268480] and [77268480, 80414208].
```check
emb_ = 50304*768*4
same(emb_, 154533888)
same(emb_ + 768*4, 154536960)
same(emb_ + 768*4 + 768*2048*4, 160828416)
parts_ = ("self_attn.q_proj", "self_attn.k_proj", "self_attn.v_proj", "self_attn.o_proj", "mlp.gate_proj",
          "mlp.up_proj", "mlp.down_proj", "input_layernorm", "post_attention_layernorm")
names_ = sorted(["model.embed_tokens.weight", "model.norm.weight"]
                + [f"model.layers.{i_}.{p_}.weight" for i_ in range(12) for p_ in parts_])
same(len(names_), 110)
holds(names_[:3] == ["model.embed_tokens.weight", "model.layers.0.input_layernorm.weight", "model.layers.0.mlp.down_proj.weight"])
holds(names_[-1] == "model.norm.weight")
holds(names_.index("model.layers.1.input_layernorm.weight") < names_.index("model.layers.10.input_layernorm.weight") < names_.index("model.layers.2.input_layernorm.weight"))
same(4*123587328, 494349312)
same([emb_//2, (emb_ + 768*4)//2, (emb_ + 768*4 + 768*2048*4)//2], [77266944, 77268480, 80414208])
```
:::
::::

:::: exercise How firm is a law through three runs? {#ex-11-3} ★★★
The compute block fits $L(D)=E+B/D^\beta$ through runs of $D$, $2D$ and $4D$ tokens. (a) Show that $2^\beta=(L_1-L_2)/(L_2-L_3)$, that $E=L_3-(L_2-L_3)/(2^\beta-1)$, and that the law predicts $L_3-(L_2-L_3)/2^\beta$ at $8D$. (b) With the block's losses 5.886, 5.173 and 4.696, how much do $E$ and the prediction for 640 steps move if the 480-step loss is 0.01 higher? What if instead the 240-step loss is 0.01 higher? (c) What does that say about checking a run against three short runs whose own noise is a few hundredths of a nat?
::: solution
(a) $L(D)-L(2D)=BD^{-\beta}(1-2^{-\beta})$ and $L(2D)-L(4D)=B(2D)^{-\beta}(1-2^{-\beta})$, so their ratio is $2^\beta$. Next, $L_3-E=B(4D)^{-\beta}$ and $L_2-L_3=B(4D)^{-\beta}(2^\beta-1)$, so $L_3-E=(L_2-L_3)/(2^\beta-1)$. At $8D$ the term above the floor is divided by $2^\beta$ once more: $L(8D)=E+(L_3-E)2^{-\beta}=L_3-(L_2-L_3)(1-2^{-\beta})/(2^\beta-1)=L_3-(L_2-L_3)2^{-\beta}$. (b) As fitted, $\beta=0.580$, $E=3.732$ and the 640-step prediction 4.548. With the 480-step loss at 4.706, $\beta=0.610$, $E$ rises by 0.088 and the prediction by 0.015. With the 240-step loss at 5.183, $\beta=0.530$, $E$ falls by 0.134 and the prediction by 0.007. (c) In these two perturbations, the floor moves by roughly nine to thirteen times the change in one loss, and the prediction for a run only a third longer than the last by up to one and a half times as much. With noise of a few hundredths in each run, three runs cannot place a law to a hundredth, and the floor, which a fit across model sizes leans on most, is barely constrained. A law for a real check needs more runs than parameters, fitted by least squares so that the residuals show the misfit, and the spread between seeds.
```check
x1_, x2_, x3_, B0_, D0_, b0_ = symbols("x1_ x2_ x3_ B0_ D0_ b0_", positive=True)
Lf_ = lambda D1_: B0_*D1_**(-b0_)
same(simplify((Lf_(D0_) - Lf_(2*D0_))/(Lf_(2*D0_) - Lf_(4*D0_)) - 2**b0_), 0)
same(simplify(Lf_(4*D0_) - (Lf_(2*D0_) - Lf_(4*D0_))/(2**b0_ - 1)), 0)
same(simplify(Lf_(8*D0_) - (Lf_(4*D0_) - (Lf_(2*D0_) - Lf_(4*D0_))*2**(-b0_))), 0)
def law_(a_, b_, c_):
    r_ = (a_ - b_)/(b_ - c_)
    e_ = c_ - (b_ - c_)/(r_ - 1)
    return log(r_, 2), e_, e_ + (c_ - e_)*Rational(3, 4)**log(r_, 2)
b_0, e_0, p_0 = law_(Rational(5886, 1000), Rational(5173, 1000), Rational(4696, 1000))
rounds(b_0, "0.580")
rounds(e_0, "3.732")
rounds(p_0, "4.548")
b_3, e_3, p_3 = law_(Rational(5886, 1000), Rational(5173, 1000), Rational(4706, 1000))
rounds(b_3, "0.610")
rounds(e_3 - e_0, "0.088")
rounds(p_3 - p_0, "0.015")
b_2, e_2, p_2 = law_(Rational(5886, 1000), Rational(5183, 1000), Rational(4696, 1000))
rounds(b_2, "0.530")
rounds(e_2 - e_0, "-0.134")
rounds(p_2 - p_0, "-0.007")
rounds((e_3 - e_0)/Rational(1, 100), "8.8")
rounds((e_2 - e_0)/Rational(-1, 100), "13.4")
rounds((p_3 - p_0)/Rational(1, 100), "1.5")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why is a small model scored in the cloze formulation rather than on lettered options?
- [ ] Lettered options need a longer context than small models have
- [x] Until a model learns the lettered format its scores there sit at chance, while cloze scores already rise
- [ ] The cloze formulation needs no normalisation
> OLMo-7B-0424 began to answer MMLU with letters only after about 400 billion tokens; OLMES scores both formulations and reports the better.

? What does `acc_norm` divide a choice's log-likelihood by in lm-evaluation-harness 0.4.13?
- [ ] Its number of tokens
- [ ] Its number of UTF-8 bytes
- [x] Its number of characters, not counting the space before it
> The paper calls it byte-length normalisation; the code divides by `len(choice)`, and bytes are `acc_bytes`. OLMES counts the space as well.

? Why are the query and key rows permuted when the project's model is exported to the Llama layout?
- [ ] To make the weights smaller
- [ ] Because transformers stores matrices transposed
- [x] The core's RoPE turns interleaved pairs and Hugging Face's turns the two halves of each head; permuting queries and keys alike keeps every score
> Without it the model still loads and runs, only worse: 4.907 nats per token against 4.822 in the compute block.
```
