"""A direct-mapped, one-word-per-line read cache with no timing simulation."""


def access_trace(addresses, lines=4):
    if type(lines) is not int or lines <= 0:
        raise ValueError("positive integer line count required")
    tags = [None] * lines
    hits = 0
    for address in addresses:
        if type(address) is not int or address < 0:
            raise ValueError("nonnegative integer word address required")
        index = address % lines
        tag = address // lines
        hit = tags[index] == tag
        if hit:
            hits += 1
        tags[index] = tag
        print(f"address={address} line={index} tag={tag} {'hit' if hit else 'miss'}")
    return hits


print("local reuse")
local_hits = access_trace([0, 1, 0, 1])
print("conflicting reuse")
conflict_hits = access_trace([0, 4, 0, 4])
assert local_hits == 2 and conflict_hits == 0
