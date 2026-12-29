"""A linked stack and a FIFO queue with explicit empty behaviour."""
from collections import deque


class Node:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node


class Stack:
    def __init__(self):
        self.head = None

    def push(self, value):
        self.head = Node(value, self.head)

    def pop(self):
        if self.head is None:
            raise IndexError("empty stack")
        node = self.head
        self.head = node.next
        return node.value


stack, queue = Stack(), deque()
books = ["Dune", "Foundation", "Solaris"]
for book in books:
    stack.push(book)
    queue.append(book)

popped = [stack.pop() for _ in books]
served = [queue.popleft() for _ in books]
print("stack:", popped)
print("queue:", served)
assert popped == books[::-1] and served == books
assert stack.head is None and not queue
try:
    stack.pop()
except IndexError:
    print("empty pop rejected")
else:
    raise AssertionError("expected IndexError")
