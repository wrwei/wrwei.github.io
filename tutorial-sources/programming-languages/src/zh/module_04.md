---
title: 闭包与词法作用域
part: 2
minutes: 55
needs: 模块 2–3 及 Python 字典
lead: 一次调用返回了一个函数。为了让这个函数中的变量在调用结束后仍能指向原来的值，需要保留哪些绑定？
goals:
  - 用有限映射表示绑定环境
  - 用闭包为嵌套函数求值
  - 区分定义处的作用域与调用处的查找
---

## 不必反复复制函数体 {#environment}

代换可以直接实现，却需要复制语法结构。**环境** $\rho$ 记录如何解释自由名字。用 $\rho[x\mapsto v]$ 表示一份新映射，除了 $x$ 现在指向 $v$，其他绑定保持不变。旧环境仍然保留。**闭包**把一个参数、一个函数体和定义处的环境打包保存。

若 $e$ 在 $\rho$ 中求值得到 $v$，写作 $\rho\vdash e\Downarrow v$。这种**大步**判断将起点和终点联系起来。变量返回其绑定值，λ 抽象返回闭包。对于 $f\,a$，先在 $\rho$ 中把 $f$ 求值为闭包 $(x,b,\sigma)$，再在 $\rho$ 中把 $a$ 求值为 $u$。最后在 $\sigma[x\mapsto u]$ 中求 $b$ 的值。注意 $\sigma$ 究竟在哪里取代了 $\rho$。

## 两个不同的 x 绑定 {#trace}

用 `let x = a in b` 简写 $(\lambda x.b)\,a$。先定义 $x=10$，再定义 $f=\lambda y.x+y$，然后定义新的 $x=100$。现在计算 $f\,x$。调用处的实参为 100。按**词法作用域**，$f$ 内的 $x$ 指向 10，得到 110。若改在调用者的环境中查找函数体内的名字，这次调用就采用了**动态作用域**，得到 200。

::: compute 只切换函数体的环境
```python
def run(e, env, lexical):
    if type(e) is int:
        return e
    if isinstance(e, str):
        return env[e]
    tag, a, b = e
    if tag == "lam":
        return a, b, env
    x = run(a, env, lexical)
    y = run(b, env, lexical)
    if tag == "add":
        return x + y
    assert tag == "call"
    param, body, saved = x
    base = saved if lexical else env
    return run(body, {**base, param: y}, lexical)

for lexical in (True, False):
    f = run(("lam", "y", ("add", "x", "y")), {"x": 10}, lexical)
    caller = {"x": 100, "f": f}
    print(lexical, run(("call", "f", "x"), caller, lexical))
    assert caller["x"] == 100
```
```output
True 110
False 200
```
脚本假设调用对象是函数、加法操作数是整数，表达式结构合法。字典展开会构造新映射。若直接修改已保存的字典，本应稳定的绑定就可能悄然发生变化。
:::

## 需要带走多少内容？ {#keep}

对于 $\lambda y.x+y$，保存整个环境可以得到正确结果，却可能让无关数据无法释放。只保存 $FV(\lambda y.x+y)=\{x\}$ 中各个名字的绑定即可。函数体求值时只会查找参数或捕获的 $x$。若有嵌套的 λ 抽象，即使外层调用只是返回另一个闭包，也要计入内层函数体将来会用到的名字。

若变量可变，语言可能要求捕获共享的存储位置。这里的论证假设绑定不可变、运算无副作用。单凭没有大步求值结果无法区分查找失败和不终止。模块 3 的小步语义能帮助诊断两者的区别。

## 练习 {#exercises}

:::: exercise 改变实参 {#ex-4-1} ★
把最后一次调用的实参 `"x"` 改成 1，预测两种结果。
::: solution
定义处有 $x=10$，词法作用域下得到 11。调用处有 $x=100$，动态作用域下得到 101。
```check
same([10+1,100+1],[11,101])
```
:::
::::

:::: exercise 第二层函数 {#ex-4-2} ★★
创建 $\lambda x.\lambda y.x+z$ 时必须捕获什么？以 4 为实参调用后返回的函数又捕获什么？
::: solution nocheck
创建时只有 $z$ 是自由变量。返回的 λ 抽象需要原来的 $z$ 和新的 $x=4$。未用到的 $y$ 是自己的参数。
:::
::::

:::: exercise 区分两个保存的环境 {#ex-4-3} ★★★
分别把 $\lambda x.\lambda y.x+y$ 应用于 2 和 9，创建两个函数。设计测试，检测两个 $x$ 共用一个可变存储单元的错误实现。
::: solution nocheck
两个函数都建好后，依次用 0 调用第一个和第二个，预期为 2 和 9。若共用一个单元，第二次创建时会覆盖第一次的值，两次都得到 9。只在各自创建时测试会漏掉这个错误。
:::
::::

## 自测题 {#quiz}

```quiz
? 实参在哪里求值？
- [ ] 保存的环境
- [x] 调用者环境
- [ ] 空环境
> 只有函数体会切换到保存的环境。

? 这里的闭包保存什么？
- [ ] 只有结果
- [ ] 只有函数名
- [x] 参数、函数体和环境
> 调用时由环境提供自由名字的绑定。

? 在本模型中，`let` 是什么？
- [x] 函数应用的简写
- [ ] 对共享单元赋值
- [ ] 循环
> 应用 λ 抽象会引入新绑定。
```
