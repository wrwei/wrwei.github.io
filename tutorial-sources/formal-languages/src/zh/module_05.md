---
title: 下推自动机与尚未完成的匹配
lead: 识别以标记为中心的回文串，再将文法变为机器，用栈记录还需要匹配的内容。
part: 2
minutes: 55
needs: 栈、非确定性与上下文无关文法
goals:
  - 从状态、未读输入与栈跟踪计算
  - 识别由标记分隔的一个字及其反转
  - 用栈模拟最左推导
---

## 用标记分开两项工作 {#memory}

**下推自动机**（PDA）由有限控制器和一个高度无上限的栈组成，栈使用有限的符号集。一次迁移查看状态和栈顶符号，可以读一个输入符号，也可以不读，然后改变状态并把栈顶替换成有限长的串。这里约定读完全部输入且栈为空就接受。计算可以是非确定的，只要有一条有限的成功运行即可。

对 $\{w\#w^R:w\in\{a,b\}^*\}$，初始栈中只有栈底标记 Z。将 `#` 前的每个字母压栈。在标记处从存储阶段切到匹配阶段。之后每读一个符号就弹出一个相同字母。匹配阶段若露出 Z，可通过空迁移将它移除。若移除过早，剩余输入就无法继续处理。

## 倒着读出保存的字 {#invariant}

读 `ab#ba` 时，从栈底往上写出 Z 以上的内容，依次为 `a`、`ab`、`ab`、`a` 和空字。匹配 $k$ 次后，弹出的符号序列必为 $w$ 最后 $k$ 个字母的逆序。这个不变式源于后进先出，既证明不匹配时应拒绝，也解释为什么只比较数量不够。

::: compute 同时检验顺序与标记
```python
from itertools import product
def accepts(word):
    stack, matching = [], False
    for c in word:
        if c == '#' and not matching:
            matching = True
        elif c not in 'ab':
            return False
        elif not matching:
            stack.append(c)
        elif not stack or stack.pop() != c:
            return False
    return matching and not stack
for word in ['#', 'ab#ba', 'ab#ab', 'a##a', 'aa']:
    print(word, accepts(word))
for n in range(7):
    for chars in product('ab#',repeat=n):
        w = ''.join(chars)
        u, sep, v = w.partition('#')
        assert accepts(w) == (bool(sep) and v == u[::-1])
```
```output
# True
ab#ba True
ab#ab False
a##a False
aa False
```
:::

程序用空 Python 列表表示露出栈底，并在结尾检查是否接受。去掉语言中的标记后得到偶数长度回文串 $ww^R$。非确定性自动机可以通过空迁移猜测切换位置。某次猜测失败时，另一次仍可能成功。

## 预测符号栈 {#grammar}

模拟文法时，初始栈中只有开始非终结符。把栈顶写在左边。遇到非终结符，用空迁移将它替换成任意一条相应产生式的右部。终结符必须与下一个输入符号匹配，消耗该输入并弹栈。若程序逐个压入符号，就先压最右边的。

每一步中，已读前缀和栈内容拼起来恰好是最左推导能得到的句型。展开栈顶对应使用下一条产生式，匹配终结符只会移动分界。因此每次成功计算都给出一个推导。反过来，任意一棵分析树都给出一个最左推导。按这个推导展开，栈顶一出现终结符就匹配，可以为推导出的字构造成功运行。不过，无限制的深度优先模拟在左递归规则上可能陷入循环。

## 练习 {#exercises}

:::: exercise 最大高度 {#ex-5-1} ★
读取 `abba#abba` 时，计入 Z 的最大栈高是多少？
::: solution
标记之前存了四个字母，计入 Z 就是五个。此后只需弹栈。
```check
same(len('abba')+1,5)
```
:::
::::

:::: exercise 压栈顺序 {#ex-5-2} ★★
对 $S\to aSb$ 或 $\varepsilon$，说明读取 `aabb` 时的第一次展开与匹配。
::: solution nocheck
将 S 替换成 `aSb`，a 在栈顶。匹配 a 后栈中剩 `Sb`，输入剩 `abb`。下一次展开会在 `Sbb` 之上再放一个 a。
:::
::::

:::: exercise 有解却可能循环 {#ex-5-3} ★★★
给出能生成 `a` 的文法，使总是先尝试第一条规则的程序可能不读任何输入就无限循环。
::: solution nocheck
第一条用 $S\to Sa$，第二条用 $S\to a$。反复展开 S 使待匹配后缀无限增长。一开始选第二条就可以匹配 `a`，清空栈并接受输入。
:::
::::

## 自测 {#quiz}

```quiz
? 带标记的机器接受哪个输入？
- [ ] `ab#ba#`
- [ ] `a#aab`
- [x] `ba#ab`
> 一个字与其反转之间恰有一个标记。

? 能接受输入的运行必须读完哪些内容？
- [x] 全部输入
- [ ] 只有标记
- [ ] 只读一个真前缀
> 栈空但还有输入就不能接受。

? 哪种迁移可以展开非终结符？
- [ ] 弹出匹配的终结符
- [x] 应用产生式的空迁移
- [ ] 同时读两个符号
> 展开改变预期的串，输入位置不动。
```
