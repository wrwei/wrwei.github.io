"""Check four next-token predictions and the gradient of a shared matrix."""
import numpy as np

rows = np.array([[0, 1, 1], [1, 0, 0]])
X, Y = rows[:, :-1], rows[:, 1:]
B, T = X.shape
E = np.array([[1., 0., 2.], [0., 1., 1.]])
U = np.array([[np.log(2), 0.], [0., np.log(3)], [0., 0.]])
x = E[X]
logits = x @ U
assert logits.shape == (B, T, 2)

w = np.exp(logits - logits.max(axis=-1, keepdims=True))
den = w.sum(axis=-1, keepdims=True)
p = w / den
wrong = w / w.sum(axis=-1)
assert den.shape == (B, T, 1) and p.shape == wrong.shape == (B, T, 2)
print("denominator", den.shape, "probabilities", p.shape)
print("first sums", f"{p[0, 0].sum():.6f}", f"{wrong[0, 0].sum():.6f}")
assert np.allclose(p.sum(axis=-1), 1., atol=1e-12, rtol=0)
assert not np.isclose(wrong[0, 0].sum(), 1.)

target = np.take_along_axis(p, Y[..., None], axis=-1)
b = np.arange(B)[:, None]
t = np.arange(T)[None, :]
picked = p[b, t, Y]
assert target.shape == (B, T, 1) and picked.shape == Y.shape
assert np.array_equal(picked, target[..., 0])
assert np.allclose(picked, [[1/3, 3/4], [1/4, 2/3]], atol=1e-12, rtol=0)
print("targets", picked.round(6).tolist())

# Mean cross-entropy uses one target per position and natural logarithms.
dl = p.copy()
np.put_along_axis(dl, Y[..., None], target - 1., axis=-1)
dl /= Y.size
assert np.allclose(dl.sum(axis=-1), 0., atol=1e-12, rtol=0)
gU = np.einsum("btd,btv->dv", x, dl)
assert gU.shape == U.shape
reference = np.zeros_like(U)
for i in range(B):
    for j in range(T):
        reference += np.outer(x[i, j], dl[i, j])
assert np.allclose(gU, reference, atol=1e-12, rtol=0)
assert np.allclose(24*gU, [[2, -2], [-3, 3], [1, -1]], atol=1e-12, rtol=0)
print("gradient shape", gU.shape)
print("gradient[2, 0]", f"{gU[2, 0]:.6f}")
