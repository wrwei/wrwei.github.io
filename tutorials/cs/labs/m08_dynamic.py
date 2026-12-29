"""Minimum coin count with unlimited reuse. Return a list or None."""


def min_coins(coins, amount):
    coins = tuple(coins)  # Read even a one-pass input once, then reuse it.
    if type(amount) is not int or amount < 0:
        raise ValueError("nonnegative integer amount required")
    if any(type(c) is not int or c <= 0 for c in coins):
        raise ValueError("positive integer denominations required")

    best = [0] + [float("inf")] * amount
    previous = [None] * (amount + 1)
    for value in range(1, amount + 1):
        for coin in coins:
            if coin <= value and best[value - coin] + 1 < best[value]:
                best[value] = best[value - coin] + 1
                previous[value] = coin

    if best[amount] == float("inf"):
        return None
    selected = []
    while amount:
        coin = previous[amount]
        selected.append(coin)
        amount -= coin
    return selected


for coins, amount in [([1, 3, 4], 6), ([2, 4], 3), ([1, 3, 4], 0)]:
    result = min_coins(coins, amount)
    print(coins, amount, "->", result)
    if result is not None:
        assert sum(result) == amount and all(c in coins for c in result)
assert min_coins([1, 3, 4], 6) == [3, 3]
assert min_coins([2, 4], 3) is None
assert min_coins([], 0) == []
assert min_coins(iter([2]), 4) == [2, 2]
