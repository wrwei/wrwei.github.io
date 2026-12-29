---
title: From virtual addresses to physical frames
part: 2
minutes: 55
needs: Integer division and process contexts from Module 1
lead: Two processes both read virtual address 37. The same address translates to two different physical locations. Follow the translation and account for a missing entry.
goals:
  - Split a virtual address into page and offset
  - Distinguish a translation miss, an absent page and a denied access
  - Track translation validity across address spaces
---

## Preserve the offset {#page}

Divide a virtual address space into **pages** of $P$ bytes and physical memory into frames of the same size. For byte address $v$, let $(q,d)=\mathrm{divmod}(v,P)$. A **page table** maps virtual page $q$ to frame $f$ if resident, with permissions. The physical address is $fP+d$. Adjacent virtual pages can occupy distant frames.

::: example One load viewed twice nocheck
For $P=16$, virtual 37 means page 2, offset 5. Process A maps page 2 to frame 6, so the byte is at 101. B maps page 2 to frame 1, giving 21. If both tables mapped to frame 6, the processes could read the same underlying byte.
:::

## Cache the mapping {#translation}

A **translation lookaside buffer** (TLB) caches translations and permission information. On a miss the system can walk a page table to find a resident mapping. In our model, accessing a valid page that is absent from memory raises a **page fault**. A kernel handler may allocate a frame and initialise it or read from storage before retrying. The example distinguishes three outcomes. `absent` denotes a valid but nonresident page, `unmapped` a page outside the process’s mappings and `denied` an operation forbidden by a resident page’s permissions. Hardware may report several such cases through the same exception. We fix the mappings, use an unlimited TLB and report faults without handling them.

::: compute Check a permission even on a hit
```python
tables = {'A': {2: (6, 'r'), 3: None}, 'B': {2: (1, 'rw')}}
tlb = {}

def access(proc, addr, mode):
    if mode not in ('r', 'w'):
        raise ValueError('Specify r for read or w for write')
    q, offset = divmod(addr, 16)
    key = (proc, q)
    status = 'hit' if key in tlb else 'walk'
    if key not in tlb:
        if q not in tables[proc]:
            return 'unmapped'
        if tables[proc][q] is None:
            return 'absent'
        tlb[key] = tables[proc][q]
    frame, modes = tlb[key]
    if mode not in modes:
        return 'denied'
    return status, 16*frame + offset

for p, a in [('A', 37), ('A', 38), ('B', 37), ('A', 48)]:
    print(p, a, access(p, a, 'r'))
assert access('A', 37, 'w') == 'denied'
assert access('B', 48, 'r') == 'unmapped'
```
```output
A 37 ('walk', 101)
A 38 ('hit', 102)
B 37 ('walk', 21)
A 48 absent
```
The first read walks the table and succeeds. Byte 38 uses the cached mapping. B’s request has a different key. Only A’s request for page 3 needs a nonresident page.
:::

## When an old translation expires {#change}

Tagging cached entries by address space avoids accidental use of another process’s mapping. An alternative is to discard relevant entries on a switch. Neither alone handles changing A’s own mapping. Before reusing a frame for another purpose the kernel must ensure stale translations cannot still access it, including on other cores. For the model, delete the key whenever its page entry changes.

## Exercises {#exercises}

:::: exercise Count address bits {#ex-4-1} ★
A 32-bit byte address uses 4096-byte pages. How many bits select the offset and page?
::: solution
$4096=2^{12}$ gives 12 offset bits and $32-12=20$ page bits. There are $2^{20}$ possible virtual pages.
```check
same(2**32//4096,2**20)
```
:::
::::

:::: exercise Cross a boundary {#ex-4-2} ★★
A reads bytes 47 and 48 in order. Does the translation for 47 cover 48?
::: solution
47 ends page 2 at physical byte $6\cdot16+15=111$. Byte 48 starts page 3, currently absent. Its future physical location is unknown.
```check
same((47//16,48//16),(2,3))
```
:::
::::

:::: exercise Change a permission {#ex-4-3} ★★★
B’s page 2 becomes read-only after the trace. Predict a write with and without invalidation in this model.
::: solution nocheck
Updating the table alone leaves `rw` cached, so the model incorrectly permits the write. Remove `('B', 2)` as part of the update and the next walk retrieves the new rights and denies it.
:::
::::

## Check yourself {#quiz}

```quiz
? Which field must stay unchanged in every translation?
- [x] Offset
- [ ] Virtual page number
- [ ] Whole address
> A frame and its page have equal size.

? What can a TLB miss lead to?
- [ ] Mandatory process termination
- [x] A successful page walk
- [ ] Mandatory disk reads
> The translation may already be in the page table.

? Which pair names an entry in this TLB?
- [ ] Frame and byte value
- [ ] Mode and time
- [x] Process and virtual page
> The same virtual page can have different meanings across processes.
```
