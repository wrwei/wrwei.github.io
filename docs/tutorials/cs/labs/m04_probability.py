"""Exact finite probability, conditional probability and a summation identity."""
from fractions import Fraction

# Fair, independent dice make all 36 ordered pairs equally likely.
outcomes = [(a, b) for a in range(1, 7) for b in range(1, 7)]
target = 7
event = [(a, b) for a, b in outcomes if a + b == target]
condition = [(a, b) for a, b in outcomes if a == 1]
joint = [x for x in condition if x in event]
probability = Fraction(len(event), len(outcomes))
conditional = Fraction(len(joint), len(condition))
assert conditional == Fraction(len(joint), 36) / Fraction(len(condition), 36)
print(f"P(sum={target}):", probability)
print(f"P(sum={target} | first=1):", conditional)

for n in [0, 1, 5, 10]:
    total = sum(range(1, n + 1))
    assert total == n * (n + 1) // 2
    print("n:", n, "sum:", total)
