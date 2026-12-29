"""Base conversion and fixed-width signed interpretation."""


def binary(value, width=8):
    """Encode a nonnegative integer in exactly width bits, including leading zeroes."""
    if type(value) is not int or type(width) is not int:
        raise TypeError("value and width must be integers")
    if width < 1:
        raise ValueError("width must be positive")
    if not 0 <= value < 2 ** width:
        raise ValueError("value does not fit unsigned width")
    bits = []
    for _ in range(width):
        bits.append(str(value % 2))
        value //= 2
    return "".join(reversed(bits))


for value in [0, 13, 127, 128, 255]:
    bits = binary(value)
    signed = value if bits[0] == "0" else value - 2 ** len(bits)
    assert int(bits, 2) == value
    assert int.from_bytes(bytes([value]), "big", signed=True) == signed
    print(f"{bits}: unsigned={value:3}, signed={signed:4}, hex={value:02x}")

assert binary(0, 1) == "0"
assert binary(15, 4) == "1111"
try:
    binary(256)
except ValueError:
    print("256 rejected at width 8")
else:
    raise AssertionError("overflow must be rejected")
