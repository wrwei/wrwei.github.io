"""Compare UTF-8 lengths and the rounding of binary and decimal inputs."""
from decimal import Decimal
from math import isclose

text = "A中"
encoded = text.encode("utf-8")
print("code points:", len(text), "bytes:", len(encoded), "hex:", encoded.hex())
assert encoded.decode("utf-8") == text
print("float:", 0.1 + 0.2, "exact equality:", 0.1 + 0.2 == 0.3)
assert isclose(0.1 + 0.2, 0.3, rel_tol=1e-12, abs_tol=1e-12)
exact = Decimal("0.1") + Decimal("0.2")
print("decimal:", exact)
assert exact == Decimal("0.3")
assert Decimal(0.1) != Decimal("0.1")

# Keep this negative test independent of edits to the text above.
truncated = "A中".encode("utf-8")[:2]
try:
    truncated.decode("utf-8")
except UnicodeDecodeError:
    print("truncated UTF-8 rejected")
else:
    raise AssertionError("an incomplete UTF-8 sequence must not decode strictly")
