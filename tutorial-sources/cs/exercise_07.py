def find_first_ascii_ignore_case(items, target):
    for index, item in enumerate(items):
        if item.lower() == target.lower():
            return index
    return -1

assert find_first_ascii_ignore_case(["Dune"], "dune") == 0
assert find_first_ascii_ignore_case([], "dune") == -1
assert find_first_ascii_ignore_case(["DUNE", "dune"], "Dune") == 0
assert find_first_ascii_ignore_case(["Dune"], "Solaris") == -1
