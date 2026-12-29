"""Tests and timings of kernels.py. Run with: python3 -s test_kernels.py  (about 90 seconds; --quick skips the
compiled code, --all-targets compiles every kernel for sm_80 and gfx942 as well as sm_90, --bench adds timings at
the sizes a lesson might use).

Every check prints PASS or FAIL. Kernels run in Triton's interpreter on CPU tensors; the time after each check is
the interpreter's (single process), which decides what a lesson can afford. Errors of 16-bit results are measured
against a float32 reference computed from the same 16-bit inputs, as max |out - ref| / max |ref|."""
import re
import sys
import time

import kernels as K   # first: it sets TRITON_INTERPRET=1 before triton is imported

import torch
import torch.nn.functional as F
import triton
import triton.language as tl

torch.set_num_threads(1)   # the references' float sums depend on the thread count; one thread fixes this variable on the current CPU
failures = []
QUICK = "--quick" in sys.argv
ALL_TARGETS = "--all-targets" in sys.argv   # compile every kernel for sm_80 and gfx942 too, not only sm_90
BENCH = "--bench" in sys.argv               # also time the kernels at sizes a lesson might use
TIMES = []                 # (section, check, seconds) for the summary at the end
SECTION = [""]
F16, BF16, F32, F64 = torch.float16, torch.bfloat16, torch.float32, torch.float64
# Largest error relative to the largest reference value: 1 ulp of the output type (a 16-bit result rounded from an
# fp32 one is within half an ulp of it; the interpreter truncates to bf16, which is within one ulp), and for fp32
# a few hundred ulps for different orders of summation.
TOL = {F32: 1e-5, F16: 2 ** -10, BF16: 2 ** -7}


def check(name, ok, detail="", seconds=None):
    if seconds is not None:
        TIMES.append((SECTION[0], name, seconds))
        detail = f"{detail}; {seconds:.2f} s" if detail else f"{seconds:.2f} s"
    print(f"  {'PASS' if ok else 'FAIL'}  {name}" + (f"  ({detail})" if detail else ""), flush=True)
    if not ok:
        failures.append(name)


def section(title):
    SECTION[0] = title
    print(f"\n== {title}", flush=True)


def timed(fn, *args, **kwargs):
    t0 = time.perf_counter()
    out = fn(*args, **kwargs)
    return out, time.perf_counter() - t0


def err(out, ref):
    out, ref = out.double(), ref.double()
    diff, scale = (out - ref).abs().max(), ref.abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


def err_all(outs, refs):
    """err over several tensors together (dq, dk, dv), relative to the largest reference value among them."""
    top = max(r.double().abs().max().item() for r in refs)
    errors = [(o.double() - r.double()).abs().max() for o, r in zip(outs, refs, strict=True)]
    if not all(torch.isfinite(e) for e in errors):
        return float("inf")
    return max(errors).item() / (top or 1.0)


def randn(*shape, dtype=F32, scale=1.0):
    return (torch.randn(*shape) * scale).to(dtype)


def grads(fn, *inputs):
    """Gradients of sum(fn(*inputs) * g) with respect to the inputs, for a fixed random g (1 for a scalar)."""
    inputs = [x.detach().clone().requires_grad_() for x in inputs]
    out = fn(*inputs)
    g = torch.ones_like(out)
    if out.dim():
        g = torch.randn(out.shape, generator=torch.Generator().manual_seed(1)).to(out.dtype)
    out.backward(g)
    return [x.grad for x in inputs]


@triton.jit
def twice(x):
    return 2 * x


@triton.jit
def scaled_sigmoid_kernel(x_ptr, out_ptr, n, BLOCK: tl.constexpr):   # for compile_for's helpers argument
    offs = tl.arange(0, BLOCK)
    tl.store(out_ptr + offs, twice(tl.sigmoid(tl.load(x_ptr + offs, mask=offs < n))), mask=offs < n)


def ptrs(*names, t="*bf16"):
    return {n: t for n in names}


COMPILE_JOBS = {   # kernel: (signature, constexprs, aligned integer arguments, options), as a training step would
    "add_kernel": (dict(ptrs("x_ptr", "y_ptr", "out_ptr", t="*fp32"), n="i32"), {"BLOCK": 1024}, ("n",), {}),
    "swiglu_fwd_kernel": (dict(ptrs("a_ptr", "b_ptr", "out_ptr"), n="i32"), {"BLOCK": 1024, "ACC": tl.float32},
                          ("n",), {}),
    "softmax_kernel": (dict(ptrs("out_ptr", "in_ptr"), in_stride="i32", out_stride="i32", n_cols="i32"),
                       {"BLOCK": 4096}, ("in_stride", "out_stride", "n_cols"), {"num_warps": 8}),
    "softmax_looped_kernel": (dict(ptrs("out_ptr", "in_ptr"), in_stride="i32", out_stride="i32", n_cols="i32"),
                              {"BLOCK": 4096}, ("in_stride", "out_stride", "n_cols"), {"num_warps": 8}),
    "rmsnorm_fwd_kernel": (dict(ptrs("x_ptr", "w_ptr", "y_ptr"), rstd_ptr="*fp32", stride="i32", n_cols="i32",
                                eps="fp32"), {"BLOCK": 4096, "ACC": tl.float32}, ("stride", "n_cols"),
                           {"num_warps": 8}),
    "layernorm_fwd_kernel": (dict(ptrs("x_ptr", "w_ptr", "b_ptr", "y_ptr"), mean_ptr="*fp32", rstd_ptr="*fp32",
                                  stride="i32", n_cols="i32", eps="fp32"), {"BLOCK": 4096}, ("stride", "n_cols"),
                             {"num_warps": 8}),
    "matmul_kernel": (dict(ptrs("a_ptr", "b_ptr", "c_ptr"), M="i32", N="i32", K="i32", stride_am="i32",
                           stride_bk="i32", stride_cm="i32"),
                      {"stride_ak": 1, "stride_bn": 1, "stride_cn": 1, "BM": 128, "BN": 128, "BK": 64, "GROUP_M": 8,
                       "DOT": tl.bfloat16}, ("M", "N", "K", "stride_am", "stride_bk", "stride_cm"),
                      {"num_warps": 8, "num_stages": 3}),
    "rmsnorm_bwd_kernel": (dict(ptrs("dy_ptr", "x_ptr", "w_ptr", "dx_ptr"), rstd_ptr="*fp32", dw_ptr="*fp32",
                                stride="i32", n_rows="i32", n_cols="i32", rows_per_program="i32"),
                           {"BLOCK": 4096, "ACC": tl.float32, "ATOMIC": False, "COMPUTE_DW": True},
                           ("stride", "n_cols"), {"num_warps": 8}),
    "sum_rows_kernel": (dict(in_ptr="*fp32", out_ptr="*fp32", n_rows="i32", n_cols="i32"),
                        {"BLOCK_R": 16, "BLOCK_C": 128}, ("n_cols",), {}),
    "swiglu_bwd_kernel": (dict(ptrs("a_ptr", "b_ptr", "dout_ptr", "da_ptr", "db_ptr"), n="i32"),
                          {"BLOCK": 1024, "ACC": tl.float32}, ("n",), {}),
    "cross_entropy_kernel": (dict(logits_ptr="*bf16", stride="i32", targets_ptr="*i64", loss_ptr="*fp32",
                                  lse_ptr="*fp32", n_cols="i32", n_valid="i32", z_loss="fp32", ignore_index="i32"),
                             {"BLOCK": 32768, "ACC": tl.float32}, ("stride", "n_cols"), {"num_warps": 32}),
    "flash_fwd_kernel": (dict(ptrs("q_ptr", "k_ptr", "v_ptr", "o_ptr"), lse_ptr="*fp32", n_heads="i32", group="i32",
                              T="i32", sm_scale="fp32"),
                         {"doc_ptr": None, "D": 128, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False,
                          "ACC": tl.float32, "DOT": tl.bfloat16}, ("T",), {"num_warps": 8, "num_stages": 3}),
    "flash_bwd_preprocess_kernel": (dict(o_ptr="*bf16", do_ptr="*bf16", delta_ptr="*fp32", T="i32"),
                                    {"D": 128, "BM": 128, "ACC": tl.float32}, ("T",), {}),
    "flash_bwd_dkdv_kernel": (dict(ptrs("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dk_ptr", "dv_ptr"), lse_ptr="*fp32",
                                   delta_ptr="*fp32", n_heads="i32", group="i32", T="i32", sm_scale="fp32"),
                              {"doc_ptr": None, "D": 128, "BM": 32, "BN": 128, "CAUSAL": True, "HAS_DOC": False,
                               "ACC": tl.float32, "DOT": tl.bfloat16}, ("T",), {"num_warps": 8, "num_stages": 3}),
    "flash_bwd_dq_kernel": (dict(ptrs("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dq_ptr"), lse_ptr="*fp32",
                                 delta_ptr="*fp32", n_heads="i32", group="i32", T="i32", sm_scale="fp32"),
                            {"doc_ptr": None, "D": 128, "BM": 128, "BN": 32, "CAUSAL": True, "HAS_DOC": False,
                             "ACC": tl.float32, "DOT": tl.bfloat16}, ("T",), {"num_warps": 8, "num_stages": 3}),
}

torch.manual_seed(0)
t_start = time.perf_counter()

# ------------------------------------------------------------------------------------------- arithmetic
section("Speed by arithmetic: bytes, FLOPs and the H100 roofline")
n = 2 ** 20
r = K.roofline(K.add_bytes(n, 4), n)
print(f"  add of 2^20 fp32: {K.add_bytes(n, 4):,} bytes, {r['seconds'] * 1e6:.2f} us on an H100 ({r['bound']}-bound)")
check("add moves 12 bytes per fp32 element", K.add_bytes(n, 4) == 12 * n)
r = K.roofline(K.matmul_bytes(8192, 8192, 8192, 2), K.matmul_flops(8192, 8192, 8192))
print(f"  8192^3 bf16 matmul: {K.matmul_flops(8192, 8192, 8192) / 1e12:.2f} TFLOP, intensity {r['intensity']:.0f} "
      f"FLOP/byte, {r['seconds'] * 1e3:.3f} ms ({r['bound']}-bound)")
check("a large matmul is compute-bound and an elementwise add memory-bound",
      r["bound"] == "compute" and K.roofline(K.add_bytes(n, 2), n)["bound"] == "memory")
print("  H100 balance point: {:.0f} FLOP per byte".format(K.GPUS["H100"]["flops"] / K.GPUS["H100"]["bandwidth"]))

# ------------------------------------------------------------------------------------------- Lesson 1
section("Lesson 1: vector add and fused SwiGLU activation")
for n in (1, 1000, 4097, 98432):
    for dt in (F32, F16):
        x, y = randn(n, dtype=dt), randn(n, dtype=dt)
        out, s = timed(K.add, x, y)
        check(f"add n={n} {dt}: equal to x + y", torch.equal(out, x + y), seconds=s)
for n in (1, 1000, 4097, 98432):
    for dt in (F32, F16, BF16):
        a, b = randn(n, dtype=dt), randn(n, dtype=dt)
        out, s = timed(K.swiglu_forward, a, b)
        e = err(out, K.swiglu_ref(a.float(), b.float()))
        check(f"swiglu n={n} {dt}", e <= TOL[dt], f"err {e:.1e}", s)
a, b = randn(4097, dtype=F16), randn(4097, dtype=F16)
eager = K.swiglu_ref(a, b)   # three fp16 kernels: rounded after each
ref = K.swiglu_ref(a.float(), b.float())
e_eager, e_fused = err(eager, ref), err(K.swiglu_forward(a, b), ref)
print(f"  fp16: eager three-kernel chain err {e_eager:.1e} (three roundings), fused kernel err {e_fused:.1e} (one)")
n = 4096 * 14336   # one layer's activations at 4,096 tokens and Llama 3 8B's MLP width
fused, eager_b = K.swiglu_bytes(n, 2), K.swiglu_bytes(n, 2, fused=False)
print(f"  SwiGLU activation of {n:,} bf16 elements: fused {fused / 2**20:.0f} MiB, eager {eager_b / 2**20:.0f} MiB; "
      f"H100 {K.roofline(fused)['seconds'] * 1e6:.0f} us against {K.roofline(eager_b)['seconds'] * 1e6:.0f} us")
check("fusing the three kernels moves 3/8 of the bytes", fused * 8 == eager_b * 3)

# ------------------------------------------------------------------------------------------- Lesson 2
section("Lesson 2: softmax, RMSNorm, LayerNorm")


def rejects(name, operation):
    try:
        operation()
    except ValueError:
        check(name, True)
    else:
        check(name, False, "expected ValueError before launch")


row = torch.zeros(2, 4)
rejects("RMSNorm rejects a short gain", lambda: K.rmsnorm_forward(row, torch.ones(3)))
rejects("LayerNorm rejects a short bias", lambda: K.layernorm_forward(row, torch.ones(4), torch.zeros(2)))

for shape in ((1, 1), (37, 300), (64, 781), (5, 1024), (3, 4097)):
    for dt in (F32, F16, BF16):
        x = randn(*shape, dtype=dt, scale=3.0)
        out, s = timed(K.softmax, x)
        e = err(out, K.softmax_ref(x.float()))
        check(f"softmax {shape} {dt}", e <= TOL[dt], f"err {e:.1e}", s)
for shape, block in (((37, 300), 128), ((8, 4097), 256), ((4, 50304), 4096), ((2, 50304), 1024)):
    for dt in (F32, F16):
        x = randn(*shape, dtype=dt, scale=3.0)
        out, s = timed(K.softmax_looped, x, block)
        e = err(out, K.softmax_ref(x.float()))
        check(f"softmax looped {shape} BLOCK={block} {dt}", e <= TOL[dt], f"err {e:.1e}", s)
x = randn(37, 300, scale=3.0)
check("looped and one-block softmax agree", err(K.softmax_looped(x, 64), K.softmax(x)) <= 1e-6)
x = torch.full((2, 100), 1000.0)
check("softmax of rows of 1000s is uniform (the max is subtracted)",
      torch.allclose(K.softmax(x), torch.full((2, 100), 0.01)))
R, C = 4096, 50304
print(f"  softmax bytes for {R} x {C} fp32: fused {K.softmax_bytes(R, C, 4) / 2**20:.0f} MiB, looped "
      f"{K.softmax_bytes(R, C, 4, 'looped') / 2**20:.0f} MiB, "
      f"eager {K.softmax_bytes(R, C, 4, 'eager') / 2**20:.0f} MiB")
check("eager softmax moves about 4 times the fused kernel's bytes",
      3.9 < K.softmax_bytes(R, C, 4, "eager") / K.softmax_bytes(R, C, 4) < 4.1)
for shape in ((1, 16), (37, 100), (64, 768), (2, 17, 96)):
    for dt in (F32, F16, BF16):
        x, w, b = randn(*shape, dtype=dt), randn(shape[-1], dtype=dt), randn(shape[-1], dtype=dt)
        (y, rstd), s = timed(K.rmsnorm_forward, x, w, 1e-5)
        e = err(y, K.rmsnorm_ref(x.float(), w.float()))
        check(f"rmsnorm {shape} {dt}", e <= TOL[dt] and y.shape == x.shape, f"err {e:.1e}", s)
        (y, mean, rstd), s = timed(K.layernorm_forward, x, w, b, 1e-5)
        e = err(y, K.layernorm_ref(x.float(), w.float(), b.float()))
        check(f"layernorm {shape} {dt}", e <= TOL[dt], f"err {e:.1e}", s)
x = randn(37, 100)
y, rstd = K.rmsnorm_forward(x, torch.ones(100))
check("saved 1/rms is 1 / sqrt(mean(x^2) + eps)", torch.allclose(rstd, x.pow(2).mean(1).add(1e-5).rsqrt(), rtol=1e-6))
print(f"  RMSNorm forward of 4096 x 4096 bf16: {K.norm_bytes(4096, 4096, 2) / 2**20:.1f} MiB, "
      f"H100 {K.roofline(K.norm_bytes(4096, 4096, 2))['seconds'] * 1e6:.1f} us")

# ------------------------------------------------------------------------------------------- Lesson 3
section("Lesson 3: compiled code for A100 (sm_80), H100 (sm_90), B200 (sm_100) and MI300X (gfx942)")
if QUICK:
    print("  skipped (--quick)")
else:
    add_sig = {"x_ptr": "*fp32", "y_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"}
    for target in ("sm_80", "sm_90", "sm_100"):
        c, s = timed(K.compile_for, K.add_kernel, target, add_sig, {"BLOCK": 1024}, aligned=("n",))
        f = K.compiled_facts(c, ("ld.global.v4", "st.global.v4", "ld.global"))
        print(f"  add, BLOCK 1024, 4 warps, {target}: {f['count']}, {f['registers']} registers, shared {f['shared']}")
        check(f"add {target}: stages to a cubin, all loads 128-bit (4 x ld.global.v4 per thread)",
              f["stages"] == ["source", "ttir", "ttgir", "llir", "ptx", "cubin"] and f["count"]["ld.global"] == 4
              == f["count"]["ld.global.v4"] and f["spill_bytes"] == 0, seconds=s)
    c, s = timed(K.compile_for, K.add_kernel, "sm_90", add_sig, {"BLOCK": 1024})
    f = K.compiled_facts(c, ("ld.global.v4", "ld.global.b32"))
    check("add sm_90 with n not known to be a multiple of 16: 32-bit loads only", f["count"]["ld.global.v4"] == 0
          and f["count"]["ld.global.b32"] == 16, str(f["count"]), s)
    c, s = timed(K.compile_for, K.add_kernel, "gfx942", add_sig, {"BLOCK": 1024}, aligned=("n",))
    f = K.compiled_facts(c, ("global_load_dwordx4", "global_store_dwordx4"))
    check("add gfx942 (64-wide wavefronts): 2 x global_load_dwordx4 per thread", f["count"]["global_load_dwordx4"] == 2
          and f["stages"][-2:] == ["amdgcn", "hsaco"], f"{f['count']}, {f['registers']} VGPRs, occupancy "
          f"{f['occupancy']}", s)
    print("  add, sm_90, n a multiple of 16: BLOCK x warps -> 128- and 64-bit loads per thread, registers")
    for block in (256, 1024, 4096):
        row = []
        for warps in (1, 4, 8):
            c = K.compile_for(K.add_kernel, "sm_90", add_sig, {"BLOCK": block}, num_warps=warps, aligned=("n",))
            f = K.compiled_facts(c, ("ld.global.v4", "ld.global.v2"))
            row.append(f"{warps} warps: {f['count']['ld.global.v4']} v4 + {f['count']['ld.global.v2']} v2, "
                       f"{f['registers']} regs")
        print(f"    BLOCK {block:5d}: " + "; ".join(row))
    c2 = K.compile_for(K.add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, aligned=("n",))
    c3 = K.compile_for(K.add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, aligned=("n",))
    check("compiling twice gives the same PTX, cubin and registers (line info off, cache off)",
          c2.asm["ptx"] == c3.asm["ptx"] and c2.asm["cubin"] == c3.asm["cubin"] and ".loc" not in c2.asm["ptx"])
    x = randn(100)
    out = torch.empty(100)
    scaled_sigmoid_kernel[(1,)](x, out, 100, BLOCK=128)
    c, s = timed(K.compile_for, scaled_sigmoid_kernel, "sm_90", {"x_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"},
                 {"BLOCK": 128}, helpers=(twice,))
    check("a kernel calling tl.sigmoid and a user @triton.jit helper runs in the interpreter and compiles",
          torch.allclose(out, 2 * torch.sigmoid(x)) and "ex2.approx" in c.asm["ptx"], seconds=s)
    sm_sig = {"out_ptr": "*fp16", "in_ptr": "*fp16", "in_stride": "i32", "out_stride": "i32", "n_cols": "i32"}
    for target in ("sm_80", "sm_90"):
        c, s = timed(K.compile_for, K.softmax_kernel, target, sm_sig, {"BLOCK": 1024},
                     aligned=("in_stride", "out_stride", "n_cols"))
        f = K.compiled_facts(c, ("ld.global.v4", "ex2.approx", "shfl.sync", "bar.sync"))
        check(f"softmax {target}: one 128-bit load, exp as ex2.approx, warp shuffles for max and sum",
              f["count"]["ld.global.v4"] == 1 and f["count"]["ex2.approx"] > 0 and f["count"]["shfl.sync"] > 0,
              f"{f['count']}, {f['registers']} registers, shared {f['shared']}", s)
    for name in ("softmax_kernel", "rmsnorm_fwd_kernel", "layernorm_fwd_kernel", "rmsnorm_bwd_kernel"):
        sig, const, al, opts = COMPILE_JOBS[name]
        c = K.compile_for(getattr(K, name), "sm_90", sig, const, aligned=al, **opts)
        check(f"{name}: the row offset is computed in int64 (65,536 rows of 50,304 pass 2^31)",
              re.search(r"(%\d+) = tt\.get_program_id x : i32.*\n.*arith\.extsi \1 : i32 to i64", c.asm["ttir"]) is not None)
    mm_sig = {"a_ptr": "*fp16", "b_ptr": "*fp16", "c_ptr": "*fp16", "M": "i32", "N": "i32", "K": "i32",
              "stride_am": "i32", "stride_bk": "i32", "stride_cm": "i32"}
    mm_const = {"stride_ak": 1, "stride_bn": 1, "stride_cn": 1, "BM": 128, "BN": 128, "BK": 64, "GROUP_M": 8,
                "DOT": tl.float16}
    aligned = ("M", "N", "K", "stride_am", "stride_bk", "stride_cm")
    mm_count = ("mma.sync", "wgmma.mma_async", "tcgen05.mma", "cp.async", "ldmatrix", "st.global.v4")
    facts = {}
    for target in ("sm_80", "sm_90", "sm_100"):
        c, s = timed(K.compile_for, K.matmul_kernel, target, mm_sig, mm_const, num_warps=8, num_stages=3,
                     aligned=aligned)
        facts[target] = f = K.compiled_facts(c, mm_count)
        print(f"  matmul fp16 128x128x64, 8 warps, 3 stages, {target}: {f['count']}, {f['registers']} registers, "
              f"shared {f['shared']:,} bytes, stack/scratch {f['spill_bytes']} ({s:.2f} s)")
        TIMES.append((SECTION[0], f"compile matmul {target}", s))
    check("matmul sm_80: mma.sync tensor cores fed by cp.async and ldmatrix", facts["sm_80"]["count"]["mma.sync"] > 0
          and facts["sm_80"]["count"]["cp.async"] > 0 and facts["sm_80"]["count"]["ldmatrix"] > 0
          and facts["sm_80"]["count"]["wgmma.mma_async"] == 0)
    check("matmul sm_90: wgmma, no mma.sync", facts["sm_90"]["count"]["wgmma.mma_async"] > 0
          and facts["sm_90"]["count"]["mma.sync"] == 0)
    check("matmul sm_100: tcgen05.mma", facts["sm_100"]["count"]["tcgen05.mma"] > 0)
    check("matmul shared memory per program: 3 stages of A and B tiles on sm_90 (3 x 32 KiB)",
          facts["sm_90"]["shared"] == 3 * (128 * 64 + 64 * 128) * 2, f"{facts['sm_90']['shared']:,} bytes")
    c, s = timed(K.compile_for, K.matmul_kernel, "gfx942", mm_sig, mm_const, num_warps=8, num_stages=2,
                 aligned=aligned)
    f = K.compiled_facts(c, ("v_mfma", "global_load_dwordx4", "ds_read"))
    check("matmul gfx942: v_mfma matrix instructions", f["count"]["v_mfma"] > 0,
          f"{f['count']}, {f['registers']} VGPRs, shared {f['shared']:,}", s)
    mm32 = dict(mm_sig, a_ptr="*fp32", b_ptr="*fp32", c_ptr="*fp32")
    c, s = timed(K.compile_for, K.matmul_kernel, "sm_80", mm32, dict(mm_const, BM=64, BN=64, BK=32, DOT=tl.float32),
                 aligned=aligned)
    f = K.compiled_facts(c, ("mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32", "mma.sync"))
    check("matmul fp32 on sm_80: tl.dot uses TF32 tensor cores (the interpreter multiplies in exact fp32)",
          f["count"]["mma.sync"] > 0 and f["count"]["mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32"]
          == f["count"]["mma.sync"], str(f["count"]), s)
    fa_sig = {"q_ptr": "*fp16", "k_ptr": "*fp16", "v_ptr": "*fp16", "o_ptr": "*fp16", "lse_ptr": "*fp32",
              "n_heads": "i32", "group": "i32", "T": "i32", "sm_scale": "fp32"}
    fa_const = {"doc_ptr": None, "D": 64, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
                "DOT": tl.float16}
    for target in ("sm_80", "sm_90"):
        c, s = timed(K.compile_for, K.flash_fwd_kernel, target, fa_sig, fa_const, num_warps=4, num_stages=3,
                     aligned=("T",))
        f = K.compiled_facts(c, ("mma.sync", "wgmma.mma_async", "ex2.approx", "cp.async", "ldmatrix"))
        print(f"  flash forward fp16, D 64, BM 128, BN 64, causal, {target}: {f['count']}, {f['registers']} "
              f"registers, shared {f['shared']:,} bytes, stack/scratch {f['spill_bytes']} ({s:.2f} s)")
        check(f"flash forward compiles for {target} with tensor-core instructions",
              f["count"]["mma.sync"] + f["count"]["wgmma.mma_async"] > 0)
    targets = ("sm_80", "sm_90", "gfx942") if ALL_TARGETS else ("sm_90",)
    print(f"  every kernel at training sizes (bf16 data, fp32 arithmetic; head width 128) for {', '.join(targets)}:")
    nv = ("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix", "ex2.approx")
    amd = ("global_load_dwordx4", "buffer_load_dwordx4", "v_mfma", "ds_read")
    for name, (sig, const, aligned, opts) in COMPILE_JOBS.items():
        for target in targets:
            try:
                c, s = timed(K.compile_for, getattr(K, name), target, sig, const, aligned=aligned, **opts)
                f = K.compiled_facts(c, amd if target == "gfx942" else nv)
                counts = ", ".join(f"{k} {v}" for k, v in f["count"].items() if v)
                print(f"    {name:28s} {target:6s} {f['num_warps']:2d} warps: {f['registers']:3d} registers, "
                      f"{f['spill_bytes']:3d} B stack/scratch, {f['shared']:7,} B shared; {counts} ({s:.2f} s)")
                TIMES.append((SECTION[0], f"compile {name} {target}", s))
            except RuntimeError as e:
                check(f"{name} compiles for {target}", False, str(e)[-300:])
    check("every kernel compiles for " + ", ".join(targets), not any("compiles for" in f for f in failures))

# ------------------------------------------------------------------------------------------- Lesson 4
section("Lesson 4: tiled matrix multiplication")
for (M, N, Kd) in ((64, 64, 64), (150, 90, 70), (1, 17, 33), (300, 250, 200), (128, 512, 16)):
    for dt in (F32, F16, BF16):
        a, b = randn(M, Kd, dtype=dt), randn(Kd, N, dtype=dt)
        out, s = timed(K.matmul, a, b)
        e = err(out, K.matmul_ref(a.float(), b.float()))
        check(f"matmul {M}x{Kd} @ {Kd}x{N} {dt}", e <= TOL[dt], f"err {e:.1e}", s)
a, b = randn(150, 70), randn(70, 90)
check("grouped and row-major program orders give the same product",
      torch.equal(K.matmul(a, b, group_m=1), K.matmul(a, b, group_m=4)))
at = randn(70, 150).T   # a transposed view: strides (1, 150)
check("strided (transposed) input", err(K.matmul(at, b), at @ b) <= TOL[F32])
row, grouped = K.tile_loads(9, 9, 9, group_m=1, programs=9), K.tile_loads(9, 9, 9, group_m=3, programs=9)
check("first 9 programs of a 9x9-tile product with 9 K steps: 90 tiles row-major, 54 grouped by 3 (tutorial 03)",
      (row, grouped) == (90, 54), f"{row}, {grouped}")
print("  tile loads from memory, 32 x 32 tiles of C and 32 of K, 64 programs at a time, LRU cache of tiles:")
for cache in (256, 512, 1024, None):
    r1, r8 = (K.tile_loads(32, 32, 32, group_m=g, cache_tiles=cache, wave=64) for g in (1, 8))
    print(f"    cache {str(cache):>4} tiles: row-major {r1:6,}, GROUP_M=8 {r8:6,} (minimum {2 * 32 * 32:,})")
check("with a cache of 512 tiles, grouped order reads fewer tiles than row-major",
      K.tile_loads(32, 32, 32, 8, 512, 64) < K.tile_loads(32, 32, 32, 1, 512, 64))
check("program_order is a permutation of the tiles", sorted(K.program_order(7, 5, 3)) ==
      [(m, n) for m in range(7) for n in range(5)])
tiles = ((16, 16), (64, 64), (128, 128), (128, 256))
print("  FLOP per byte loaded, by tile (2-byte inputs): " +
      ", ".join(f"{bm}x{bn}: {K.tile_intensity(bm, bn, 2):.0f}" for bm, bn in tiles))
check("a 128x128 tile of 2-byte inputs does 64 FLOP per byte", K.tile_intensity(128, 128, 2) == 64)

# ------------------------------------------------------------------------------------------- Lesson 5
section("Lesson 5: backward passes and autograd")
for shape in ((37, 100), (64, 768), (3, 5, 33)):
    for dt in (F32, F16):
        x, w = randn(*shape, dtype=dt), randn(shape[-1], dtype=dt)
        ref = grads(lambda x, w: F.rms_norm(x, (shape[-1],), w, 1e-5), x.float(), w.float())
        for mode in ("atomic", "two-stage"):
            got, s = timed(grads, lambda x, w: K.rmsnorm(x, w, 1e-5, mode), x, w)
            e = max(err(got[0], ref[0]), err(got[1], ref[1]))
            check(f"rmsnorm backward {shape} {dt} {mode}: dx, dweight", e <= 4 * TOL[dt], f"err {e:.1e}", s)
x, w, dy = randn(300, 128), randn(128), randn(300, 128)
y, rstd = K.rmsnorm_forward(x, w)
dx1, dw1 = K.rmsnorm_backward(dy, x, w, rstd, "atomic", programs=300)
dx2, dw2 = K.rmsnorm_backward(dy, x, w, rstd, "two-stage", programs=16)
dx3, dw3 = K.rmsnorm_backward(dy, x, w, rstd, "atomic", programs=300)
check("atomic and two-stage dweight agree", torch.equal(dx1, dx2) and err(dw1, dw2) < 1e-6, f"{err(dw1, dw2):.1e}")
check("atomics repeat exactly in the interpreter (programs run one after another)", torch.equal(dw1, dw3))
dx4, dw4 = K.rmsnorm_backward(dy, x, w, rstd, None, programs=16)
check("dw_mode=None skips dweight and leaves dx unchanged", dw4 is None and torch.equal(dx2, dx4))
x, w = randn(37, 100).requires_grad_(), randn(100)
K.rmsnorm(x, w).sum().backward()
xr = x.detach().clone().requires_grad_()
F.rms_norm(xr, (100,), w, 1e-5).sum().backward()
check("a frozen gain (needs_input_grad[1] False): no dweight, dx still right", w.grad is None and err(x.grad, xr.grad) < 1e-5,
      f"err {err(x.grad, xr.grad):.1e}")
wide, x = randn(200), randn(37, 100)
w_s, b_s = wide[::2], wide[1::2]                  # strided views of one storage: every other element
y, _ = K.rmsnorm_forward(x, w_s)
yl, _, _ = K.layernorm_forward(x, w_s, b_s)
xg, wg = x.clone().requires_grad_(), wide.clone().requires_grad_()
K.rmsnorm(xg, wg[::2]).sum().backward()
xr, wr = x.clone().requires_grad_(), wide.clone().requires_grad_()
F.rms_norm(xr, (100,), wr[::2], 1e-5).sum().backward()
e = max(err(y, K.rmsnorm_ref(x, w_s)), err(yl, K.layernorm_ref(x, w_s, b_s)), err(xg.grad, xr.grad),
        err(wg.grad, wr.grad))
check("a strided gain and bias (w[::2]) are read right by the norm launchers, forward and backward", e < 1e-5,
      f"err {e:.1e}")
for mode in ("atomic", "two-stage"):
    x64, w64 = torch.randn(4, 24, dtype=F64), torch.randn(24, dtype=F64)
    ok, s = timed(torch.autograd.gradcheck, lambda x, w: K.rmsnorm(x, w, 1e-5, mode),
                  (x64.requires_grad_(), w64.requires_grad_()))
    check(f"gradcheck float64 rmsnorm ({mode}), 4 x 24", ok, seconds=s)
for n in (1000, 4097):
    for dt in (F32, F16, BF16):
        a, b = randn(n, dtype=dt), randn(n, dtype=dt)
        ref = grads(K.swiglu_ref, a.float(), b.float())
        got, s = timed(grads, K.swiglu, a, b)
        e = max(err(got[0], ref[0]), err(got[1], ref[1]))
        check(f"swiglu backward n={n} {dt}: da, db", e <= 2 * TOL[dt], f"err {e:.1e}", s)
a64, b64 = torch.randn(3, 37, dtype=F64), torch.randn(3, 37, dtype=F64)
ok, s = timed(torch.autograd.gradcheck, K.swiglu, (a64.requires_grad_(), b64.requires_grad_()))
check("gradcheck float64 swiglu, 3 x 37", ok, seconds=s)
R, C = 4096, 4096
print(f"  RMSNorm 4096 x 4096 bf16: forward {K.norm_bytes(R, C, 2) / 2**20:.1f} MiB, backward with 128 partial rows "
      f"{K.rmsnorm_bwd_bytes(R, C, 2, 128) / 2**20:.1f} MiB")
nbytes, _ = K.saved_bytes(lambda x, w: K.rmsnorm(x, w), randn(64, 768).requires_grad_(), randn(768).requires_grad_())
check("RMSNorm saves only 1/rms (4 bytes a row) beyond its inputs", nbytes == 64 * 4, f"{nbytes} bytes")
nbytes, _ = K.saved_bytes(lambda a, b: K.swiglu(a, b), randn(1000).requires_grad_(), randn(1000).requires_grad_())
nbytes_ref, _ = K.saved_bytes(K.swiglu_ref, randn(1000).requires_grad_(), randn(1000).requires_grad_())
check("SwiGLU saves nothing beyond its inputs; the eager chain saves two more tensors", nbytes == 0
      and nbytes_ref == 2 * 1000 * 4, f"{nbytes} against {nbytes_ref} bytes")

zeros = torch.zeros(2)
check("zero reference uses absolute error", err(zeros, zeros) == 0 and err(torch.ones(2), zeros) == 1)
check("NaN in a later gradient fails comparison",
      err_all((zeros, zeros + float("nan")), (zeros, zeros)) == float("inf"))

# ------------------------------------------------------------------------------------------- Lesson 6
section("Lesson 6: fused cross-entropy and fused linear cross-entropy")
# Scaling these precomputed fp16 gradients should neither overflow the scale nor produce 0 * inf.
for fused_loss in (False, True):
    sample = torch.zeros(2, 2, dtype=torch.float16, requires_grad=True)
    labels = torch.tensor([0, -100])
    if fused_loss:
        loss, _ = K.fused_linear_cross_entropy(sample, torch.eye(2, dtype=sample.dtype), labels)
    else:
        loss, _ = K.cross_entropy(sample, labels, inplace=False)
    (loss * 65536).backward()
    check(f"fp16 loss scale 65536 (fused linear={fused_loss})",
          torch.equal(sample.grad, torch.tensor([[-32768., 32768.], [0., 0.]])))

fixture = torch.arange(6, dtype=F32).reshape(2, 3)
for reason, bad in (("empty mean", [-100, -100]), ("short targets", [1]),
                    ("wrong dtype", [0., 1.]), ("negative id", [0, -1]), ("large id", [0, 3])):
    rejects("cross-entropy rejects " + reason,
            lambda: K.cross_entropy_forward(fixture, torch.tensor(bad)))
check("invalid targets leave logits unchanged", torch.equal(fixture, torch.arange(6).view(2, 3)))
rejects("overlapping logit rows", lambda: K.cross_entropy_forward(fixture[:1].expand(2, 3), torch.tensor([0, 1])))
rejects("chunked loss rejects a bad target before processing chunks",
        lambda: K.fused_linear_cross_entropy_forward(fixture, torch.eye(3), torch.tensor([2, 3]), chunk=1))

for (N, V), block in (((1, 10), None), ((16, 1000), 256), ((37, 5000), 1024), ((8, 50304), None)):
    for dt in (F32, F16, BF16):
        for z in (0.0, 1e-4):
            logits = randn(N, V, dtype=dt, scale=2.0)
            targets = torch.randint(0, V, (N,))
            targets[::5] = -100    # some ignored tokens (the first always)
            if N == 1:
                targets[0] = 3
            ref_loss, ref_ce = K.cross_entropy_ref(logits.float(), targets, z)
            ref_grad, = grads(lambda l: K.cross_entropy_ref(l, targets, z)[0], logits.float())
            buf = logits.clone()
            (loss, ce), s = timed(K.cross_entropy_forward, buf, targets, z, -100, block)
            e = max(abs(loss.item() / ref_loss.item() - 1), abs(ce.item() / ref_ce.item() - 1))
            eg = err(buf, ref_grad)   # buf now holds the gradient
            tol = 1e-6 if dt == F32 else 1e-3   # the loss is summed in fp32 from 16-bit logits
            check(f"cross-entropy {N}x{V} {dt} z={z}: loss, gradient in place", e <= tol and eg <= 2 * TOL[dt],
                  f"loss err {e:.1e}, grad err {eg:.1e}", s)
logits, targets = randn(6, 300, scale=2.0), torch.randint(0, 300, (6,))
targets[2] = -100
lg = logits.clone().requires_grad_()
loss, ce = K.cross_entropy(lg, targets, 1e-4, inplace=False)
loss.backward()
check("autograd Function, inplace=False: logits untouched, gradient correct", torch.equal(lg.detach(), logits)
      and err(lg.grad, grads(lambda l: K.cross_entropy_ref(l, targets, 1e-4)[0], logits)[0]) < 1e-5)
lg = logits.clone().requires_grad_()
loss, ce = K.cross_entropy(lg, targets, 1e-4)
(2.5 * loss).backward()
ref_grad = grads(lambda l: K.cross_entropy_ref(l, targets, 1e-4)[0], logits)[0]
check("inplace=True: the logits now hold d loss / d logits; an upstream gradient scales it",
      err(lg.detach(), ref_grad) < 1e-5 and err(lg.grad, 2.5 * ref_grad) < 1e-5)
l64, t64 = torch.randn(5, 37, dtype=F64), torch.tensor([3, -100, 0, 36, 7])
ok, s = timed(torch.autograd.gradcheck, lambda l: K.cross_entropy(l, t64, 1e-2, inplace=False)[0],
              (l64.requires_grad_(),))
check("gradcheck float64 cross-entropy with z-loss and an ignored token, 5 x 37", ok, seconds=s)
for (N, H, V), chunk in (((40, 32, 500), 16), ((40, 32, 500), None), ((37, 64, 1000), 8)):
    for dt in (F32,):
        x, W = randn(N, H, dtype=dt), randn(V, H, dtype=dt, scale=0.1)
        targets = torch.randint(0, V, (N,))
        targets[:3] = -100
        ref = grads(lambda x, W: K.cross_entropy_ref(x @ W.T, targets, 1e-4)[0], x, W)
        ref_loss = K.cross_entropy_ref(x @ W.T, targets, 1e-4)[0]
        (loss, ce, dx, dW), s = timed(K.fused_linear_cross_entropy_forward, x, W, targets, 1e-4, -100, chunk)
        e = max(abs(loss.item() - ref_loss.item()) / ref_loss.item(), err(dx, ref[0]), err(dW, ref[1]))
        check(f"fused linear cross-entropy N={N} H={H} V={V} chunk={chunk}", e <= 1e-5, f"err {e:.1e}", s)
x64, W64, t64 = torch.randn(6, 8, dtype=F64), torch.randn(20, 8, dtype=F64), torch.tensor([1, 19, -100, 0, 5, 5])
ok, s = timed(torch.autograd.gradcheck, lambda x, W: K.fused_linear_cross_entropy(x, W, t64, 1e-2, -100, 4)[0],
              (x64.requires_grad_(), W64.requires_grad_()))
check("gradcheck float64 fused linear cross-entropy, 6 tokens, H 8, V 20, chunks of 4", ok, seconds=s)
N, V = 64, 8192
logits16 = randn(N, V, dtype=BF16).requires_grad_()
targets = torch.randint(0, V, (N,))
eager, _ = K.saved_bytes(lambda l: K.cross_entropy_ref(l, targets, 1e-4)[0], logits16)
fused, _ = K.saved_bytes(lambda l: K.cross_entropy(l, targets, 1e-4)[0], logits16.detach().clone().requires_grad_())
print(f"  bytes saved for the backward pass beyond bf16 logits, per token per vocabulary entry: eager reference "
      f"(fp32 upcast, cross_entropy, logsumexp for the z-loss) {eager / (N * V):.1f}, "
      f"fused kernel {fused / (N * V):.1f}")
check("the fused kernel saves no extra per-vocabulary bytes", fused == 0,
      f"eager {eager / (N * V):.1f} V bytes per token")
x, W = randn(256, 64).requires_grad_(), randn(4096, 64, scale=0.1).requires_grad_()
targets = torch.randint(0, 4096, (256,))
eager, _ = K.saved_bytes(lambda x, W: K.cross_entropy_ref(x @ W.T, targets)[0], x, W)
fused, _ = K.saved_bytes(lambda x, W: K.fused_linear_cross_entropy(x, W, targets)[0], x, W)
chunk = min(triton.next_power_of_2(triton.cdiv(256, triton.cdiv(4096, 64))), 256)   # Liger's rule: 4 tokens
print(f"  fused linear, 256 tokens, H 64, V 4096, fp32: eager saves {eager / 2**20:.1f} MiB (logits and more), fused "
      f"{fused / 2**20:.2f} MiB (dx and dweight); logits at once: {chunk * 4096 * 4 / 2**10:.0f} KiB "
      f"(chunks of {chunk} tokens)")
check("fused linear cross-entropy saves only dx and dweight", fused == (256 * 64 + 4096 * 64) * 4)
print(f"  cross-entropy kernel traffic, 8 x 1024 tokens, V 50304, bf16: "
      f"{K.cross_entropy_bytes(8192, 50304, 2) / 2**30:.2f} GiB, H100 "
      f"{K.roofline(K.cross_entropy_bytes(8192, 50304, 2))['seconds'] * 1e3:.2f} ms")

# ------------------------------------------------------------------------------------------- Lessons 7-8
section("Lessons 7 and 8: FlashAttention forward and backward")


# Separate document ids that would alias if narrowed to int32. Deliberately
# pass strided buffers to the public backward routine as well as to forward.
q_view = torch.arange(32, dtype=F32).reshape(1, 1, 16, 2).transpose(-1, -2) / 32
packed = torch.tensor([[1, 2**32 + 1]], dtype=torch.int64)
rejects("attention checks the document layout",
        lambda: K.flash_attention_forward(q_view, q_view, q_view, doc=packed[:, :1]))
out_view, logsum = K.flash_attention_forward(q_view, q_view, q_view, False, doc=packed, BM=16, BN=16)
check("64-bit document ids remain distinct", torch.equal(out_view, q_view))
stride_grads = K.flash_attention_backward(q_view, q_view, q_view, q_view, out_view, logsum,
                                          False, doc=packed, BM=16, BN=16)
check("strided attention backward with one token per document",
      torch.allclose(stride_grads[0], torch.zeros_like(q_view), atol=1e-5)
      and torch.allclose(stride_grads[1], torch.zeros_like(q_view), atol=1e-5)
      and torch.allclose(stride_grads[2], q_view, atol=1e-5))

def doc_of(B, T):
    """Document ids for B (at most 2) packed rows: three documents in the first row, one in the second."""
    lengths = torch.tensor([T // 3, T // 2, T - T // 3 - T // 2])
    return torch.stack([torch.repeat_interleave(torch.arange(3), lengths), torch.zeros(T, dtype=torch.long)])[:B]


cases = [(1, 1, 1, 1, 16, 16, 16), (2, 4, 4, 128, 32, 64, 64), (2, 4, 2, 200, 64, 64, 64), (1, 2, 1, 77, 16, 32, 16)]
for (B, H, Hkv, T, D, BM, BN) in cases:
    for causal in (False, True):
        for use_doc in ((False, True) if B == 2 else (False,)):
            doc = doc_of(B, T) if use_doc else None
            for dt in ((F32, F16, BF16) if T == 200 else (F32,)):
                q, k, v = randn(B, H, T, D, dtype=dt), randn(B, Hkv, T, D, dtype=dt), randn(B, Hkv, T, D, dtype=dt)
                (o, lse), s = timed(K.flash_attention_forward, q, k, v, causal, None, doc, BM, BN)
                e = err(o, K.attention_ref(q.float(), k.float(), v.float(), causal, None, doc))
                el = (lse.double() - K.attention_lse_ref(q, k, causal, None, doc)).abs().max().item()
                tol = TOL[dt] if dt != F16 else 2 ** -9   # fp16: P is rounded to fp16 before P @ V, as on a GPU
                check(f"flash forward B{B} H{H}/{Hkv} T{T} D{D} causal={causal} doc={use_doc} {dt}",
                      e <= tol and el < 1e-4, f"err {e:.1e}, lse err {el:.1e}", s)
for (B, H, Hkv, T, D, BM, BN) in [(2, 4, 2, 100, 32, 32, 32), (1, 2, 2, 64, 16, 16, 32), (1, 1, 1, 1, 16, 16, 16)]:
    for causal in (False, True):
        for use_doc in ((False, True) if B == 2 else (False,)):
            doc = doc_of(B, T) if use_doc else None
            for dt in ((F32, F16) if T == 100 else (F32,)):
                q, k, v = randn(B, H, T, D, dtype=dt), randn(B, Hkv, T, D, dtype=dt), randn(B, Hkv, T, D, dtype=dt)
                ref = grads(lambda q, k, v: K.attention_ref(q, k, v, causal, None, doc),
                            q.float(), k.float(), v.float())
                got, s = timed(grads, lambda q, k, v: K.flash_attention(q, k, v, causal, None, doc, BM, BN), q, k, v)
                e = err_all(got, ref)   # with T = 1, dq and dk are 0 (softmax over one key)
                check(f"flash backward B{B} H{H}/{Hkv} T{T} D{D} causal={causal} doc={use_doc} {dt}: dq, dk, dv",
                      e <= (1e-5 if dt == F32 else 4 * 2 ** -9), f"err {e:.1e}", s)
q, k, v = (torch.randn(1, 2, 24, 16, dtype=F64) for _ in range(3))
k, v = k[:, :1], v[:, :1]   # grouped-query: 2 query heads share one key-value head
doc = torch.tensor([[0] * 10 + [1] * 14])
for causal, d in ((True, None), (False, doc), (True, doc)):
    # fast mode: one random direction instead of the full Jacobian, which takes about 4 minutes per case here
    ok, s = timed(torch.autograd.gradcheck, lambda q, k, v: K.flash_attention(q, k, v, causal, None, d, 16, 16),
                  tuple(t.clone().requires_grad_() for t in (q, k, v)), fast_mode=True)
    check(f"gradcheck float64 (fast mode) flash attention, GQA 2/1, T 24, blocks 16, causal={causal}, "
          f"doc={d is not None}", ok, seconds=s)
B, H, T, D = 8, 12, 1024, 64
full, causal_f = K.attention_flops(B, H, T, D, False), K.attention_flops(B, H, T, D, True)
pairs = K.flash_block_pairs(T, 128, 64)
print(f"  B {B}, H {H}, T {T}, D {D}: {full / 1e9:.1f} GFLOP non-causal, {causal_f / 1e9:.1f} causal; "
      f"the causal kernel computes {pairs} of {K.flash_block_pairs(T, 128, 64, False)} tile pairs (BM 128, BN 64)")
check("causal block skipping computes 72 of 128 tile pairs at T 1024, BM 128, BN 64", pairs == 72)
fb, nb = K.attention_bytes(B, H, H, T, D, 2), K.attention_bytes(B, H, H, T, D, 2, naive=True)
rf, rn = K.roofline(fb, causal_f), K.roofline(nb, causal_f)
print(f"  bf16 traffic: flash {fb / 2**20:.0f} MiB, naive (scores written and read) {nb / 2**20:.0f} MiB; "
      f"H100 roofline flash {rf['seconds'] * 1e6:.0f} us ({rf['bound']}-bound), "
      f"naive {rn['seconds'] * 1e6:.0f} us ({rn['bound']}-bound)")
check("FlashAttention's traffic is O(T), the naive kernel's O(T^2)", nb / fb > 10)

# ------------------------------------------------------------------------------------------- interpreter
section("What the interpreter does differently (Triton 3.9.0)")


@triton.jit
def order_kernel(counter_ptr, out_ptr):
    pid = tl.program_id(0) * tl.num_programs(1) + tl.program_id(1)
    tl.store(out_ptr + pid, tl.atomic_add(counter_ptr, 1))   # the counter's value before this program's add

out, counter = torch.empty(12, dtype=torch.int32), torch.zeros(1, dtype=torch.int32)
order_kernel[(3, 4)](counter, out)
check("programs run one at a time, in order, the last grid axis fastest",
      torch.equal(out, torch.arange(12, dtype=torch.int32)))
x, y = randn(64, dtype=BF16), randn(64, dtype=BF16)
out = K.add(x, y)
wrong = (out.float() - (x + y).float()).abs() > 0.01 * (x + y).float().abs().max()   # NaN counts as wrong too
check("bug reproduced: bf16 arithmetic acts on the raw 16-bit patterns (x + y in bf16 is wrong)",
      not (out.float() - (x + y).float()).abs().max().item() < 0.01,
      f"{(wrong | out.isnan()).sum().item()} of 64 sums wrong, {out.isnan().sum().item()} NaN")
check("workaround: widen bf16 to fp32 after the load (swiglu, softmax and the norms do)",
      err(K.swiglu_forward(x, y), K.swiglu_ref(x.float(), y.float())) <= TOL[BF16])
a, b = randn(64, 64, dtype=BF16), randn(64, 64, dtype=BF16)
c = torch.empty(64, 64, dtype=F32)
K.matmul_kernel[(1,)](a, b, c, 64, 64, 64, 64, 1, 64, 1, 64, 1, BM=64, BN=64, BK=64, GROUP_M=1, DOT=tl.bfloat16)
e_native, e_cast = err(c, a.float() @ b.float()), err(K.matmul(a, b).float(), a.float() @ b.float())
check("bug reproduced: tl.dot on bf16 operands is wrong; cast to fp32 first is right",
      e_native > 1 and e_cast <= TOL[BF16], f"err {e_native:.1e} native, {e_cast:.1e} cast")


@triton.jit
def cast_kernel(x_ptr, out_ptr, n, BLOCK: tl.constexpr):
    offs = tl.arange(0, BLOCK)
    tl.store(out_ptr + offs, tl.load(x_ptr + offs, mask=offs < n).to(tl.bfloat16), mask=offs < n)

x = torch.randn(4096)
out = torch.empty(4096, dtype=BF16)
cast_kernel[(1,)](x, out, 4096, BLOCK=4096)
truncated = (x.view(torch.int32) >> 16).to(torch.int16)
check("fp32 -> bf16 casts truncate (a GPU rounds to nearest even): bf16 results are up to 1 ulp low in magnitude",
      torch.equal(out.view(torch.int16), truncated) and not torch.equal(out, x.to(BF16)),
      f"{(out != x.to(BF16)).sum().item()} of 4096 differ from torch's rounding")
w = torch.zeros(4, dtype=BF16)
try:
    K.rmsnorm_bwd_kernel[(1,)](randn(1, 4), randn(1, 4), randn(4), torch.ones(1), torch.empty(1, 4), w, 4, 1, 4, 1,
                                BLOCK=4, ACC=tl.bfloat16, ATOMIC=True, COMPUTE_DW=True)
    raised = ""
except Exception as e:   # the interpreter wraps the error
    raised = str(e)
check("tl.atomic_add on bf16 is not supported by the interpreter", "Unsupported data type" in raised, raised[:60])
x16 = torch.randn(4096)
out16 = torch.empty(4096, dtype=F16)
K.add_kernel[(4,)](x16, torch.zeros(4096), out16, 4096, BLOCK=1024)   # fp32 sum stored to fp16: NumPy's rounding
check("fp32 -> fp16 casts round to nearest even, as torch does", torch.equal(out16, x16.to(F16)))

# ------------------------------------------------------------------------------------------- bench
if BENCH:
    section("Interpreter time at sizes a lesson might use (--bench)")
    x, y = randn(2 ** 20), randn(2 ** 20)
    rows = [("add 2^20 fp32, BLOCK 1024 (1,024 programs)", lambda: K.add(x, y)),
            ("add 2^20 fp32, BLOCK 16384 (64 programs)", lambda: K.add(x, y, 16384)),
            ("swiglu forward 2^20 fp32", lambda: K.swiglu_forward(x, y))]
    s1, s2, r, w = randn(256, 4096), randn(64, 50304), randn(1024, 1024), randn(1024)
    rows += [("softmax 256 x 4096", lambda: K.softmax(s1)),
             ("softmax looped 64 x 50304, BLOCK 4096", lambda: K.softmax_looped(s2, 4096)),
             ("rmsnorm forward 1024 x 1024", lambda: K.rmsnorm_forward(r, w))]
    rstd = K.rmsnorm_forward(r, w)[1]
    rows += [("rmsnorm backward 1024 x 1024, two-stage, 64 programs", lambda: K.rmsnorm_backward(r, r, w, rstd)),
             ("rmsnorm backward 1024 x 1024, atomic, 1,024 programs",
              lambda: K.rmsnorm_backward(r, r, w, rstd, "atomic", 1024))]
    for n, bm in ((256, 64), (512, 64), (512, 128), (1024, 128)):
        a, b = randn(n, n, dtype=F16), randn(n, n, dtype=F16)
        rows.append((f"matmul {n}^3 fp16, tiles {bm} x {bm} x 32", lambda a=a, b=b, bm=bm: K.matmul(a, b, bm, bm, 32)))
    lg, tg = randn(64, 50304), torch.randint(0, 50304, (64,))
    rows.append(("cross-entropy 64 x 50304", lambda: K.cross_entropy_forward(lg.clone(), tg, 1e-4)))
    xx, W, tg2 = randn(512, 256), randn(50304, 256, scale=0.05), torch.randint(0, 50304, (512,))
    rows.append(("fused linear cross-entropy, 512 tokens, H 256, V 50304",
                 lambda: K.fused_linear_cross_entropy_forward(xx, W, tg2)))
    for (B, H, Hkv, T, D, bm) in ((1, 4, 4, 256, 64, 64), (1, 4, 4, 512, 64, 64), (1, 4, 4, 512, 64, 128),
                                  (2, 8, 2, 256, 64, 64), (1, 12, 12, 1024, 64, 128)):
        q, k, v = randn(B, H, T, D), randn(B, Hkv, T, D), randn(B, Hkv, T, D)
        for causal in (True, False):
            (o, lse), f = timed(K.flash_attention_forward, q, k, v, causal, None, None, bm, 64)
            _, b = timed(K.flash_attention_backward, torch.randn_like(o), q, k, v, o, lse, causal, None, None, bm, 64)
            print(f"  {f:6.2f} / {b:6.2f} s  flash forward / backward B{B} H{H}/{Hkv} T{T} D{D} BM {bm} BN 64 "
                  f"causal={causal}")
    for name, fn in rows:
        print(f"  {timed(fn)[1]:6.2f} s  {name}")

# ------------------------------------------------------------------------------------------- summary
print("\n== Interpreter time by section (seconds, checks with a time)")
for title in dict.fromkeys(t for t, _, _ in TIMES):
    times = [s for t, _, s in TIMES if t == title]
    print(f"  {sum(times):6.2f}  {title} ({len(times)} timed checks, slowest {max(times):.2f})")
print(f"\n{len(failures)} failure(s)" + (": " + "; ".join(failures) if failures else ""))
print(f"total {time.perf_counter() - t_start:.0f} s")
sys.exit(1 if failures else 0)
