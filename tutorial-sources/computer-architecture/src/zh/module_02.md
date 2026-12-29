---
title: 从指令字节到循环执行
part: 1
minutes: 45
needs: 模块 1 和十六进制记法
lead: 用四字节的程序从 3 倒数到 0，为什么会执行八条指令？动手构造一台能解释每一步的机器。
goals:
  - 规定处理器的可见状态
  - 解码字段并跟踪条件分支
  - 用循环不变量推导动态指令数
---

## 多种实现共用的接口 {#contract}

**指令集体系结构**（ISA）规定软件能观察哪些状态，以及每条指令如何改变状态。两款处理器可以用不同电路和时序实现同一 ISA。教学机有四位程序计数器 PC、八位累加器 A、十六字节数据区、独立的十六字节程序区和停机标志。PC 指向下一条指令。所有算术都按目标位宽回绕。

## 取指、译码与执行 {#decode}

取出 program[PC] 并给 PC 加一。将字节拆成两个四位字段，又称半字节。高四位选择操作，低四位给出操作数 $k$。多路选择器可以决定把哪个结果写入 A。另一个选择器把递增后的计数或分支目标送到 PC。

| 高四位 | PC 加一之后的操作 |
| --- | --- |
| 0 | 停机 |
| 1 | 将立即数 $k$ 写入 A |
| 2 | 把数据区第 $k$ 号字节加到 A |
| 3 | A 减一 |
| 4 | 若 A 非零则将 PC 置为 $k$ |
| 5 | 将 A 写入数据区第 $k$ 号字节 |

停机和减一指令忽略低四位。操作码 6 至 15 无效。解释器启动时把 PC、A 和数据区清零，并用零填充程序区中未使用的字节。

::: example 分支跳到哪里？ nocheck
在地址 2 取出十六进制 `41`，先将 PC 推进到 3。若 A 的值为 2，再把 1 写入 PC，回到地址 1 的减一指令。若 A 为 0，保留递增后的值，下一次从地址 3 取指。
:::

## 统计执行过的指令 {#trace}

::: compute 跟踪倒计时
```python
def run(code, limit):
    if len(code) > 16 or any(not isinstance(b, int) or not 0 <= b < 256 for b in code):
        raise ValueError("Expected at most 16 unsigned bytes")
    program = list(code) + [0] * (16 - len(code))
    data = [0] * 16
    pc = acc = 0
    visits = []
    for _ in range(limit):
        visits.append(pc)
        op, k = divmod(program[pc], 16)
        pc = (pc + 1) % 16
        if op == 0:
            return visits, data
        elif op == 1:
            acc = k
        elif op == 2:
            acc = (acc + data[k]) % 256
        elif op == 3:
            acc = (acc - 1) % 256
        elif op == 4:
            if acc:
                pc = k
        elif op == 5:
            data[k] = acc
        else:
            raise ValueError(op)
    raise TimeoutError

for count in [1, 3]:
    trace, _ = run([16+count, 0x30, 0x41, 0], 10)
    assert trace == [0] + [1, 2]*count + [3]
    print(trace)
assert run([0x1E, 0x52, 0], 3)[1][2] == 14
assert len(run([0x10, 0x30, 0x41, 0], 514)[0]) == 514
```
```output
[0, 1, 2, 3]
[0, 1, 2, 1, 2, 1, 2, 3]
```
初值 $1\le n\le15$ 时，直到变成零为止，第 $j$ 次减一后 A 等于 $n-j$。每次减一都配一条分支，包括最后一次。算上初始化与停机，共执行 $2n+2$ 条指令。若最后一条允许执行的指令恰好是停机指令，程序仍能正常结束。超时只说明用完预算仍未停机，无法据此断定程序进入了无限循环。
:::

## 练习 {#exercises}

:::: exercise 找出操作数 {#ex-2-1} ★
若 A 为 250 且 data[15] 为 9，`0x2F` 有什么效果？
::: solution
操作码 2 读取第 15 号字节。和 259 回绕为 3。若误把地址拿去相加则会得到 9。
```check
same((250+9)%256,3)
```
:::
::::

:::: exercise 留下结果 {#ex-2-2} ★★
写出把 14 存入第 2 号字节后停机的指令序列。
::: solution nocheck
十六进制指令序列 `1E 52 00` 先把 14 装入 A，再把 A 的值存入数据区第 2 号字节，最后停机。检查 `run` 的第二个返回值。
:::
::::

:::: exercise 从零开始 {#ex-2-3} ★★★
把倒计时的首条指令改为 `0x10`。它会停机吗？
::: solution
先减一再判断。零变成 255，接着递减，共减 256 次。预算至少要有 514 条指令，才能包含最后的分支和停机。
```check
same(2*256+2,514)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪部分选择操作？
- [ ] 低四位
- [ ] 当前 PC
- [x] 高四位
> 操作码位于高四位。

? 从地址 15 取指后，顺序执行时 PC 是多少？
- [ ] 15
- [x] 0
- [ ] 16
> 四位加一发生回绕。

? 在此循环中，初值改变会影响什么？
- [x] 分支的执行次数
- [ ] 程序长度
- [ ] 寄存器宽度
> 同一条指令可以多次执行。
```
