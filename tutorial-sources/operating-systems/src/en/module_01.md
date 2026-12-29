---
title: What a process owns
part: 1
minutes: 45
needs: Computer Science Fundamentals, Module 10 and basic Python
lead: Two processes both read from file descriptor 3. Sometimes their reads advance a shared offset, sometimes they start at the same byte. Follow the references to find out why.
goals:
  - Separate program text, a process and a thread
  - Trace a blocking system call and its return
  - Identify which file state is shared across a process copy
---

## A saved place in a program {#execution}

A program on disk contains instructions and initial data. A **process** is an instance of a program with its own address space and references to resources. It executes through one or more threads. Each thread has its own program counter, registers and stack. Threads in the same process normally share the address space, including the memory containing those stacks.

Application code normally executes in user mode. A **system call** requests a kernel service through a controlled entry. The processor transfers control to a kernel handler, which checks arguments and access rights. If a read can finish immediately, the kernel can return to the same thread. Entering kernel mode alone does not require a switch of threads.

## Draw the missing interval {#states}

::: example Waiting for input nocheck
A runs on one core until time 2, requests unavailable input and blocks. B runs from 2 to 8. Input completion at 5 makes A ready. A scheduler can leave B running. A next runs at 8, returns from the call and consumes the byte. Of the six elapsed units, A spent three blocked and three runnable but waiting. We have ignored switching costs.
:::

To switch threads the kernel saves the old execution context and restores another. Switching between processes can also require changing the active address translation. A blocked thread must first become ready before it can run again.

## Follow a descriptor through a fork {#files}

Consider a Unix-style model with a single-threaded parent. A file descriptor is a small integer indexing a process-local table. Its entry refers to an **open file description** with an offset. A `fork` copies the table and preserves its references. Separately opening the same regular file creates a fresh description. Assume serial, successful reads from a fixed file.

::: compute Copy a descriptor table and share its open file description
```python
data = b'ABCD'

def read(table, fd):
    entry = table[fd]
    i = entry['offset']
    chunk = data[i:i+1]
    entry['offset'] += len(chunk)
    return chunk

parent = {3: {'offset': 0}}
child = parent.copy()
print(read(parent, 3), read(child, 3))
del parent[3]
parent[3] = {'offset': 0}
print(read(parent, 3), read(child, 3))
assert child[3]['offset'] == 3 and parent[3]['offset'] == 1
```
```output
b'A' b'B'
b'A' b'C'
```
The child reads B because the first read moved the shared offset. The parent then closes descriptor 3 and reopens the file, reusing the number 3 for a new description. The child still refers to the old description. An application needing independent cursors must arrange independent descriptions or use explicit-position reads.
:::

## Exercises {#exercises}

:::: exercise Wait for whom? {#ex-1-1} ★
Move completion in the example from 5 to 7 while keeping A’s next dispatch at 8. Recompute both intervals.
::: solution
A is blocked for $7-2=5$ and ready for $8-7=1$. A clock measuring only the six-unit delay cannot separate these causes.
```check
same((7-2,8-7),(5,1))
```
:::
::::

:::: exercise Read again {#ex-1-2} ★★
After the script, which byte does each process read next?
::: solution nocheck
The parent’s fresh description has advanced once, so it reads B. The child kept the original description at offset 3 and reads D.
:::
::::

:::: exercise Identify an unknown copy {#ex-1-3} ★★★
Two descriptors refer either to separate open file descriptions or to a shared one. All offsets start at zero. The file contains only `XX`. Can one single-byte read through each descriptor distinguish the two cases? If not, how many more reads suffice?
::: solution nocheck
Read once through each entry. Both models give X twice. Read again through the first. The shared cursor has reached the end and returns an empty result. An independent cursor returns the second X. Keep the file unchanged throughout.
:::
::::

## Check yourself {#quiz}

```quiz
? What does an ordinary thread switch restore?
- [x] Saved execution context
- [ ] A new source program
- [ ] An empty file table
> The thread resumes with its saved registers.

? What changes immediately when input finishes in the example?
- [ ] A is destroyed
- [x] A becomes ready
- [ ] B must finish
> The scheduler still decides who runs.

? Where is the shared cursor stored?
- [ ] In the integer 3
- [ ] In the program counter
- [x] In the open file description
> Multiple table entries can refer to that object.
```
