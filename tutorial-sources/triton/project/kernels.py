"""GPU Kernels with Triton: the project's kernel library. Elementwise kernels, softmax and normalisation, a tiled
matrix multiplication, backward passes with autograd, a fused cross-entropy and FlashAttention forward and
backward, each with a launcher and a PyTorch reference; helpers that compile a kernel for a GPU this machine does
not have and read facts from the result; byte and FLOP counts with a roofline time for a stated GPU.
Tested with Triton 3.9.0 and PyTorch 2.16.0 (CPU build): with no GPU, kernels run in Triton's interpreter."""
import os

# These are read when triton and NumPy are imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU
# tensors, one program at a time, in NumPy; set it to 0 before importing this file to run the kernels on a GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # the interpreter's tl.dot is NumPy's matmul: one thread, so
                                                         # that jobs running side by side do not fight over the cores
import base64
import inspect
import json
import math
import re
import subprocess
import sys
import tempfile
import textwrap
from collections import OrderedDict
from types import SimpleNamespace

import torch
import torch.nn.functional as F
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers (NOTES.md); its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


# ------------------------------------------------------------------------- compiling for a GPU we do not have

TARGETS = {   # name: (backend, architecture, threads per warp)
    "sm_80": ("cuda", 80, 32),        # A100
    "sm_90": ("cuda", 90, 32),        # H100
    "sm_100": ("cuda", 100, 32),      # B200
    "gfx942": ("hip", "gfx942", 64),  # MI300X
}

_COMPILE = r"""
import base64, importlib.util, json, sys
import triton, triton.language as tl
from triton.compiler import ASTSource
from triton.backends.compiler import GPUTarget
job = json.load(sys.stdin)
spec = importlib.util.spec_from_file_location("kernel_source", job["path"])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
constexprs = {k: tl.dtype(v["dtype"]) if isinstance(v, dict) else v for k, v in job["constexprs"].items()}
attrs = {(i,): [["tt.divisibility", 16]] for i in job["divisible"]}
src = ASTSource(fn=getattr(module, job["name"]), signature=job["signature"], constexprs=constexprs, attrs=attrs)
kernel = triton.compile(src, target=GPUTarget(*job["target"]), options=job["options"])
asm = {k: v if isinstance(v, str) else base64.b64encode(v).decode() for k, v in kernel.asm.items()}
meta = {k: v for k, v in kernel.metadata._asdict().items() if isinstance(v, (bool, int, float, str))}
json.dump({"asm": asm, "metadata": meta}, sys.stdout)
"""


def compile_for(kernel, target, signature, constexprs=None, num_warps=4, num_stages=3, aligned=(), helpers=()):
    """Compile a @triton.jit kernel for a GPU this machine does not have. target is a key of TARGETS; signature
    maps each runtime argument to its type ("*fp16" for a pointer to fp16, "i32", "fp32"); constexprs gives the
    tl.constexpr arguments and any other argument to fix at compile time; helpers are the @triton.jit functions
    the kernel calls. Triton's launcher fixes an integer argument equal to 1 (a unit stride, say) at compile time
    and marks one that is a multiple of 16, which lets it vectorise: pass the first in constexprs and name the
    second in `aligned` to get the code a GPU would run. Pointers are taken to be 16-byte aligned, as PyTorch's
    tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

    The compiler runs in a fresh Python process without TRITON_INTERPRET: Triton builds its own library functions
    (tl.sum, tl.max, tl.zeros) for the interpreter or for the compiler when it is imported, not both. That process
    compiles from scratch, ignoring Triton's on-disk cache (which would hide a failure), and leaves source line
    numbers out of the PTX, so the text does not depend on where the file is."""
    constexprs = dict(constexprs or {})
    params = inspect.signature(kernel.fn).parameters
    sig = {name: "constexpr" if p.annotation is tl.constexpr or name in constexprs else signature[name]
           for name, p in params.items()}
    divisible = [i for i, name in enumerate(params) if sig[name].startswith("*") or name in aligned]
    source = "\n\n\n".join(textwrap.dedent(inspect.getsource(k.fn)) for k in (*helpers, kernel))
    with tempfile.TemporaryDirectory() as work:
        path = os.path.join(work, "kernel_source.py")
        with open(path, "w") as f:
            f.write("import triton\nimport triton.language as tl\n\n\n" + source)
        job = {"path": path, "name": kernel.fn.__name__, "signature": sig, "divisible": divisible,
               "constexprs": {k: {"dtype": v.name} if isinstance(v, tl.dtype) else v for k, v in constexprs.items()},
               "target": TARGETS[target], "options": {"num_warps": num_warps, "num_stages": num_stages}}
        env = {k: v for k, v in os.environ.items() if k != "TRITON_INTERPRET"}
        env.update(TRITON_ALWAYS_COMPILE="1", TRITON_DISABLE_LINE_INFO="1")
        flags = ["-s"] if sys.flags.no_user_site else []
        run = subprocess.run([sys.executable, *flags, "-c", _COMPILE], input=json.dumps(job), env=env, cwd=work,
                             capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(f"compiling {kernel.fn.__name__} for {target} failed:\n{run.stderr[-3000:]}")
    out = json.loads(run.stdout)
    asm = {k: base64.b64decode(v) if k in ("cubin", "hsaco") else v for k, v in out["asm"].items()}
    return SimpleNamespace(target=target, asm=asm, metadata=SimpleNamespace(**out["metadata"]))


def count_instructions(code, mnemonic):
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic` ("ld.global.v4" counts
    ld.global.v4.b32; "mma.sync" counts every mma.sync.aligned... form). A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def compiled_facts(compiled, count=("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix")):
    """Facts about compiled code that do not need a GPU to read: the stages, instruction counts, the shared
    memory Triton allocates per program (metadata.shared), and registers and stack or scratch bytes per thread,
    from cuobjdump -res-usage on the cubin (NVIDIA) or the assembler's notes in the AMDGCN text (AMD)."""
    m = compiled.metadata
    facts = {"target": compiled.target, "stages": list(compiled.asm), "num_warps": m.num_warps,
             "num_stages": m.num_stages, "shared": m.shared}
    code = compiled.asm.get("ptx") or compiled.asm["amdgcn"]
    facts["count"] = {mnemonic: count_instructions(code, mnemonic) for mnemonic in count}
    if "cubin" in compiled.asm:
        tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
        with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
            f.write(compiled.asm["cubin"])
            f.flush()
            usage = subprocess.run([tool, "-res-usage", f.name], capture_output=True, text=True, check=True).stdout
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts


# -------------------------------------------------------------------------------- speed by arithmetic

GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}   # A100 is left out until its figures can be cited from a source checked for this series


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


def saved_bytes(fn, *args):
    """Run fn(*args) and count the bytes of the tensors autograd saves for the backward pass, each storage once,
    leaving out the storages of the arguments themselves (the caller holds those anyway). Returns (bytes, out)."""
    own = {a.untyped_storage().data_ptr() for a in args if isinstance(a, torch.Tensor)}
    seen = {}

    def pack(t):
        s = t.untyped_storage()
        if s.data_ptr() not in own:
            seen[s.data_ptr()] = s.nbytes()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        out = fn(*args)
    return sum(seen.values()), out


# ------------------------------------------------------------------------- Lesson 1: elementwise kernels

@triton.jit
def add_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    # As Triton's tutorial 01-vector-add: program pid handles elements pid * BLOCK ... pid * BLOCK + BLOCK - 1.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n                      # the last block may run past the end: those lanes neither load nor store
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, x + y, mask=mask)


def add(x, y, block=1024):
    assert x.shape == y.shape and x.dtype == y.dtype and x.is_contiguous() and y.is_contiguous()
    out = torch.empty_like(x)
    n = x.numel()
    add_kernel[(triton.cdiv(n, block),)](x, y, out, n, BLOCK=block)
    return out


def add_ref(x, y):
    return x + y


def add_bytes(n, elem):
    return 3 * n * elem   # read x and y, write the sum


@triton.jit
def swiglu_fwd_kernel(a_ptr, b_ptr, out_ptr, n, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # SwiGLU's activation silu(a) * b = a * sigmoid(a) * b in one pass: read a and b once, write once.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    a = tl.load(a_ptr + offs, mask=mask).to(ACC)   # tl.exp takes fp32 or fp64 only; 16-bit inputs are widened
    b = tl.load(b_ptr + offs, mask=mask).to(ACC)
    out = a / (1 + tl.exp(-a)) * b
    tl.store(out_ptr + offs, out.to(out_ptr.dtype.element_ty), mask=mask)


def swiglu_forward(a, b, block=1024):
    assert a.shape == b.shape and a.dtype == b.dtype and a.is_contiguous() and b.is_contiguous()
    out = torch.empty_like(a)
    n = a.numel()
    swiglu_fwd_kernel[(triton.cdiv(n, block),)](a, b, out, n, BLOCK=block, ACC=acc_type(a))
    return out


def swiglu_ref(a, b):
    """Three eager kernels, each reading its inputs from memory and writing its result back."""
    return a * torch.sigmoid(a) * b


def swiglu_bytes(n, elem, fused=True):
    """Fused: read a, b, write out. Eager (swiglu_ref): sigmoid reads 1 writes 1, each product reads 2 writes 1."""
    return (3 if fused else 2 + 3 + 3) * n * elem


# ------------------------------------------------------------- Lesson 2: reductions, softmax and norms

@triton.jit
def softmax_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # As tutorial 02-fused-softmax, one row per program (the tutorial loops over rows in persistent programs).
    row = tl.program_id(0).to(tl.int64)   # int64: row * in_stride passes 2^31 for 65,536 rows of 50,304
    cols = tl.arange(0, BLOCK)       # BLOCK >= n_cols: the whole row in one block
    mask = cols < n_cols
    x = tl.load(in_ptr + row * in_stride + cols, mask=mask, other=-float("inf")).to(tl.float32)
    x = x - tl.max(x, axis=0)        # masked lanes hold -inf: they change neither the max nor the sum
    num = tl.exp(x)
    y = num / tl.sum(num, axis=0)
    tl.store(out_ptr + row * out_stride + cols, y.to(out_ptr.dtype.element_ty), mask=mask)


def softmax(x):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=triton.next_power_of_2(n_cols))
    return out


@triton.jit
def softmax_looped_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # Rows longer than a block: pass 1 keeps a running max m and a running sum d of exp(x - m), rescaling d
    # whenever m grows (the online softmax of Milakov and Gimelshein, 2018); pass 2 writes exp(x - m) / d.
    row = tl.program_id(0).to(tl.int64)
    in_ptr += row * in_stride
    out_ptr += row * out_stride
    m = tl.full([], -float("inf"), tl.float32)
    d = tl.zeros([], tl.float32)
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(in_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(tl.float32)
        m_new = tl.maximum(m, tl.max(x, axis=0))
        d = d * tl.exp(m - m_new) + tl.sum(tl.exp(x - m_new), axis=0)
        m = m_new
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(in_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(tl.float32)
        tl.store(out_ptr + cols, (tl.exp(x - m) / d).to(out_ptr.dtype.element_ty), mask=cols < n_cols)


def softmax_looped(x, block=256):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_looped_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=block)
    return out


def softmax_ref(x):
    return torch.softmax(x.float(), dim=-1).to(x.dtype)


def softmax_bytes(rows, cols, elem, kind="fused"):
    """Bytes moved: "fused" reads the matrix once and writes it once; "looped" reads it twice; "eager" counts
    tutorial 02's naive_softmax, five PyTorch kernels that read 5RC + 2R and write 3RC + 2R elements."""
    n = {"fused": 2 * rows * cols, "looped": 3 * rows * cols, "eager": 8 * rows * cols + 4 * rows}[kind]
    return n * elem


@triton.jit
def rmsnorm_fwd_kernel(x_ptr, w_ptr, y_ptr, rstd_ptr, stride, n_cols, eps, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # y = x / sqrt(mean(x^2) + eps) * w, one row per program; 1/rms is saved for the backward pass.
    row = tl.program_id(0).to(tl.int64)   # int64, as in softmax_kernel
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    rstd = 1 / tl.sqrt(tl.sum(x * x, axis=0) / n_cols + eps)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * stride + cols, (x * rstd * w).to(y_ptr.dtype.element_ty), mask=mask)


def rmsnorm_forward(x, weight, eps=1e-5):
    """Returns y and 1/rms per row (float32, or float64 for float64 inputs). Normalises over the last axis."""
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")
    x = x.reshape(-1, n_cols).contiguous()
    weight = weight.contiguous()   # the kernel reads the gain at unit stride; a slice such as w[::2] is copied
    y = torch.empty_like(x)
    rstd = torch.empty(x.shape[0], dtype=torch_dtype(acc_type(x)), device=x.device)
    rmsnorm_fwd_kernel[(x.shape[0],)](x, weight, y, rstd, x.stride(0), n_cols, eps,
                                      BLOCK=triton.next_power_of_2(n_cols), ACC=acc_type(x))
    return y.reshape(shape), rstd


def rmsnorm_ref(x, weight, eps=1e-5):
    return F.rms_norm(x.float(), (x.shape[-1],), weight.float(), eps).to(x.dtype)


@triton.jit
def layernorm_fwd_kernel(x_ptr, w_ptr, b_ptr, y_ptr, mean_ptr, rstd_ptr, stride, n_cols, eps, BLOCK: tl.constexpr):
    # As tutorial 05-layer-norm's forward pass, with the whole row in one block instead of a loop over blocks.
    row = tl.program_id(0).to(tl.int64)   # int64, as in softmax_kernel
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(tl.float32)
    mean = tl.sum(x, axis=0) / n_cols
    xc = tl.where(mask, x - mean, 0.0)    # masked lanes would otherwise add mean^2 to the variance
    rstd = 1 / tl.sqrt(tl.sum(xc * xc, axis=0) / n_cols + eps)
    w = tl.load(w_ptr + cols, mask=mask).to(tl.float32)
    b = tl.load(b_ptr + cols, mask=mask).to(tl.float32)
    tl.store(mean_ptr + row, mean)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * stride + cols, (xc * rstd * w + b).to(y_ptr.dtype.element_ty), mask=mask)


def layernorm_forward(x, weight, bias, eps=1e-5):
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")
    x = x.reshape(-1, n_cols).contiguous()
    if bias.shape != (n_cols,) or bias.device != x.device:
        raise ValueError("expected a bias vector matching the last dimension on the input device")
    weight, bias = weight.contiguous(), bias.contiguous()   # read at unit stride, like the gain of RMSNorm
    y = torch.empty_like(x)
    mean = torch.empty(x.shape[0], dtype=torch.float32, device=x.device)
    rstd = torch.empty_like(mean)
    layernorm_fwd_kernel[(x.shape[0],)](x, weight, bias, y, mean, rstd, x.stride(0), n_cols, eps,
                                        BLOCK=triton.next_power_of_2(n_cols))
    return y.reshape(shape), mean, rstd


def layernorm_ref(x, weight, bias, eps=1e-5):
    return F.layer_norm(x.float(), (x.shape[-1],), weight.float(), bias.float(), eps).to(x.dtype)


def norm_bytes(rows, cols, elem, params=1):
    """A norm's forward pass: read x, write y (rows x cols each), read `params` vectors of cols (w; w and b),
    write one or two fp32 numbers per row (1/rms; mean and 1/std)."""
    return 2 * rows * cols * elem + params * cols * elem + params * 4 * rows


# ------------------------------------------------------------------------- Lesson 4: matrix multiplication

@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm, stride_cn,
                  BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr, DOT: tl.constexpr):
    # As tutorial 03-matrix-multiplication (without autotuning). C = A @ B, one BM x BN tile of C per program.
    # Grouped ordering: programs walk down GROUP_M rows of tiles before moving right, so tiles of A and B that
    # neighbouring programs share are still in L2 when they are needed again.
    pid = tl.program_id(0)
    num_pid_m = tl.cdiv(M, BM)
    num_pid_n = tl.cdiv(N, BN)
    num_pid_in_group = GROUP_M * num_pid_n
    group_id = pid // num_pid_in_group
    first_pid_m = group_id * GROUP_M
    group_size_m = min(num_pid_m - first_pid_m, GROUP_M)   # the last group may be shorter
    pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)
    pid_n = (pid % num_pid_in_group) // group_size_m

    # Rows of A and columns of B past the edge wrap round (% M, % N): their loads stay in bounds and need no
    # mask, and the results they produce are never stored. Only K needs a mask, as zeros add nothing to a dot.
    offs_am = (pid_m * BM + tl.arange(0, BM)) % M
    offs_bn = (pid_n * BN + tl.arange(0, BN)) % N
    offs_k = tl.arange(0, BK)
    a_ptrs = a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak
    b_ptrs = b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn
    acc = tl.zeros((BM, BN), dtype=tl.float32)             # accumulate in fp32 whatever the inputs
    for k in range(0, tl.cdiv(K, BK)):
        a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0).to(DOT)
        b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0).to(DOT)
        acc = tl.dot(a, b, acc)                            # tensor cores on a GPU; fp32 inputs use TF32 there
        a_ptrs += BK * stride_ak
        b_ptrs += BK * stride_bk

    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    c_ptrs = c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn
    tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def matmul(a, b, BM=64, BN=64, BK=32, group_m=8):
    """A @ B in a's dtype, accumulated in fp32. In Triton 3.9.0 tl.dot needs BK of at least 16 for 16-bit
    inputs and 8 for fp32 (min_dot_size); BM and BN have no minimum."""
    (M, K), (K2, N) = a.shape, b.shape
    assert K == K2 and a.dtype == b.dtype
    c = torch.empty(M, N, dtype=a.dtype, device=a.device)
    grid = (triton.cdiv(M, BM) * triton.cdiv(N, BN),)
    matmul_kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1),
                        BM=BM, BN=BN, BK=BK, GROUP_M=group_m, DOT=dot_type(a))
    return c


def matmul_ref(a, b):
    return (a.float() @ b.float()).to(a.dtype)


def matmul_flops(M, N, K):
    return 2 * M * N * K


def matmul_bytes(M, N, K, elem):
    """The least traffic: read A and B once, write C once."""
    return (M * K + K * N + M * N) * elem


def tile_intensity(BM, BN, elem):
    """FLOPs per byte loaded for one BM x BN tile of C: each step of K loads BM x BK of A and BK x BN of B and
    does 2 BM BN BK FLOPs, so BK cancels."""
    return 2 * BM * BN / ((BM + BN) * elem)


def program_order(num_pid_m, num_pid_n, group_m=1):
    """The (pid_m, pid_n) tile of C each program computes, in launch order, as matmul_kernel maps program ids.
    group_m=1 is row-major order."""
    order = []
    for pid in range(num_pid_m * num_pid_n):
        group_id = pid // (group_m * num_pid_n)
        first = group_id * group_m
        size = min(num_pid_m - first, group_m)
        order.append((first + (pid % (group_m * num_pid_n)) % size, (pid % (group_m * num_pid_n)) // size))
    return order


def tile_loads(num_pid_m, num_pid_n, num_k, group_m=1, cache_tiles=None, wave=None, programs=None):
    """Tiles of A and B read from memory in a simple model of L2. Programs run `wave` at a time in launch order
    (all at once if None) and step through K together; the cache holds the `cache_tiles` tiles used most
    recently (unlimited if None). `programs` stops after the first so many programs. With an unlimited cache
    and one wave it counts the distinct tiles the programs need: for 9 x 9 tiles of C and 9 of K, the first 9
    programs need 90 tiles in row-major order and 54 grouped by 3 (tutorial 03)."""
    order = program_order(num_pid_m, num_pid_n, group_m)[:programs]
    wave = wave or len(order)
    cache, loads = OrderedDict(), 0
    for first in range(0, len(order), wave):
        for k in range(num_k):
            for pid_m, pid_n in order[first:first + wave]:
                for tile in (("A", pid_m, k), ("B", k, pid_n)):
                    if tile in cache:
                        cache.move_to_end(tile)
                    else:
                        loads += 1
                        cache[tile] = True
                        if cache_tiles is not None and len(cache) > cache_tiles:
                            cache.popitem(last=False)   # evict the least recently used tile
    return loads


# ------------------------------------------------------------------- Lesson 5: backward passes, autograd

@triton.jit
def rmsnorm_bwd_kernel(dy_ptr, x_ptr, w_ptr, rstd_ptr, dx_ptr, dw_ptr, stride, n_rows, n_cols, rows_per_program,
                       BLOCK: tl.constexpr, ACC: tl.constexpr, ATOMIC: tl.constexpr, COMPUTE_DW: tl.constexpr):
    # With xhat = x / rms and g = dy * w:  dx = (g - xhat * mean(g * xhat)) / rms,  dw = sum over rows of dy * xhat.
    # Each program takes a run of rows (as Liger Kernel's RMSNorm backward does), adds up its share of dw in
    # registers, then either adds it into dw with atomics or writes it as one row of partial sums. COMPUTE_DW=False
    # (a frozen gain, as Liger's COMPUTE_DW) skips dw.
    pid = tl.program_id(0).to(tl.int64)   # int64, as in the forward kernels: row * stride can pass 2^31
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    dw = tl.zeros([BLOCK], dtype=ACC)
    for row in range(pid * rows_per_program, min((pid + 1) * rows_per_program, n_rows)):
        x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
        dy = tl.load(dy_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
        rstd = tl.load(rstd_ptr + row)
        xhat = x * rstd
        g = dy * w
        dx = (g - xhat * tl.sum(g * xhat, axis=0) / n_cols) * rstd
        tl.store(dx_ptr + row * stride + cols, dx.to(dx_ptr.dtype.element_ty), mask=mask)
        if COMPUTE_DW:
            dw += dy * xhat
    if COMPUTE_DW:
        if ATOMIC:   # one row of sums that every program adds into; on a GPU the order of the additions varies
            tl.atomic_add(dw_ptr + cols, dw, mask=mask)
        else:        # stage 1 of 2: a row of partial sums per program; sum_rows_kernel adds them in a fixed order
            tl.store(dw_ptr + pid * n_cols + cols, dw, mask=mask)


@triton.jit
def sum_rows_kernel(in_ptr, out_ptr, n_rows, n_cols, BLOCK_R: tl.constexpr, BLOCK_C: tl.constexpr):
    # Stage 2: column sums of an n_rows x n_cols matrix, BLOCK_C columns per program, like tutorial 05's
    # _layer_norm_bwd_dwdb. The order of the additions is fixed, so the result is the same on every run.
    cols = tl.program_id(0) * BLOCK_C + tl.arange(0, BLOCK_C)
    acc = tl.zeros((BLOCK_R, BLOCK_C), dtype=in_ptr.dtype.element_ty)
    for start in range(0, n_rows, BLOCK_R):
        rows = start + tl.arange(0, BLOCK_R)
        mask = (rows[:, None] < n_rows) & (cols[None, :] < n_cols)
        acc += tl.load(in_ptr + rows[:, None] * n_cols + cols[None, :], mask=mask, other=0.0)
    tl.store(out_ptr + cols, tl.sum(acc, axis=0), mask=cols < n_cols)


def rmsnorm_backward(dy, x, weight, rstd, dw_mode="two-stage", programs=None):
    """dx and dweight; dweight summed over rows by atomics (dw_mode="atomic") or by two kernels ("two-stage"),
    or not at all (None, for a frozen gain). On a GPU, `programs` would be a few per SM; here fewer run faster."""
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")
    if dy.shape != shape or dy.device != x.device or rstd.device != x.device or rstd.numel() != x.numel() // n_cols:
        raise ValueError("expected one gradient per element and one inverse RMS per row on the input device")
    rstd = rstd.contiguous()
    x, dy = x.reshape(-1, n_cols).contiguous(), dy.reshape(-1, n_cols).contiguous()   # strides of dy are not ours
    weight = weight.contiguous()   # read at unit stride, as in rmsnorm_forward
    n_rows = x.shape[0]
    programs = programs or min(n_rows, 64)
    rows_per_program = triton.cdiv(n_rows, programs)
    programs = triton.cdiv(n_rows, rows_per_program)
    dx = torch.empty_like(x)
    acc = torch_dtype(acc_type(x))
    atomic = dw_mode == "atomic"
    if dw_mode is None:
        dw_buf = None
    elif atomic:
        dw_buf = torch.zeros(n_cols, dtype=acc, device=x.device)
    else:
        dw_buf = x.new_empty(programs, n_cols, dtype=acc)
    rmsnorm_bwd_kernel[(programs,)](dy, x, weight, rstd, dx, dw_buf, x.stride(0), n_rows, n_cols, rows_per_program,
                                    BLOCK=triton.next_power_of_2(n_cols), ACC=acc_type(x), ATOMIC=atomic,
                                    COMPUTE_DW=dw_mode is not None)
    if dw_mode is None:
        return dx.reshape(shape), None
    if atomic:
        dw = dw_buf
    else:
        dw = x.new_empty(n_cols, dtype=acc)
        sum_rows_kernel[(triton.cdiv(n_cols, 128),)](dw_buf, dw, programs, n_cols, BLOCK_R=16, BLOCK_C=128)
    return dx.reshape(shape), dw.to(weight.dtype)


class RMSNormFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, weight, eps=1e-5, dw_mode="two-stage"):
        y, rstd = rmsnorm_forward(x, weight, eps)
        ctx.save_for_backward(x, weight, rstd)   # 1/rms per row: 4 bytes a row spare recomputing the sum of squares
        ctx.dw_mode = dw_mode                    # not a tensor: kept on ctx
        return y

    @staticmethod
    def backward(ctx, dy):
        x, weight, rstd = ctx.saved_tensors
        dw_mode = ctx.dw_mode if ctx.needs_input_grad[1] else None   # a frozen gain skips dweight
        dx, dw = rmsnorm_backward(dy, x, weight, rstd, dw_mode)
        return dx, dw, None, None                # one gradient per input of forward; None for eps and dw_mode


def rmsnorm(x, weight, eps=1e-5, dw_mode="two-stage"):
    return RMSNormFunction.apply(x, weight, eps, dw_mode)


def rmsnorm_bwd_bytes(rows, cols, elem, programs):
    """Read dy and x, write dx (rows x cols each), read w, read 1/rms (fp32, a row each); two-stage dweight writes
    and rereads `programs` fp32 rows of partial sums and writes dweight."""
    return 3 * rows * cols * elem + cols * elem + 4 * rows + 2 * programs * cols * 4 + cols * elem


@triton.jit
def swiglu_bwd_kernel(a_ptr, b_ptr, dout_ptr, da_ptr, db_ptr, n, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # out = silu(a) * b, silu(a) = a * s with s = sigmoid(a):  db = dout * silu(a),
    # da = dout * b * silu'(a) with silu'(a) = s * (1 + a * (1 - s)). silu(a) is recomputed, not saved.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    a = tl.load(a_ptr + offs, mask=mask).to(ACC)
    b = tl.load(b_ptr + offs, mask=mask).to(ACC)
    dout = tl.load(dout_ptr + offs, mask=mask).to(ACC)
    s = 1 / (1 + tl.exp(-a))
    tl.store(db_ptr + offs, (dout * a * s).to(db_ptr.dtype.element_ty), mask=mask)
    tl.store(da_ptr + offs, (dout * b * s * (1 + a * (1 - s))).to(da_ptr.dtype.element_ty), mask=mask)


def swiglu_backward(a, b, dout, block=1024):
    dout = dout.contiguous()
    da, db = torch.empty_like(a), torch.empty_like(b)
    n = a.numel()
    swiglu_bwd_kernel[(triton.cdiv(n, block),)](a, b, dout, da, db, n, BLOCK=block, ACC=acc_type(a))
    return da, db


class SwiGLUFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, a, b):
        ctx.save_for_backward(a, b)   # the inputs only: silu(a) costs less to recompute than to store and reload
        return swiglu_forward(a, b)

    @staticmethod
    def backward(ctx, dout):
        a, b = ctx.saved_tensors
        return swiglu_backward(a, b, dout)


def swiglu(a, b):
    return SwiGLUFunction.apply(a, b)


# ----------------------------------------------------------------------- Lesson 6: a fused cross-entropy

@triton.jit
def cross_entropy_kernel(logits_ptr, stride, targets_ptr, loss_ptr, lse_ptr, n_cols, n_valid, z_loss, ignore_index,
                         BLOCK: tl.constexpr, ACC: tl.constexpr):
    # Follows Liger Kernel's liger_cross_entropy_kernel (src/liger_kernel/ops/cross_entropy.py at b8acbbe), without
    # its label smoothing, class weights and soft-capping. One program per row (token): pass 1 finds the
    # log-sum-exp with an online max and sum; pass 2 writes the gradient over the logits, which are no longer needed.
    row = tl.program_id(0).to(tl.int64)       # int64: row * stride passes 2^31 once tokens x vocabulary does
    logits_ptr += row * stride
    y = tl.load(targets_ptr + row)
    if y == ignore_index:                     # no loss and a zero gradient
        for start in range(0, n_cols, BLOCK):
            cols = start + tl.arange(0, BLOCK)
            tl.store(logits_ptr + cols, 0.0, mask=cols < n_cols)
        tl.store(loss_ptr + row, 0.0)
        tl.store(lse_ptr + row, 0.0)
        return
    # Read the target's logit before any gradient is written. (On a GPU, pass 1's reductions make every warp of
    # the program wait for the others, so no warp can be overwriting it in pass 2 yet.)
    x_y = tl.load(logits_ptr + y).to(ACC)
    m = tl.full([], -float("inf"), ACC)       # running max
    d = tl.zeros([], ACC)                     # running sum of exp(x - m)
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(logits_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(ACC)
        m_new = tl.maximum(m, tl.max(x, axis=0))
        d = d * tl.exp(m - m_new) + tl.sum(tl.exp(x - m_new), axis=0)
        m = m_new
    lse = m + tl.log(d)
    # loss = (lse - x_y + z_loss * lse^2) / n_valid, so d loss / dx_j = (p_j (1 + 2 z_loss lse) - [j = y]) / n_valid
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(logits_ptr + cols, mask=cols < n_cols, other=0.0).to(ACC)
        p = tl.exp(x - lse)
        grad = (p * (1 + 2 * z_loss * lse) - tl.where(cols == y, 1.0, 0.0)) / n_valid
        tl.store(logits_ptr + cols, grad.to(logits_ptr.dtype.element_ty), mask=cols < n_cols)
    tl.store(loss_ptr + row, lse - x_y)
    tl.store(lse_ptr + row, lse)


def _scale_grad(grad, dloss):
    # A scale of 65536 would overflow if cast directly to fp16.
    if grad.dtype == torch.float16:
        return (grad.float() * dloss.float()).to(grad.dtype)
    return grad * dloss.to(grad.dtype)


def _valid_targets(targets, n, vocab, device, ignore_index):
    """Validate once per batch, before any program uses a target as a pointer offset."""
    if targets.shape != (n,) or targets.dtype not in (torch.int32, torch.int64):
        raise ValueError("expected one int32 or int64 target per row")
    if targets.device != device or not targets.is_contiguous():
        raise ValueError("targets must be contiguous on the input device")
    valid = targets != ignore_index
    if (valid & ((targets < 0) | (targets >= vocab))).any():
        raise ValueError("a non-ignored target is outside the vocabulary")
    count = int(valid.sum())
    if count == 0:
        raise ValueError("mean loss requires at least one non-ignored target")
    return count


def _cross_entropy_rows(logits, targets, loss_rows, lse_rows, n_valid, z_loss, ignore_index, block):
    n_rows, n_cols = logits.shape
    assert logits.stride(1) == 1 and targets.is_contiguous()
    block = block or min(triton.next_power_of_2(n_cols), 32768)   # Liger's cap: 32,768 logits per block
    cross_entropy_kernel[(n_rows,)](logits, logits.stride(0), targets, loss_rows, lse_rows, n_cols, n_valid, z_loss,
                                    ignore_index, BLOCK=block, ACC=acc_type(logits))


def cross_entropy_forward(logits, targets, z_loss=0.0, ignore_index=-100, block=None):
    """Mean cross-entropy over the tokens whose target is not ignore_index, plus z_loss x mean(lse^2) over the
    same tokens (PaLM's z-loss). Returns (loss, cross-entropy); afterwards `logits` holds d loss / d logits."""
    n, vocab = logits.shape
    if logits.stride(1) != 1 or (n > 1 and logits.stride(0) < vocab):
        raise ValueError("logit rows must be disjoint and contiguous within a row")
    n_valid = _valid_targets(targets, n, vocab, logits.device, ignore_index)
    acc = torch_dtype(acc_type(logits))
    loss_rows = logits.new_empty(logits.shape[0], dtype=acc)
    lse_rows = torch.empty_like(loss_rows)
    _cross_entropy_rows(logits, targets, loss_rows, lse_rows, n_valid, z_loss, ignore_index, block)
    ce = loss_rows.sum() / n_valid
    return ce + z_loss * lse_rows.square().sum() / n_valid, ce


class CrossEntropyFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, logits, targets, z_loss=0.0, ignore_index=-100, inplace=True):
        # inplace: the gradient overwrites the caller's logits (the memory saving); only when nothing else needs them
        grad = logits if inplace else logits.detach().clone()
        loss, ce = cross_entropy_forward(grad, targets, z_loss, ignore_index)
        ctx.save_for_backward(grad)
        ctx.mark_non_differentiable(ce)   # the cross-entropy alone is for logging
        return loss, ce

    @staticmethod
    def backward(ctx, dloss, dce):
        (grad,) = ctx.saved_tensors
        return (grad if dloss.item() == 1.0 else _scale_grad(grad, dloss)), None, None, None, None


def cross_entropy(logits, targets, z_loss=0.0, ignore_index=-100, inplace=True):
    return CrossEntropyFunction.apply(logits, targets, z_loss, ignore_index, inplace)


def cross_entropy_ref(logits, targets, z_loss=0.0, ignore_index=-100):
    """(loss, cross-entropy) in float32 (float64 for float64 logits), as Pretraining in Practice's lm_loss, but
    with the z-loss averaged over the tokens that are not ignored."""
    logits = logits.double() if logits.dtype == torch.float64 else logits.float()
    ce = F.cross_entropy(logits, targets, ignore_index=ignore_index)
    valid = targets != ignore_index
    z = (torch.logsumexp(logits, dim=-1).square() * valid).sum() / valid.sum()
    return ce + z_loss * z, ce


def fused_linear_cross_entropy_forward(x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
    """The loss of logits = x @ weight.T without ever holding all of them. Tokens go through in chunks; a chunk's
    logits are turned into their own gradient by the cross-entropy kernel, which at once gives that chunk's
    dx = grad @ weight and its share of dweight = sum of grad.T @ x. Follows Liger Kernel's
    fused_linear_cross_entropy_forward (src/liger_kernel/ops/fused_linear_cross_entropy.py at b8acbbe), with
    PyTorch for the two matrix products, as Liger does. Returns (loss, cross-entropy, dx, dweight)."""
    n, h = x.shape
    v = weight.shape[0]
    if chunk is None:   # Liger's rule: chunk x V logits about as large as the n x h input
        chunk = min(triton.next_power_of_2(triton.cdiv(n, triton.cdiv(v, h))), n)
    if chunk < 1:
        raise ValueError("chunk must be positive")
    n_valid = _valid_targets(targets, n, v, x.device, ignore_index)
    acc = torch_dtype(acc_type(x))
    loss_rows, lse_rows = x.new_empty(n, dtype=acc), x.new_empty(n, dtype=acc)
    dx = torch.empty_like(x)
    dweight = torch.zeros(v, h, dtype=acc, device=x.device)
    for start in range(0, n, chunk):
        end = min(start + chunk, n)
        logits = x[start:end] @ weight.T                  # the only logits that exist at any time
        _cross_entropy_rows(logits, targets[start:end], loss_rows[start:end], lse_rows[start:end], n_valid,
                            z_loss, ignore_index, None)  # now logits holds d loss / d logits
        dx[start:end] = logits @ weight
        if logits.dtype == acc:                           # accumulate in place: no V x H temporary per chunk
            dweight.addmm_(logits.T, x[start:end])
        elif logits.is_cuda:                              # 16-bit products added into fp32 in place, as Liger
            torch.addmm(dweight, logits.T, x[start:end], out_dtype=acc, out=dweight)   # does (CUDA only)
        else:
            dweight += (logits.T @ x[start:end]).to(acc)
        del logits                                        # free this chunk before the next is made, as Liger does
    ce = loss_rows.sum() / n_valid
    return ce + z_loss * lse_rows.square().sum() / n_valid, ce, dx, dweight.to(weight.dtype)


class FusedLinearCrossEntropyFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
        loss, ce, dx, dweight = fused_linear_cross_entropy_forward(x, weight, targets, z_loss, ignore_index, chunk)
        ctx.save_for_backward(dx, dweight)   # the gradients are computed in the forward pass
        ctx.mark_non_differentiable(ce)
        return loss, ce

    @staticmethod
    def backward(ctx, dloss, dce):
        dx, dweight = ctx.saved_tensors
        if dloss.item() != 1.0:
            dx, dweight = _scale_grad(dx, dloss), _scale_grad(dweight, dloss)
        return dx, dweight, None, None, None, None


def fused_linear_cross_entropy(x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
    return FusedLinearCrossEntropyFunction.apply(x, weight, targets, z_loss, ignore_index, chunk)


def cross_entropy_bytes(n_tokens, vocab, elem):
    """The fused kernel's traffic: the logits read twice (the log-sum-exp pass, the gradient pass) and the
    gradient written once over them; a target, a loss and a log-sum-exp per token."""
    return 3 * n_tokens * vocab * elem + n_tokens * (8 + 4 + 4)


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and an optional document mask for packed sequences.
    # Tensors are contiguous: q, o (B, H, T, D); k, v (B, H / group, T, D); lse (B, H, T); doc (B, T).
    # One program per block of BM queries of one head: it streams over blocks of BN keys, keeping a running max
    # m_i, a running sum l_i and an output accumulator scaled to m_i, and never holds the T x T scores.
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = b * (n_heads // group) + (bh % n_heads) // group
    q_ptr += bh.to(tl.int64) * T * D
    o_ptr += bh.to(tl.int64) * T * D
    k_ptr += kvh.to(tl.int64) * T * D
    v_ptr += kvh.to(tl.int64) * T * D
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
        s = tl.where(valid, s, -float("inf"))
        m_new = tl.maximum(m_i, tl.max(s, axis=1))
        m_use = tl.where(m_new == -float("inf"), 0.0, m_new)   # a row with no valid key yet: avoid -inf - (-inf)
        alpha = tl.exp2(m_i - m_use)                            # rescales what was summed against the old max
        p = tl.exp2(s - m_use[:, None])
        l_i = l_i * alpha + tl.sum(p, axis=1)
        acc = acc * alpha[:, None] + tl.dot(p.to(DOT), v).to(ACC)
        m_i = m_new
    l_i = tl.where(l_i == 0.0, 1.0, l_i)   # a row with no valid key at all (padding past T under a document mask)
    acc = acc / l_i[:, None]
    lse = (m_i + tl.log2(l_i)) * 0.6931471805599453   # natural-log log-sum-exp of the scaled scores, per query
    tl.store(o_ptr + offs_m[:, None] * D + offs_d[None, :], acc.to(o_ptr.dtype.element_ty), mask=offs_m[:, None] < T)
    tl.store(lse_ptr + bh.to(tl.int64) * T + offs_m, lse, mask=offs_m < T)


def _attention_args(q, k, v, sm_scale, doc):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")
    doc = None if doc is None else doc.contiguous()
    return B, H, T, D, H // k.shape[1], sm_scale, doc


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token; a query
    attends only to keys of its own document (and, if causal, not after it)."""
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, doc, H, group, T, sm_scale, D=D, BM=BM, BN=BN,
                                                  CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q),
                                                  DOT=dot_type(q))
    return o, lse


@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)


@triton.jit
def flash_bwd_dkdv_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dk_ptr, dv_ptr, doc_ptr,
                          n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                          CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BN keys of one key-value head. It recomputes P^T from the saved log-sum-exp
    # block by block over the queries of every head in its group, and accumulates dV = P^T dO and
    # dK = scale * dS^T Q with dS = P * (dP - D), dP = dO V^T. Looping over the group here, not launching a
    # program per query head, keeps grouped-query attention free of atomics.
    pid_n = tl.program_id(0)
    bkv = tl.program_id(1)
    n_kv = n_heads // group
    b = bkv // n_kv
    offs_n = pid_n * BN + tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    kv_ptrs = bkv.to(tl.int64) * T * D + offs_n[:, None] * D + offs_d[None, :]
    k = tl.load(k_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    v = tl.load(v_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_k = tl.load(doc_ptr + b * T + offs_n, mask=offs_n < T, other=-2)
    dk = tl.zeros([BN, D], ACC)
    dv = tl.zeros([BN, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    if CAUSAL:
        lo = (pid_n * BN // BM) * BM   # queries before this key block cannot see it
    else:
        lo = 0
    for g in range(group):
        bh = (b * n_heads + (bkv % n_kv) * group + g).to(tl.int64)
        for start_m in range(lo, T, BM):
            offs_m = start_m + tl.arange(0, BM)
            q_ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
            q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            lse = tl.load(lse_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            delta = tl.load(delta_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
            p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)
            valid = (offs_n[:, None] < T) & (offs_m[None, :] < T)
            if CAUSAL:
                valid = valid & (offs_m[None, :] >= offs_n[:, None])
            if HAS_DOC:
                doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
                valid = valid & (doc_q[None, :] == doc_k[:, None])
            p_t = tl.where(valid, p_t, 0.0)
            dv += tl.dot(p_t.to(DOT), do).to(ACC)
            dp_t = tl.dot(v, tl.trans(do)).to(ACC)
            ds_t = p_t * (dp_t - delta[None, :])
            dk += tl.dot(ds_t.to(DOT), q).to(ACC)
    tl.store(dk_ptr + kv_ptrs, (dk * sm_scale).to(dk_ptr.dtype.element_ty), mask=offs_n[:, None] < T)
    tl.store(dv_ptr + kv_ptrs, dv.to(dv_ptr.dtype.element_ty), mask=offs_n[:, None] < T)


@triton.jit
def flash_bwd_dq_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dq_ptr, doc_ptr, n_heads, group, T, sm_scale,
                        D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                        HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BM queries of one head: dQ = scale * dS K, over the key blocks the forward pass
    # visited. (Tutorial 06 computes dQ in the same launch as dK and dV; a second kernel is easier to read.)
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = (b * (n_heads // group) + (bh % n_heads) // group).to(tl.int64)
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    q_ptrs = bh.to(tl.int64) * T * D + offs_m[:, None] * D + offs_d[None, :]
    q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    lse = tl.load(lse_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    delta = tl.load(delta_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    dq = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        kv_ptrs = kvh * T * D + cols[:, None] * D + offs_d[None, :]
        k = tl.load(k_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        p = tl.exp2(s - lse[:, None] * 1.4426950408889634)
        valid = (offs_m[:, None] < T) & (cols[None, :] < T)
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
        p = tl.where(valid, p, 0.0)
        dp = tl.dot(do, tl.trans(v)).to(ACC)
        ds = p * (dp - delta[:, None])
        dq += tl.dot(ds.to(DOT), k).to(ACC)
    tl.store(dq_ptr + q_ptrs, (dq * sm_scale).to(dq_ptr.dtype.element_ty), mask=offs_m[:, None] < T)


def flash_attention_backward(do, q, k, v, o, lse, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    if do.shape != q.shape or o.shape != q.shape or lse.shape != (B, H, T):
        raise ValueError("attention outputs and gradients must match the forward pass")
    if any(x.device != q.device for x in (o, do, lse)):
        raise ValueError("attention outputs and gradients must be on the input device")
    q, k, v, o, lse = (x.contiguous() for x in (q, k, v, o, lse))
    do = do.contiguous()
    flags = dict(D=D, BM=BM, BN=BN, CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q), DOT=dot_type(q))
    delta = torch.empty_like(lse)
    flash_bwd_preprocess_kernel[(triton.cdiv(T, BM), B * H)](o, do, delta, T, D=D, BM=BM, ACC=acc_type(q))
    dk, dv = torch.empty_like(k), torch.empty_like(v)
    flash_bwd_dkdv_kernel[(triton.cdiv(T, BN), B * H // group)](q, k, v, do, lse, delta, dk, dv, doc, H, group, T,
                                                                sm_scale, **flags)
    dq = torch.empty_like(q)
    flash_bwd_dq_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, do, lse, delta, dq, doc, H, group, T, sm_scale, **flags)
    return dq, dk, dv


class FlashAttentionFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
        q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
        o, lse = flash_attention_forward(q, k, v, causal, sm_scale, doc, BM, BN)
        ctx.save_for_backward(q, k, v, o, lse)   # O(T) per head beyond the inputs: the scores are recomputed
        ctx.args = (causal, sm_scale, doc, BM, BN)
        return o

    @staticmethod
    def backward(ctx, do):
        q, k, v, o, lse = ctx.saved_tensors
        return (*flash_attention_backward(do, q, k, v, o, lse, *ctx.args), None, None, None, None, None)


def flash_attention(q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    return FlashAttentionFunction.apply(q, k, v, causal, sm_scale, doc, BM, BN)


def attention_mask(T, causal=True, doc=None, device=None):
    """The dense boolean mask (True: may attend) that flash attention applies block by block: (T, T) or (B, T, T)."""
    mask = torch.ones(T, T, dtype=torch.bool, device=device)
    if causal:
        mask = mask.tril()
    if doc is not None:
        mask = mask & (doc[:, :, None] == doc[:, None, :])
    return mask


def attention_ref(q, k, v, causal=True, sm_scale=None, doc=None):
    """PyTorch's scaled_dot_product_attention with the same mask, in float32 (float64 for float64 inputs)."""
    dt = torch.float64 if q.dtype == torch.float64 else torch.float32
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    if doc is not None:
        mask = mask[:, None]   # (B, 1, T, T): the same for every head
    out = F.scaled_dot_product_attention(q.to(dt), k.to(dt), v.to(dt), attn_mask=mask, scale=sm_scale,
                                         enable_gqa=k.shape[1] < q.shape[1])
    return out.to(q.dtype)


def attention_lse_ref(q, k, causal=True, sm_scale=None, doc=None):
    """The log-sum-exp of each query's masked, scaled scores, which the forward kernel saves."""
    D = q.shape[-1]
    group = q.shape[1] // k.shape[1]
    k = k.double().repeat_interleave(group, dim=1)
    s = q.double() @ k.transpose(-1, -2) * (1 / math.sqrt(D) if sm_scale is None else sm_scale)
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    s = s.masked_fill(~(mask[:, None] if doc is not None else mask), -float("inf"))
    return torch.logsumexp(s, dim=-1)


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def flash_block_pairs(T, BM, BN, causal=True):
    """(query block, key block) pairs the forward kernel computes; T x T over BM x BN tiles if not causal."""
    blocks_m = triton.cdiv(T, BM)
    if not causal:
        return blocks_m * triton.cdiv(T, BN)
    return sum(triton.cdiv(min((m + 1) * BM, T), BN) for m in range(blocks_m))


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)
