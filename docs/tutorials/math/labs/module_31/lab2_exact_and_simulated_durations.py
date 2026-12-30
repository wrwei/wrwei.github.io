"""Exact finite diamond law and simulation of the SAME duration models."""
import argparse
from collections import Counter
from fractions import Fraction
from itertools import product
import math
from pathlib import Path
import random

if not __debug__:
    raise RuntimeError('Run this lab with assertions enabled (without -O or -OO).')

# A and D last one unit; B,C last one or three with equal marginal probability.
independent = Counter()
for b,c in product((1,3),repeat=2):
    independent[1+max(b,c)+1] += Fraction(1,4)
shared = Counter()
for b in (1,3):
    c = b
    shared[1+max(b,c)+1] += Fraction(1,2)
def moments(pmf):
    mean = sum(t*p for t,p in pmf.items())
    return mean, sum(p*(t-mean)**2 for t,p in pmf.items())
N = 20000
assert independent == {3:Fraction(1,4),5:Fraction(3,4)}
assert shared == {3:Fraction(1,2),5:Fraction(1,2)}
assert moments(independent) == (Fraction(9,2),Fraction(3,4))
assert moments(shared) == (4,1)
print('exact independent PMF:', dict(sorted(independent.items())))
print('exact shared-delay PMF:', dict(sorted(shared.items())))
for name, pmf, seed in [('independent',independent,31031),('shared',shared,31032)]:
    mean, variance = moments(pmf)
    rng = random.Random(seed)
    observed = []
    for _ in range(N):
        b = rng.choice((1,3))
        c = rng.choice((1,3)) if name == 'independent' else b
        observed.append(1+max(b,c)+1)
    # Include any possible time with zero observed count.
    counts = Counter(observed)
    assert set(counts) <= set(pmf) and sum(counts.values()) == N
    empirical = {t: Fraction(counts[t],N) for t in sorted(pmf)}
    assert moments(empirical)[0] == Fraction(sum(observed),N)
    estimate = sum(observed)/N
    print(name, 'counts:', {t:counts[t] for t in sorted(pmf)})
    print('  simulated PMF:', {t:float(p) for t,p in empirical.items()})
    print(f'  signed mean error: {estimate-float(mean):+.6f}')
    se = math.sqrt(float(variance)/N)
    radius = 2*math.sqrt(math.log(2/.05)/(2*N)) # range 5-3, IID simulation replicates
    print(f'{name}: exact mean={mean}; variance={variance}; MC mean={estimate:.6f}; known-law SE={se:.6f}; Hoeffding 95% radius={radius:.6f}; seed={seed}')
    # Coverage is probabilistic. A miss is possible even for a correct simulator.
    print('  exact mean within this run\'s interval:', abs(estimate-float(mean)) <= radius)
simultaneous = 2*math.sqrt(math.log(2/.025)/(2*N))
print(f'Hoeffding radius for 95% simultaneous coverage: {simultaneous:.6f}')
print('recurrence at marginal means:', 1+max(2,2)+1, '; expected independent completion:', moments(independent)[0])
parser = argparse.ArgumentParser()
parser.add_argument('--output')
args = parser.parse_args()
if args.output:
    drawing = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 340" role="img" aria-label="Exact independent and shared duration masses at completion times three and five"><rect width="760" height="340" fill="white"/><g font-family="system-ui" fill="#1a2e4a"><text x="380" y="30" text-anchor="middle" font-size="20">Exact completion PMF / 总工期的精确概率分布</text><path d="M70,70V270H700" fill="none" stroke="#64748b"/>'
    for i,t in enumerate((3,5)):
        x = 180+i*300
        for offset,pmf,colour in [(0,independent,'#0284c7'),(65,shared,'#7e22ce')]:
            mass = float(pmf[t])
            drawing += f'<rect x="{x+offset}" y="{270-220*mass}" width="50" height="{220*mass}" fill="{colour}"/><text x="{x+offset+25}" y="{255-220*mass}" text-anchor="middle" font-size="18">{mass:g}</text>'
        drawing += f'<text x="{x+55}" y="300" text-anchor="middle" font-size="20">T={t}</text>'
    drawing += '<text x="380" y="333" text-anchor="middle" font-size="17">Blue: independent / 独立; purple: shared / 共享</text></g></svg>'
    Path(args.output).write_text(drawing,encoding='utf-8')
