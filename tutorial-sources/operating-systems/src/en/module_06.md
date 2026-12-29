---
title: Files, names and crash recovery
part: 3
minutes: 55
needs: Module 1, arrays and Python dictionaries
lead: Appending a block changes its contents, the allocation map and the file length. What happens when power fails after just one of those writes?
goals:
  - Resolve a path through directory entries and file metadata
  - State a consistency condition for block allocation
  - Prove recovery correct at each durable write boundary
---

## Follow the name to a block {#name}

In a Unix-style file system, a directory maps each name to a file identifier. For `/lab/run`, look up `lab` in the root directory and `run` in that directory. A file record, often called an **inode**, stores length and a way to find the file’s blocks. One simple representation uses an array of direct block numbers. Number blocks and bytes from zero. For 512-byte blocks, file offset 600 uses array index 1 and byte offset 88 in that block, provided the file extends that far.

Two hard links may name the same inode. Removing one name leaves the other usable. Even after removing the last name, an already open description may keep the file accessible. Follow references separately from strings.

## Three writes, one change {#update}

Take a tiny disk with one empty file and free block 7. To append one full block of known data, initialise block 7, mark 7 allocated in a bitmap (one occupancy bit per block) and update the file’s inode to length 512 with a pointer to block 7. Each visible file block should be allocated and initialised. Under an additional no-leak condition, every allocated data block must belong to the file.

::: example Ordering alone can leave a leak nocheck
Write data then bitmap then inode. A crash after the bitmap is durable but before the inode update leaves an allocated block with no owner. Reversing the last two writes risks exposing a block that the allocator can hand out again. We want recovery to select either the old state or the complete new one.
:::

## Keep enough information to finish {#log}

Use a fresh **redo log** slot for one transaction. Write the three replacement values there. Force them to durable storage before a commit marker can become durable. Wait for the marker to persist before copying values home. Clear it only after all home writes are durable. Assume atomic writes of records, markers and home values. Barriers enforce this order. No concurrent transaction or slot reuse is allowed in this model.

::: compute Crash after every prefix of the durable writes
```python
old = dict(block=None, used=False, inode=(0, None))
new = dict(block='data', used=True, inode=(512, 7))
writes = [('log', k, v) for k, v in new.items()]
writes += [('marker', 'commit', True)]
writes += [('home', k, v) for k, v in new.items()]
writes += [('marker', 'commit', False)]

for stop in range(len(writes)+1):
    disk = dict(log={}, marker={}, home=old.copy())
    for area, key, value in writes[:stop]:
        disk[area][key] = value
    if disk['marker'].get('commit'):
        redo = list(disk['log'].items())
        for cut in range(len(redo)+1):
            partial = disk['home'].copy()
            partial.update(redo[:cut])
            partial.update(redo)
            assert partial == new
        disk['home'].update(redo)
    assert disk['home'] == (old if stop <= len(new) else new)
    print(stop, disk['home']['inode'])
```
```output
0 (0, None)
1 (0, None)
2 (0, None)
3 (0, None)
4 (512, 7)
5 (512, 7)
6 (512, 7)
7 (512, 7)
8 (512, 7)
```
Before commit, home is untouched. With the marker present, all three log values exist. Each `cut` models a second crash after some number of replay writes. The marker remains durable, so recovery can restart from the beginning. Repeating any of these assignments has the same effect as applying it once. After clearing, home is complete. A real implementation must also handle log reuse, partial media writes and errors outside these assumptions.
:::

## Exercises {#exercises}

:::: exercise The last byte {#ex-6-1} ★
Which block index and offset hold the last byte of a 1024-byte file at 512 bytes per block?
::: solution
The last address is 1023. Dividing by 512 gives index 1, offset 511. Address 1024 is already past the end.
```check
same(divmod(1023,512),(1,511))
```
:::
::::

:::: exercise A premature marker {#ex-6-2} ★★
Suppose the inode log record is missing but the marker is durable. Which condition can fail after replay?
::: solution nocheck
The bitmap may claim block 7 while the old inode remains empty. The block has no owner, violating the no-leak condition. This is why the first barrier matters.
:::
::::

:::: exercise Recover twice {#ex-6-3} ★★★
Replace the new length in the redo record by the command “increase length by 512”. Does the repeated-recovery argument survive?
::: solution
Starting from zero, replaying twice gives 1024 but only one data block exists. Store the desired final length or add a reliable mechanism to detect an already applied change.
```check
same(2*512,1024)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What can two hard links share?
- [ ] Only a file offset
- [x] One inode
- [ ] Only a name string
> Each directory entry identifies the same file.

? When can copying home begin here?
- [x] After durable commit
- [ ] Before logging
- [ ] Only after clearing
> A crash during copying must leave committed redo data.

? What makes a repeated assignment safe?
- [ ] A larger disk
- [x] Idempotence
- [ ] Long filenames
> Setting a field to the same value twice changes nothing further.
```
