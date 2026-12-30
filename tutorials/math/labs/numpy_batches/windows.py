"""Make next-token pairs, then test which edits reach the source."""
import numpy as np

rows = np.array([[0, 1, 1], [1, 0, 0]])
X = rows[:, :-1]
Y = rows[:, 1:]
print("X", X.tolist())
print("Y", Y.tolist())
print("overlap", np.shares_memory(X, Y))
assert X.shape == Y.shape == (2, 2)
assert np.shares_memory(X, Y)
assert rows[:, 1].shape == (2,)
assert rows[:, 1:2].shape == (2, 1)

# Try the edit on separate storage so the original batch stays intact.
trial = rows.copy()
left, right = trial[:, :-1], trial[:, 1:]
saved = right.copy()
left[0, 1] = 0
print("after edit", right[0].tolist(), "saved", saved[0].tolist())
assert right[0, 0] == 0 and saved[0, 0] == Y[0, 0] == 1

E = np.array([[1, 0, 2], [0, 1, 1]])
x = E[X]
print("features", x.shape, "share storage with E", np.shares_memory(x, E))
assert x.shape == (2, 2, 3) and not np.shares_memory(x, E)
x[0, 0, 2] = 9
assert E[0, 2] == x[1, 1, 2] == 2

# Both token IDs occur twice.
buffered = np.zeros(len(E), dtype=int)
buffered[X] += 1
counts = np.zeros_like(buffered)
np.add.at(counts, X, 1)
print("buffered", buffered.tolist(), "accumulated", counts.tolist())
assert buffered.tolist() == [1, 1]
assert counts.tolist() == [2, 2] and counts.sum() == X.size
