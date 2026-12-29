"""BFS minimises the number of edges. Neighbour order breaks ties."""
from collections import deque


def route(graph, start, goal):
    """Use an adjacency list with a key for every vertex, even a sink."""
    if start not in graph or goal not in graph:
        raise KeyError("unknown vertex")
    queue = deque([start])
    # The keys of parent also record which vertices have been discovered.
    parent = {start: start}
    while queue:
        vertex = queue.popleft()
        if vertex == goal:
            path = [vertex]
            while vertex != start:
                vertex = parent[vertex]
                path.append(vertex)
            return path[::-1]
        for neighbour in graph[vertex]:
            if neighbour not in graph:
                raise KeyError(neighbour)
            if neighbour not in parent:
                parent[neighbour] = vertex
                queue.append(neighbour)
    return None


graph = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A", "D"],
    "D": ["B", "C"],
    "E": [],
}
print("A to D:", route(graph, "A", "D"))
print("A to E:", route(graph, "A", "E"))
assert route(graph, "A", "D") == ["A", "B", "D"]
assert route(graph, "A", "A") == ["A"]
assert route(graph, "A", "E") is None
assert route({"X": [None], None: []}, "X", None) == ["X", None]
