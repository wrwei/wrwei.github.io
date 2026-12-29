---
title: 项目：并行压紧帧并保持次序
part: 3
minutes: 75
needs: 队列、加锁规则与并行归约
lead: 相机会标记损坏的帧。即使排在后面的块先处理完，也要按原顺序保留可用帧。写入结果之前先算出每一块的目标区域。
goals:
  - 用排他前缀和推导互不相交的输出区间
  - 区分流水线中的并行工作与串行部分
  - 用独立的串行参照实现检验结果
---

## 保持用户能观察到的顺序 {#spec}

输入是由（帧编号，保留标志）组成的有限列表，标志取 0 或 1，块宽为正整数。块和输出位置都从零开始编号。按输入次序输出标志为真的编号，重复编号也要保留。这称为**稳定压紧**。在追加每个线程的局部结果时使用互斥锁，可以避免写入重叠，却可能让第二块排在第一块之前。规约要求的比互斥更多。

## 给每个保留项分配位置 {#scan}

将序列切成连续块，$c_i$ 表示第 $i$ 块中要保留的帧数。**排他前缀和** $s_i=\sum_{j<i}c_j$ 给出为前面所有块分配位置后的首个空位。计数 $[2,0,1,2]$ 对应起点 $[0,2,2,3]$，总长度为 5。若某块中的帧全部被舍弃，这一块就不占位置。第 $i$ 块分到区间 $[s_i,s_i+c_i)$，右端点恰是下一块的起点。块内保持原次序，连接这些区间就得到串行结果。

## 检验阶段间的交接 {#implement}

::: compute 收集已完成的任务结果，按输入位置放置
```python
from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import product

def compact(frames, width):
    if type(width) is not int or width < 1:
        raise ValueError('width')
    blocks = [frames[i:i+width] for i in range(0, len(frames), width)]
    counts = [sum(1 for _, flag in block if flag) for block in blocks]
    offsets, total = [], 0
    for n in counts:
        offsets.append(total)
        total += n
    result = [None] * total
    def filter_block(i):
        return i, [v for v,ok in blocks[i] if ok]
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(filter_block,i) for i in range(len(blocks))]
        for job in as_completed(jobs):
            i, part = job.result()
            start = offsets[i]
            if len(part) != counts[i]:
                raise ValueError('changed flags')
            result[start:start+len(part)] = part
    return result

sample = list(zip('ABCDDEFG', [1,1,0,0,1,0,1,1]))
print(compact(sample, 2))
assert compact([('D',1), ('E',0), ('D',1)], 2) == ['D','D']
for size in range(6):
    for flags in product([0,1], repeat=size):
        items = list(zip(range(size), flags))
        for width in (1,2,4):
            assert compact(items,width) == [i for i in range(size) if flags[i]]
print('small inputs passed')
```
```output
['A', 'B', 'D', 'F', 'G']
small inputs passed
```
协调者把每份结果写入预先分配的区间。工作线程读取保持不变的输入，各自返回私有列表。若已有多个任务完成，`as_completed` 可以按任意顺序交出这些任务。每份结果都带有块编号，因此收集顺序不会改变输出。若某个任务抛出异常，`job.result()` 会将异常传给协调者，协调者就不会返回只写了一部分的列表。这个设计不要求 Python 同时执行多个任务，也不保证加速。
:::

## 哪个阶段限制了速度？ {#analysis}

代码按顺序计数和复制，因此协调者仍做线性工作。设输入有 $n$ 帧。理想并行版本假定 $b$ 是二的幂，能整除 $n$，且 $1\le b\le n$。把输入等分成 $b$ 块，每块分给一个线程。先局部计数，再按[模块 6](module_06_ZH.html#schedule)构建求和树。从根向下传递起点零。左孩子继承起点，右孩子在此基础上加左子树计数。归纳可知每个叶结点恰好得到自己的排他前缀和。若直接写入互不相交的区间且访问为常数时间，跨度为 $O(n/b+\log b)$，工作量为 $O(n+b)$。这里忽略分配和通信代价。

假设协调者按 3、0、2、1 的顺序收集示例中各块的结果。列表展示每次写入后输出数组的内容。增加一个所有编号都相同且尾块较短的测试。让一个任务抛出异常，说明调用者怎样区分执行失败和执行成功但结果为空。

## 练习 {#exercises}

:::: exercise 读示例 {#ex-7-1} ★
处理第 3 块时（从零开始编号），协调者要写入哪些帧编号？分别写在哪里？
::: solution
第 3 块保留 F 和 G。此前保留三项，故写入位置 3、4。即使最先完成，位置也不变。
```check
same(sum([2,0,1]),3)
```
:::
::::

:::: exercise 加强测试 {#ex-7-2} ★★
为何除测试重复编号外，穷举时还用位置作编号？
::: solution nocheck
交换相同编号看不出区别。不同位置能暴露乱序，重复编号则能暴露错误的去重操作。
:::
::::

:::: exercise 阻止发布错误结果 {#ex-7-3} ★★★
某个线程返回列表前抛出异常。调用者能否看到部分结果？若改用共享输出缓冲区呢？
::: solution nocheck
这里 `job.result()` 抛出异常，局部结果不会返回。若缓冲区属于调用者，先前写入可能可见。可以私下构建，在全部成功后发布，或约定只有收到成功信号后才能读。
:::
::::

## 自测 {#quiz}

```quiz
? 哪种计数影响本块起点？
- [ ] 仅后面各块的保留数
- [x] 之前各块的保留数
- [ ] 仅本块舍弃数
> 只有前面的输出要占用本块之前的空间。

? Python 示例中由谁把结果写入最终的输出区间？
- [x] 协调者
- [ ] 所有线程同时写入
- [ ] 仅第一个线程
> 各线程返回私有结果。

? 右孩子在父结点起点上加什么？
- [ ] 右子树计数
- [ ] 总输入长度
- [x] 左子树计数
> 左子树的结果排在它之前。
```
