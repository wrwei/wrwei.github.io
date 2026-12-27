"""Tests and timings of core.py. Run with: python3 -s test_core.py  (3.5 to 4.5 minutes on 4 cores).

Every check prints PASS or FAIL; timings are single-threaded (core sets torch.set_num_threads(1))."""
import atexit
import os
import shutil
import sys
import tempfile
import time

import numpy as np

import core
import torch
import torch.nn as nn

failures = []
QUICK = "--quick" in sys.argv   # a short training run, for debugging
WORK = tempfile.mkdtemp()      # checkpoints, removed at exit
atexit.register(shutil.rmtree, WORK, ignore_errors=True)


def check(name, ok, detail=""):
    print(f"  {'PASS' if ok else 'FAIL'}  {name}" + (f"  ({detail})" if detail else ""), flush=True)
    if not ok:
        failures.append(name)


def section(title):
    print(f"\n== {title}", flush=True)


def flat(params):
    return np.concatenate([np.asarray(p, dtype=np.float64).ravel() for p in params])


# ------------------------------------------------------------------------------------------- data
section("Data: tokenizer, memmap, split by document")
t0 = time.perf_counter()
docs = core.read_documents()
t_read = time.perf_counter() - t0
train_docs, val_docs = core.split_documents(docs)
t0 = time.perf_counter()
tok = core.train_tokenizer([d["text"] for d in train_docs], 8192)
t_tok = time.perf_counter() - t0
t0 = time.perf_counter()
data = core.prepare_data(vocab_size=8192)
t_prep = time.perf_counter() - t0
n_bytes = sum(len(d["text"].encode()) for d in docs)
n_tokens = len(data.train) + len(data.val)
print(f"  {len(docs)} documents, {sum(len(d['text']) for d in docs):,} characters, {n_bytes:,} bytes; read in {t_read:.2f} s")
print(f"  tokenizer training alone: {t_tok:.2f} s; prepare_data (train tokenizer, encode, write both files): {t_prep:.2f} s")
print(f"  vocabulary {data.tokenizer.get_vocab_size()}, end-of-text id {data.tokenizer.token_to_id(core.EOT)}")
print(f"  train: {len(train_docs)} documents, {len(data.train):,} tokens; validation: {len(val_docs)} documents, "
      f"{len(data.val):,} tokens, {data.val_bytes:,} bytes")
print(f"  bytes per token {n_bytes / n_tokens:.3f} (end-of-text tokens included), "
      f"{n_bytes / (n_tokens - len(docs)):.3f} (excluded)")
check("same tokenizer when trained twice", tok.to_str() == data.tokenizer.to_str())
check("token bytes add up to the validation text's bytes", int(data.token_bytes[np.asarray(data.val)].sum()) == data.val_bytes)
check("dtype uint16 memmap", isinstance(data.train, np.memmap) and data.train.dtype == np.uint16)
eot = data.tokenizer.token_to_id(core.EOT)
check("one end-of-text per document", int((np.asarray(data.train) == eot).sum()) == len(train_docs)
      and int((np.asarray(data.val) == eot).sum()) == len(val_docs))
first = np.asarray(data.val[:int(np.argmax(np.asarray(data.val) == eot))]).tolist()
check("decoding the first validation document gives its text", data.tokenizer.decode(first) == val_docs[0]["text"])
check("no document in both splits", not ({d["id"] for d in train_docs} & {d["id"] for d in val_docs}))

section("Loader: resume reproduces the next 100 batches")
loader = core.Loader(data.train, 16, 128, seed=1)
for _ in range(37):
    loader.next_batch()
state = loader.state_dict()
expected = [loader.next_batch() for _ in range(100)]
resumed = core.Loader(data.train, 16, 128, seed=999)
resumed.load_state_dict(state)
check("100 batches identical after restoring the state", all(torch.equal(a[0], b[0]) and torch.equal(a[1], b[1])
                                                            for a, b in zip(expected, (resumed.next_batch() for _ in range(100)))))
x, y = expected[0]
check("targets are inputs shifted by one", torch.equal(x[:, 1:], y[:, :-1]) and x.dtype == torch.int64)
t0 = time.perf_counter()
for _ in range(200):
    loader.next_batch()
t_load = (time.perf_counter() - t0) / 200
print(f"  loader: {t_load * 1000:.2f} ms per batch of 16 x 129 tokens ({16 * 128 / t_load:,.0f} tokens/s)")

# ---------------------------------------------------------------------------------- model configs
section("Every configuration: norm x pos x mlp x GQA x tied, forward and backward")
n_ok, n_all = 0, 0
x, y = core.Loader(data.train, 4, 64, seed=2).next_batch()
for norm in ("none", "layernorm-post", "rmsnorm-pre"):
    for pos in ("learned", "rope"):
        for mlp in ("relu", "swiglu"):
            for kv in (4, 2, 1):
                for tied in (True, False):
                    cfg = core.GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=kv, norm=norm, pos=pos,
                                         mlp=mlp, tied=tied, bias=norm == "layernorm-post")
                    torch.manual_seed(0)
                    model = core.GPT(cfg)
                    loss, _ = core.lm_loss(model(x), y)
                    loss.backward()
                    grads_ok = all(p.grad is not None and torch.isfinite(p.grad).all() for p in model.parameters())
                    n_all += 1
                    n_ok += bool(abs(loss.item() - np.log(8192)) < 0.1 and grads_ok)
check(f"{n_ok} of {n_all} configurations give loss ln V +- 0.1 at initialisation and finite gradients", n_ok == n_all)
cfg = core.GPTConfig()
model = core.GPT(cfg)
print(f"  default config {cfg}")
print(f"  parameters {model.num_params():,}; training FLOPs per token {model.flops_per_token():,}")
gpt2 = core.GPT(core.GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12,
                               norm="rmsnorm-pre", pos="learned", mlp="relu"))
print(f"  GPT-2 small shape (V 50304, T 1024, d 768, L 12, ReLU MLP, learned positions, tied): "
      f"{gpt2.num_params():,} parameters, {gpt2.flops_per_token() / 1e6:.0f} MFLOP per token")
check("GPT-2 small shape has about 124M parameters", abs(gpt2.num_params() - 124.4e6) < 0.5e6, f"{gpt2.num_params():,}")
del gpt2

# ---------------------------------------------------------------------------------------- training
section("Training the default model: width 128, 4 layers, 4 heads, context 128, vocabulary 8192")
tc = core.TrainConfig(steps=30 if QUICK else 300, batch_size=16, lr=3e-3, warmup=30, schedule="wsd")
torch.manual_seed(0)
model = core.GPT(cfg)
opt = core.make_optimizer(model, tc)
loader = core.Loader(data.train, tc.batch_size, cfg.context, seed=1)
t0 = time.perf_counter()
before = core.evaluate(model, data.val, data.token_bytes, cfg.context, max_windows=64)
t_eval = time.perf_counter() - t0
history = core.train(model, opt, loader, tc, log_every=50, print_log=True)
wall = history[-1]["seconds"]
after = core.evaluate(model, data.val, data.token_bytes, cfg.context, max_windows=64)
t0 = time.perf_counter()
full = core.evaluate(model, data.val, data.token_bytes, cfg.context, max_windows=None)
t_full = time.perf_counter() - t0
tokens = tc.steps * tc.batch_size * cfg.context
print(f"  held-out before: {before['loss']:.3f} nats/token, {before['bpb']:.3f} bits/byte "
      f"(64 windows, {before['tokens']:,} tokens, {t_eval:.2f} s)")
print(f"  held-out after:  {after['loss']:.3f} nats/token, {after['bpb']:.3f} bits/byte; whole split: "
      f"{full['loss']:.3f} nats/token, {full['bpb']:.3f} bits/byte ({full['tokens']:,} tokens, {t_full:.1f} s)")
print(f"  {tc.steps} steps, {tokens:,} tokens in {wall:.1f} s: {tokens / wall:,.0f} tokens/s single-threaded, "
      f"{tokens / wall * model.flops_per_token() / 1e9:.1f} GFLOP/s")
check("loss falls", after["loss"] < before["loss"] - (0.5 if QUICK else 2))
check("ln V at initialisation", abs(before["loss"] - np.log(8192)) < 0.05, f"{before['loss']:.3f} vs {np.log(8192):.3f}")

prompt = torch.tensor([data.tokenizer.encode("The water cycle").ids])
sample = core.generate(model, prompt, 30, temperature=0.8, top_k=50, seed=0)
check("sampling is reproducible", torch.equal(sample, core.generate(model, prompt, 30, temperature=0.8, top_k=50, seed=0)))
print("  sample:", repr(data.tokenizer.decode(sample[0].tolist())))

section("Other code paths: bf16 autocast, z-loss, cosine, accumulation, no clipping, recompute")
tc2 = core.TrainConfig(steps=6, batch_size=8, accum=2, schedule="cosine", warmup=2, z_loss=1e-4, bf16=True, clip=0)
torch.manual_seed(0)
m2 = core.GPT(core.GPTConfig(context=64, width=64, layers=2, heads=2, kv_heads=1))
h2 = core.train(m2, core.make_optimizer(m2, tc2), core.Loader(data.train, 8, 64, seed=1), tc2, log_every=3)
check("bf16 + z-loss + cosine + accumulation run", all(np.isfinite(h["loss"]) for h in h2), f"loss {h2[-1]['loss']:.3f}")
grads = []
for recompute in (False, True):
    torch.manual_seed(0)
    m3 = core.GPT(core.GPTConfig(context=64, width=64, layers=2, heads=2, kv_heads=1, recompute=recompute))
    core.lm_loss(m3(x), y)[0].backward()
    grads.append([p.grad for p in m3.parameters()])
check("activation recomputation gives the same gradients, bit for bit", all(torch.equal(a, b) for a, b in zip(*grads)))
check("schedules", core.wsd(0, 100, 10) == 0.1 and core.wsd(50, 100, 10) == 1.0 and core.wsd(99, 100, 10) == 0.05
      and abs(core.cosine(99, 100, 10, 0.1) - 0.1) < 1e-12 and core.cosine(10, 100, 10) == 1.0)

# ----------------------------------------------------------------------------------------- resume
section("Exact resume: 100 steps, save, resume for 100, against 200 uninterrupted")
small = core.GPTConfig(context=64, width=64, layers=2, heads=2, kv_heads=2)
tcr = core.TrainConfig(steps=200, batch_size=8, warmup=20)


def fresh(seed_model=0):
    torch.manual_seed(seed_model)
    m = core.GPT(small)
    return m, core.make_optimizer(m, tcr), core.Loader(data.train, tcr.batch_size, small.context, seed=1)


t0 = time.perf_counter()
m_a, o_a, l_a = fresh()
h_a = core.train(m_a, o_a, l_a, tcr)
m_b, o_b, l_b = fresh()
h_b = core.train(m_b, o_b, l_b, tcr, 0, 100)
path = os.path.join(WORK, "ckpt.pt")
core.save_checkpoint(path, m_b, o_b, l_b, 100)
m_c, o_c, l_c = fresh(seed_model=123)   # different initial weights: the checkpoint must overwrite them
start = core.load_checkpoint(path, m_c, o_c, l_c)
h_c = core.train(m_c, o_c, l_c, tcr, start)
check("resumed weights equal the uninterrupted run's, bit for bit",
      all(torch.equal(p, q) for p, q in zip(m_a.state_dict().values(), m_c.state_dict().values())))
check("losses of steps 101-200 identical", [h["loss"] for h in h_a[100:]] == [h["loss"] for h in h_c])
print(f"  checkpoint {os.path.getsize(path) / 1e6:.1f} MB; final loss {h_a[-1]['loss']:.4f}; "
      f"400 steps in {time.perf_counter() - t0:.1f} s")


# ------------------------------------------------------------------------------- many processes
ddp_cfg = core.GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=2)
ddp_tc = core.TrainConfig(steps=20, batch_size=16, accum=2, warmup=5, lr=3e-3)


def single_reference():
    torch.manual_seed(0)
    m = core.GPT(ddp_cfg)
    h = core.train(m, core.make_optimizer(m, ddp_tc), core.Loader(data.train, ddp_tc.batch_size, ddp_cfg.context, seed=1),
                   ddp_tc, log_every=10)
    return np.array([s["loss"] for s in h]), [p.detach().numpy().copy() for p in m.parameters()]


def ddp_worker(rank, world):
    from torch.nn.parallel import DistributedDataParallel as DDP
    torch.manual_seed(0)
    model = DDP(core.GPT(ddp_cfg))
    loader = core.Loader(data.train, ddp_tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    h = core.train(model, core.make_optimizer(model, ddp_tc), loader, ddp_tc, log_every=10)
    return np.array([s["loss"] for s in h]), [p.detach() for p in model.module.parameters()]


def fsdp_worker(rank, world):
    from torch.distributed.device_mesh import init_device_mesh
    from torch.distributed.fsdp import fully_shard
    mesh = init_device_mesh("cpu", (world,))
    torch.manual_seed(0)
    model = core.GPT(ddp_cfg)
    for block in model.blocks:
        fully_shard(block, mesh=mesh)
    fully_shard(model, mesh=mesh)
    held = sum(p.to_local().numel() for p in model.parameters())
    loader = core.Loader(data.train, ddp_tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    h = core.train(model, core.make_optimizer(model, ddp_tc), loader, ddp_tc, log_every=10)
    full = [p.full_tensor() for p in model.parameters()]
    return np.array([s["loss"] for s in h]), full, held


section("DDP and FSDP2 on 4 processes against one process, same global batch (16 x 2 micro-batches)")
t0 = time.perf_counter()
ref_loss, ref_params = single_reference()
t_ref = time.perf_counter() - t0
for name, worker in (("DDP", ddp_worker), ("FSDP2", fsdp_worker)):
    t0 = time.perf_counter()
    out = core.launch(worker, 4)
    t_run = time.perf_counter() - t0
    loss, params = out[0][0], out[0][1]
    dl = np.abs(loss - ref_loss).max()
    dp = np.abs(flat(params) - flat(ref_params)).max()
    extra = f", parameters held by rank 0: {out[0][2]:,} of {sum(p.size for p in ref_params):,}" if name == "FSDP2" else ""
    check(f"{name}: losses and weights match one process", dl < 1e-5 and dp < 1e-5,
          f"largest difference: loss {dl:.1e}, weights {dp:.1e}; {t_run:.1f} s against {t_ref:.1f} s{extra}")
    check(f"{name}: ranks agree on the loss", all(np.array_equal(o[0], loss) for o in out))


def tp_worker(rank, world):
    from torch.distributed.device_mesh import init_device_mesh
    from torch.distributed.tensor.parallel import ColwiseParallel, RowwiseParallel, parallelize_module
    mesh = init_device_mesh("cpu", (world,))
    torch.manual_seed(0)
    model = core.GPT(ddp_cfg)
    plan = {"attn.wq": ColwiseParallel(), "attn.wk": ColwiseParallel(), "attn.wv": ColwiseParallel(),
            "attn.wo": RowwiseParallel(), "mlp.w1": ColwiseParallel(), "mlp.w3": ColwiseParallel(),
            "mlp.w2": RowwiseParallel()}
    for block in model.blocks:
        parallelize_module(block, mesh, plan)
    x, y = core.Loader(data.train, 8, ddp_cfg.context, seed=3).next_batch()   # every rank: the whole batch
    loss, _ = core.lm_loss(model(x), y)
    loss.backward()
    grads = [p.grad.full_tensor() if hasattr(p.grad, "full_tensor") else p.grad for p in model.parameters()]
    held = sum(p.to_local().numel() if hasattr(p, "to_local") else p.numel() for p in model.blocks.parameters())
    model.zero_grad()
    h = core.train(model, core.make_optimizer(model, tp_tc), core.Loader(data.train, 8, ddp_cfg.context, seed=1), tp_tc, log_every=5)
    weights = [p.full_tensor() if hasattr(p, "full_tensor") else p.detach() for p in model.parameters()]
    return loss.item(), grads, held, np.array([s["loss"] for s in h]), weights


def pp_worker(rank, world):
    from torch.distributed.pipelining import PipelineStage, ScheduleGPipe
    torch.manual_seed(0)
    model = core.GPT(pp_cfg)
    half = pp_cfg.layers // 2

    class Stage(nn.Module):   # embedding and the first half of the blocks, or the rest and the output layer
        def __init__(self, first):
            super().__init__()
            self.first = first
            self.emb = model.tok_emb if first else None
            self.blocks = model.blocks[:half] if first else model.blocks[half:]
            self.norm, self.head = (None, None) if first else (model.norm, model.head)

        def forward(self, x):
            if self.first:
                x = self.emb(x)
            for block in self.blocks:
                x = block(x, model.cos, model.sin)
            return x if self.first else self.head(self.norm(x))

    stage_module = Stage(rank == 0)
    stage = PipelineStage(stage_module, rank, world, torch.device("cpu"))
    schedule = ScheduleGPipe(stage, n_microbatches=4, loss_fn=lambda logits, y: core.lm_loss(logits, y)[0])
    opt = torch.optim.AdamW(stage_module.parameters(), lr=3e-3, betas=(0.9, 0.95), weight_decay=0.0)
    loader = core.Loader(data.train, 16, pp_cfg.context, seed=1)
    for _ in range(3):
        x, y = loader.next_batch()
        opt.zero_grad()
        if rank == 0:
            schedule.step(x)
        else:
            schedule.step(target=y)
        opt.step()
    return {n: p.detach() for n, p in model.named_parameters() if any(p is q for q in stage_module.parameters())}


pp_cfg = core.GPTConfig(context=64, width=64, layers=4, heads=4, kv_heads=4, tied=False)
tp_tc = core.TrainConfig(steps=5, batch_size=8, warmup=2)

section("Tensor parallelism (2 ranks) and pipeline parallelism (2 stages, GPipe) against one process")
torch.manual_seed(0)
model = core.GPT(ddp_cfg)
x, y = core.Loader(data.train, 8, ddp_cfg.context, seed=3).next_batch()
loss, _ = core.lm_loss(model(x), y)
loss.backward()
t0 = time.perf_counter()
out = core.launch(tp_worker, 2)
dg = np.abs(flat(out[0][1]) - flat([p.grad for p in model.parameters()])).max()
check("TP: loss and gradients match", abs(out[0][0] - loss.item()) < 1e-5 and dg < 1e-5,
      f"loss difference {abs(out[0][0] - loss.item()):.1e}, gradients {dg:.1e}; block parameters per rank "
      f"{out[0][2]:,} of {sum(p.numel() for p in model.blocks.parameters()):,}; {time.perf_counter() - t0:.1f} s")
torch.manual_seed(0)
model = core.GPT(ddp_cfg)
h = core.train(model, core.make_optimizer(model, tp_tc), core.Loader(data.train, 8, ddp_cfg.context, seed=1), tp_tc, log_every=5)
dl = np.abs(out[0][3] - np.array([s["loss"] for s in h])).max()
dw = np.abs(flat(out[0][4]) - flat([p.detach() for p in model.parameters()])).max()
check("TP: 5 AdamW steps with core.train match", dl < 1e-5 and dw < 1e-4,
      f"largest difference: loss {dl:.1e}, weights {dw:.1e} (Adam magnifies rounding where gradients are tiny)")

torch.manual_seed(0)
ref = core.GPT(pp_cfg)
opt = torch.optim.AdamW(ref.parameters(), lr=3e-3, betas=(0.9, 0.95), weight_decay=0.0)
loader = core.Loader(data.train, 16, pp_cfg.context, seed=1)
for _ in range(3):
    x, y = loader.next_batch()
    opt.zero_grad()
    core.lm_loss(ref(x), y)[0].backward()
    opt.step()
t0 = time.perf_counter()
out = core.launch(pp_worker, 2)
got = {**out[0], **out[1]}
dp = max(np.abs(got[n] - p.detach().numpy()).max() for n, p in ref.named_parameters())
check("PP: weights after 3 steps match", set(got) == {n for n, _ in ref.named_parameters()} and dp < 1e-5,
      f"largest difference {dp:.1e}; {time.perf_counter() - t0:.1f} s")


def dcp_worker(rank, world, path, seed):
    import torch.distributed.checkpoint as dcp
    from torch.distributed.checkpoint.state_dict import get_model_state_dict, set_model_state_dict
    from torch.distributed.device_mesh import init_device_mesh
    from torch.distributed.fsdp import fully_shard
    mesh = init_device_mesh("cpu", (world,))
    torch.manual_seed(seed)
    model = core.GPT(ddp_cfg)
    for block in model.blocks:
        fully_shard(block, mesh=mesh)
    fully_shard(model, mesh=mesh)
    state = {"model": get_model_state_dict(model)}
    if seed == 0:
        dcp.save(state, checkpoint_id=path)
    else:
        dcp.load(state, checkpoint_id=path)
        set_model_state_dict(model, state["model"])
    return [p.full_tensor() for p in model.parameters()]


section("Distributed checkpoint: FSDP2 model saved on 4 ranks, loaded on 2")
path = os.path.join(WORK, "dcp")
saved = core.launch(dcp_worker, 4, path, 0)[0]
loaded = core.launch(dcp_worker, 2, path, 7)[0]
check("weights loaded on 2 ranks equal those saved on 4", all(np.array_equal(a, b) for a, b in zip(saved, loaded)))

section("launch reports a failing rank")


def failing(rank, world):
    if rank == 1:
        raise ValueError("rank 1 is broken")
    return rank


try:
    core.launch(failing, 2)
    check("error raised", False)
except RuntimeError as e:
    check("error raised with the child's traceback", "rank 1 is broken" in str(e))

print(f"\n{len(failures)} failure(s)" + (": " + ", ".join(failures) if failures else ""))
sys.exit(1 if failures else 0)
