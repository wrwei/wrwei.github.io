"""Each binary tree is None or a (value, left, right) tuple."""


def inorder(node):
    if node is None:
        return []
    value, left, right = node
    return inorder(left) + [value] + inorder(right)


def height(node):
    """Count nodes on a longest root-to-leaf path."""
    if node is None:
        return 0
    _, left, right = node
    return 1 + max(height(left), height(right))


tree = (4, (2, (1, None, None), (3, None, None)), (6, None, None))
print("inorder:", inorder(tree))
print("height:", height(tree))
assert inorder(tree) == [1, 2, 3, 4, 6]
assert height(tree) == 3
assert inorder(None) == [] and height(None) == 0
