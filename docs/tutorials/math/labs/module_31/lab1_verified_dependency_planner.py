"""Reference planner: simple prerequisite edges, unlimited parallel workers.

An input list preserves deterministic tie order. Validation rejects rather than
silently repairing duplicates. Critical-path proofs use exact real durations;
the reference fixture uses integers so its calculations are exact in Python.
"""
from collections import deque
from itertools import permutations, product
import math
import re

if not __debug__:
    raise RuntimeError('Run this lab with assertions enabled (without -O or -OO).')

class CycleError(ValueError):
    def __init__(self, witness):
        self.witness = witness
        super().__init__('cycle: '+' -> '.join(witness))

def cycle_witness(children):
    colour = {v: 0 for v in children}
    for start in children:
        if colour[start]:
            continue
        path, positions = [start], {start: 0}
        colour[start] = 1
        stack = [(start, iter(children[start]))]
        while stack:
            v, iterator = stack[-1]
            try:
                child = next(iterator)
            except StopIteration:
                colour[v] = 2
                stack.pop()
                positions.pop(v)
                path.pop()
                continue
            if colour[child] == 1:
                return path[positions[child]:]+[child]
            if colour[child] == 0:
                colour[child] = 1
                positions[child] = len(path)
                path.append(child)
                stack.append((child, iter(children[child])))
    return []

def plan(tasks):
    if not isinstance(tasks, list):
        raise ValueError('tasks must be a list')
    durations, predecessors = {}, {}
    for task in tasks:
        if not isinstance(task, dict) or set(task) != {'id','duration','requires'}:
            raise ValueError('each task needs exactly id,duration,requires')
        v, duration, requires = task['id'], task['duration'], task['requires']
        if not isinstance(v, str) or not re.fullmatch(r'[A-Za-z][A-Za-z0-9_]{0,31}', v):
            raise ValueError('invalid task id')
        if v in durations:
            raise ValueError('duplicate task id: '+v)
        if isinstance(duration, bool) or not isinstance(duration, (int,float)):
            raise ValueError('expected int or float, excluding bool')
        try:
            finite = math.isfinite(duration)
        except OverflowError as error:
            raise ValueError('integer too large for the duration check') from error
        if not finite or duration <= 0:
            raise ValueError('duration must be a positive finite number')
        if not isinstance(requires,list) or any(not isinstance(u,str) for u in requires) or len(set(requires)) != len(requires):
            raise ValueError('requires must be a list of distinct ids')
        durations[v], predecessors[v] = duration, requires[:]
    children = {v: [] for v in durations}
    for v, before in predecessors.items():
        for u in before:
            if u not in durations:
                raise ValueError('missing prerequisite: '+u)
            children[u].append(v)
    indegree = {v: len(predecessors[v]) for v in durations}
    ready = deque(v for v in durations if indegree[v] == 0)
    order = []
    while ready:
        v = ready.popleft()
        order.append(v)
        for child in children[v]:
            indegree[child] -= 1
            if indegree[child] == 0:
                ready.append(child)
    if len(order) != len(durations):
        witness = cycle_witness(children)
        assert len(witness) >= 2 and witness[0] == witness[-1]
        assert len(set(witness[:-1])) == len(witness)-1
        assert all(b in children[a] for a,b in zip(witness,witness[1:]))
        raise CycleError(witness)
    finish, parent = {}, {}
    for v in order:
        before = predecessors[v]
        parent[v] = max(before, key=finish.__getitem__) if before else None
        start = finish[parent[v]] if before else 0
        try:
            finish[v] = start+durations[v]
        except OverflowError as error:
            raise ValueError('completion-time arithmetic overflow') from error
        if isinstance(finish[v], float) and not math.isfinite(finish[v]):
            raise ValueError('completion-time arithmetic overflow')
        # A positive task must advance time. Other rounding errors can still occur.
        if finish[v] <= start:
            raise ValueError(f'completion-time precision loss at {v}')
    endpoint = max(order, key=finish.__getitem__) if order else None
    path = []
    while endpoint is not None:
        path.append(endpoint)
        endpoint = parent[endpoint]
    return {'order':order, 'finish':finish, 'critical_path':path[::-1], 'makespan':max(finish.values(),default=0)}

TASKS = [
    {'id':'A','duration':2,'requires':[]},
    {'id':'B','duration':3,'requires':['A']},
    {'id':'C','duration':4,'requires':['A']},
    {'id':'D','duration':2,'requires':['B','C']},
    {'id':'E','duration':1,'requires':['D']},
    {'id':'F','duration':2,'requires':['E']},
    {'id':'G','duration':5,'requires':[]},
    {'id':'H','duration':3,'requires':['F']},
]
result = plan(TASKS)
positions = {v:i for i,v in enumerate(result['order'])}
assert all(positions[u]<positions[t['id']] for t in TASKS for u in t['requires'])
assert result['finish'] == dict(A=2, B=5, C=6, D=8, E=9, F=11, G=5, H=14)
assert result['makespan'] == 14 and result['critical_path'] == ['A','C','D','E','F','H']
print('order:', result['order'])
print('finish:', result['finish'])
print('critical path:', result['critical_path'], '; makespan:', result['makespan'])
assert plan([]) == {'order':[], 'finish':{}, 'critical_path':[], 'makespan':0}
print('empty input: valid empty plan, makespan zero')
cycle = [{'id':'X','duration':1,'requires':['Z']},{'id':'Y','duration':1,'requires':['X']},{'id':'Z','duration':1,'requires':['Y']}]
try:
    plan(cycle)
    raise AssertionError('cycle accepted')
except CycleError as error:
    assert error.witness == ['X','Y','Z','X']
    print('cycle witness:', error.witness)

def single(duration):
    return [{'id':'A','duration':duration,'requires':[]}]

def chain(first, second):
    return single(first) + [{'id':'B','duration':second,'requires':['A']}]

# Each case supplies a label, the records and a fragment of the expected diagnostic.
invalid = [
    ('duplicate ID', TASKS+[TASKS[0].copy()], 'duplicate task id'),
    ('unknown predecessor', [{'id':'A','duration':1,'requires':['missing']}], 'missing prerequisite'),
    ('zero duration', single(0), 'positive finite number'),
    ('NaN duration', single(float('nan')), 'positive finite number'),
    ('Boolean duration', single(True), 'excluding bool'),
    ('duplicate predecessor', single(1)+[{'id':'B','duration':1,'requires':['A','A']}], 'distinct ids'),
    ('invalid ID', [{'id':'1bad','duration':1,'requires':[]}], 'invalid task id'),
    ('oversized integer', single(10**400), 'integer too large'),
    ('overflow', chain(1e308,1e308), 'arithmetic overflow'),
    ('rounded to start', chain(2**53,0.5), 'precision loss'),
    ('rounded below start', chain(2**53+1,0.5), 'precision loss'),
]
for label, case, expected in invalid:
    try:
        plan(case)
    except CycleError as error:
        raise AssertionError(f'{label} misdiagnosed as a cycle') from error
    except ValueError as error:
        assert expected in str(error), (label, error)
        print(f'{label}: {error}')
    else:
        raise AssertionError(f'{label} accepted')
print('invalid or arithmetic fault cases rejected:', len(invalid))

# Ties use the requires list for predecessors and the computed order for endpoints.
tied = single(1) + [{'id':'B','duration':1,'requires':[]}]
assert plan(tied)['critical_path'] == ['A']
assert plan(tied[::-1])['critical_path'] == ['B']
joined = tied + [{'id':'C','duration':1,'requires':['B','A']}]
assert plan(joined)['critical_path'] == ['B','C']

# Compare with a different algorithm on every labelled three-vertex graph.
# Each of the nine possible directed edges (including loops) is present or absent.
vertices = 'ABC'
possible = list(product(vertices, repeat=2))
acyclic = 0
for mask in range(1 << len(possible)):
    edges = {edge for i,edge in enumerate(possible) if mask & (1 << i)}
    valid = [p for p in permutations(vertices) if all(p.index(u) < p.index(v) for u,v in edges)]
    graph = [{'id':v,'duration':1,'requires':[u for u in vertices if (u,v) in edges]} for v in vertices]
    try:
        answer = plan(graph)
    except CycleError as error:
        walk = error.witness
        assert not valid and len(walk) >= 2 and walk[0] == walk[-1]
        assert len(set(walk[:-1])) == len(walk)-1
        assert all(edge in edges for edge in zip(walk,walk[1:]))
    else:
        assert tuple(answer['order']) in valid
        # With unit durations, the longest path length in vertices is the makespan.
        paths = [p for k in range(1,4) for p in permutations(vertices,k)
                 if all(edge in edges for edge in zip(p,p[1:]))]
        assert tuple(answer['critical_path']) in paths
        assert len(answer['critical_path']) == answer['makespan'] == max(map(len,paths))
        assert all(answer['finish'][v] == max(len(p) for p in paths if p[-1] == v)
                   for v in vertices)
        acyclic += 1
assert acyclic == 25
print('512 graphs checked by enumeration:', acyclic, 'acyclic and', 512-acyclic, 'cyclic')

# A 2,000-vertex cycle exercises the iterative depth-first search.
ring = [{'id':f'T{i}','duration':1,'requires':[f'T{(i-1)%2000}']} for i in range(2000)]
try:
    plan(ring)
    raise AssertionError('cycle accepted')
except CycleError as error:
    assert len(error.witness) == 2001
    print('long cycle: 2000 edges witnessed without recursion')
