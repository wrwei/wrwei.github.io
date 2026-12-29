"""Foundation Models and Pre-training, Module 5, in PyTorch: the same weights give the same loss and gradients.

Runs Module 5's NumPy code (taken from its page) up to its training runs, then compares, in float64:
  A. a direct port: Module 5's parameters as tensors, its forward pass written with tensor operations,
     gradients from autograd;
  B. core.GPT configured as Module 5's decoder (no norm, learned positions, ReLU MLP of width 2d,
     one head, untied output layer with a bias), with the NumPy weights copied in;
at initialisation and after 10 AdamW steps on the same batches; then trains the two-block model for
Module 5's 1,000 steps in float64 and float32 and compares the held-out curve with NumPy's.

    python3 -s test_equivalence.py [path/to/module_05.md]
"""
import contextlib
import io
import math
import re
import sys
import time
from pathlib import Path

import numpy as np

import core
import torch
import torch.nn as nn
import torch.nn.functional as F

SOURCE = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "llm/src/en/module_05.md"
with open(SOURCE, encoding="utf-8") as page:
    code = re.search(r"```python\n(.*?)```", page.read(), re.S).group(1)
m5 = {"__name__": "module_05"}
with contextlib.redirect_stdout(io.StringIO()) as printed:
    exec(code[:code.index('print(f"held-out bits per token after')], m5)
print("Module 5's own check:", printed.getvalue().strip())
V, T, d, f = m5["V"], m5["T"], m5["d"], m5["f"]
init, loss_and_grads, batch, train_ids = m5["init"], m5["loss_and_grads"], m5["batch"], m5["train_ids"]
HX, HY = torch.from_numpy(m5["HX"]), torch.from_numpy(m5["HY"])


class ToyDecoder(nn.Module):
    """A. Module 5's decoder with tensors: the same parameter names and shapes (inputs times weights)."""

    def __init__(self, p, dtype=torch.float64):
        super().__init__()
        self.p = nn.ParameterDict({name: nn.Parameter(torch.tensor(w, dtype=dtype)) for name, w in p.items()})
        self.layers = sum(name.endswith("Wq") for name in p)

    def forward(self, X):
        p, n = self.p, X.shape[1]
        x = p["E"][X] + p["P"][:n]
        mask = torch.triu(torch.ones(n, n, dtype=torch.bool), 1)
        for l in range(self.layers):
            q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
            s = (q @ k.transpose(1, 2) / math.sqrt(d)).masked_fill(mask, float("-inf"))
            x = x + torch.softmax(s, dim=-1) @ v @ p[f"{l}Wo"]
            x = x + torch.relu(x @ p[f"{l}W1"] + p[f"{l}b1"]) @ p[f"{l}W2"] + p[f"{l}b2"]
        return x @ p["U"] + p["c"]

    def numpy_grads(self):
        return {name: q.grad.double().numpy() for name, q in self.p.items()}


# B. core.GPT as Module 5's decoder: where each NumPy weight goes (nn.Linear stores its matrix transposed)
LAYOUT = {"E": ("tok_emb.weight", False), "P": ("pos_emb.weight", False), "U": ("head.weight", True), "c": ("head.bias", False)}
for l in range(2):
    LAYOUT.update({f"{l}Wq": (f"blocks.{l}.attn.wq.weight", True), f"{l}Wk": (f"blocks.{l}.attn.wk.weight", True),
                   f"{l}Wv": (f"blocks.{l}.attn.wv.weight", True), f"{l}Wo": (f"blocks.{l}.attn.wo.weight", True),
                   f"{l}W1": (f"blocks.{l}.mlp.w1.weight", True), f"{l}b1": (f"blocks.{l}.mlp.w1.bias", False),
                   f"{l}W2": (f"blocks.{l}.mlp.w2.weight", True), f"{l}b2": (f"blocks.{l}.mlp.w2.bias", False)})


class CoreDecoder(nn.Module):
    def __init__(self, p, dtype=torch.float64):
        super().__init__()
        cfg = core.GPTConfig(vocab=V, context=T, width=d, layers=2, heads=1, kv_heads=1, hidden=f,
                             norm="none", pos="learned", mlp="relu", tied=False, bias=True)
        self.gpt = core.GPT(cfg).to(dtype)
        params = dict(self.gpt.named_parameters())
        assert set(params) == {name for name, _ in LAYOUT.values()}, "every core parameter has a NumPy source"
        with torch.no_grad():
            for name, (target, transpose) in LAYOUT.items():
                params[target].copy_(torch.from_numpy(p[name].T if transpose else p[name]))

    def forward(self, X):
        return self.gpt(X)

    def numpy_grads(self):
        params = dict(self.gpt.named_parameters())
        return {name: (params[t].grad.T if tr else params[t].grad).double().numpy() for name, (t, tr) in LAYOUT.items()}

    def numpy_params(self):
        params = dict(self.gpt.named_parameters())
        return {name: (params[t].T if tr else params[t]).detach().double().numpy() for name, (t, tr) in LAYOUT.items()}


def torch_params(model):
    return model.numpy_params() if isinstance(model, CoreDecoder) else {n: q.detach().double().numpy() for n, q in model.p.items()}


def loss_of(model, X, Y):
    logits = model(torch.from_numpy(X))
    return F.cross_entropy(logits.reshape(-1, V), torch.from_numpy(Y).reshape(-1))


def adamw(model):
    """Module 5's AdamW: decay on every matrix (embeddings included), not on biases."""
    params = list(model.parameters())
    return torch.optim.AdamW([{"params": [q for q in params if q.dim() == 2], "weight_decay": 0.1},
                              {"params": [q for q in params if q.dim() < 2], "weight_decay": 0.0}],
                             lr=3e-3, betas=(0.9, 0.95), eps=1e-8)


def largest(a, b):
    return max(np.abs(a[k] - b[k]).max() for k in a)


def held_out_bits(model):
    with torch.no_grad():
        logp = F.log_softmax(model(HX).double(), dim=-1)
    return -logp.gather(-1, HY[..., None])[:, 8:].mean().item() / math.log(2)


print("\nInitialisation: loss and gradients on one batch of 32 sequences (two blocks, float64)")
p0 = init(2)
X, Y = batch(train_ids, 32, np.random.default_rng(1))
np_loss, np_grads = loss_and_grads(p0, X, Y)
for label, cls in (("A. direct port", ToyDecoder), ("B. core.GPT   ", CoreDecoder)):
    model = cls(p0)
    loss = loss_of(model, X, Y)
    loss.backward()
    dg = largest(np_grads, model.numpy_grads())
    assert abs(loss.item() - np_loss) < 1e-12 and dg < 1e-12, label
    rel = dg / max(np.abs(g).max() for g in np_grads.values())
    print(f"  {label}: loss {loss.item():.12f} (NumPy {np_loss:.12f}), difference {abs(loss.item() - np_loss):.1e}; "
          f"largest gradient difference {dg:.1e} ({rel:.1e} of the largest gradient)")

print("\nAfter 10 AdamW steps on Module 5's batches (two blocks, float64)")
t0 = time.perf_counter()
p10, _ = m5["train_model"](2, steps=10)
for label, cls in (("A. direct port", ToyDecoder), ("B. core.GPT   ", CoreDecoder)):
    model = cls(init(2))
    opt, rs = adamw(model), np.random.default_rng(1)
    for step in range(10):
        opt.zero_grad()
        loss_of(model, *batch(train_ids, 32, rs)).backward()
        opt.step()
    dw = largest(p10, torch_params(model))
    assert dw < 1e-10, (label, dw)
    print(f"  {label}: largest weight difference {dw:.1e}")

print("\nModule 5's run: two blocks, 1,000 steps; held-out bits per token after 0, 100, 300 and 1000 steps")
t0 = time.perf_counter()
_, np_curve = m5["train_model"](2)
t_np = time.perf_counter() - t0
assert [round(float(x), 3) for x in np_curve] == [5.070, 2.790, 2.536, 2.479], np_curve
print(f"  NumPy              : {'  '.join(f'{c:.3f}' for c in np_curve)}   ({t_np:.1f} s)")
for label, cls, dtype in (("A. direct, float64", ToyDecoder, torch.float64), ("A. direct, float32", ToyDecoder, torch.float32),
                          ("B. core,   float64", CoreDecoder, torch.float64), ("B. core,   float32", CoreDecoder, torch.float32)):
    t0 = time.perf_counter()
    model = cls(init(2), dtype)
    opt, rs = adamw(model), np.random.default_rng(1)
    curve = [held_out_bits(model)]
    for step in range(1, 1001):
        opt.zero_grad()
        loss_of(model, *batch(train_ids, 32, rs)).backward()
        opt.step()
        if step in (100, 300, 1000):
            curve.append(held_out_bits(model))
    diff = max(abs(a - b) for a, b in zip(curve, np_curve))
    assert diff < (1e-8 if dtype == torch.float64 else 0.01), (label, diff)
    print(f"  {label}: {'  '.join(f'{c:.3f}' for c in curve)}   ({time.perf_counter() - t0:.1f} s; "
          f"largest difference from NumPy {diff:.1e} bits)")
