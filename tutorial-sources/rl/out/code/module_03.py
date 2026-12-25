"""Calculus, Module 3: Policy iteration and value iteration

The Python of the module page, one cell (# %%) per box, in page order. Run it with
    python module_03.py
or open it in an editor that runs # %% cells (VS Code, Spyder, JupyterLab with jupytext).
"""

# %% Section 3.3: Value iteration on a slippery grid
SIZE, GAMMA, SLIP = 4, 0.9, 0.1
GOAL, PIT, WALL = (0, 3), (1, 2), (2, 1)
MOVES = {"N": (-1, 0), "E": (0, 1), "S": (1, 0), "W": (0, -1)}
SIDES = {"N": "WE", "E": "NS", "S": "EW", "W": "SN"}
STATES = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != WALL]


def step(cell, move):
    r, c = cell[0] + MOVES[move][0], cell[1] + MOVES[move][1]
    if not (0 <= r < SIZE and 0 <= c < SIZE) or (r, c) == WALL:
        return cell                            # bumped: stay put
    return (r, c)


def q_value(cell, action, v):
    total = 0.0
    for p, move in [(1 - 2 * SLIP, action)] + [(SLIP, side) for side in SIDES[action]]:
        nxt = step(cell, move)
        reward = 1.0 if nxt == GOAL else -1.0 if nxt == PIT else 0.0
        total += p * (reward + GAMMA * v[nxt])
    return total


def sweep(v):
    return {s: 0.0 if s in (GOAL, PIT) else max(q_value(s, a, v) for a in MOVES) for s in STATES}


history = [{s: 0.0 for s in STATES}]
while True:
    history.append(sweep(history[-1]))
    if max(abs(history[-1][s] - history[-2][s]) for s in STATES) < 1e-12:
        break
v = history[-1]

for r in range(SIZE):
    row = []
    for c in range(SIZE):
        s = (r, c)
        if s == WALL or s in (GOAL, PIT):
            row.append({WALL: "wall", GOAL: "goal", PIT: "pit"}[s].center(6))
        else:
            row.append(f"{v[s]:.2f} " + max(MOVES, key=lambda a: q_value(s, a, v)))
    print("  ".join(row))

first = max(abs(history[0][s] - v[s]) for s in STATES)
bound_holds = all(max(abs(h[s] - v[s]) for s in STATES) <= GAMMA ** k * first + 1e-12
                  for k, h in enumerate(history))
print("sweeps:", len(history) - 1, " error bound held at every sweep:", bound_holds)
print("beside the goal:", {a: round(q_value((1, 3), a, v), 3) for a in MOVES})
