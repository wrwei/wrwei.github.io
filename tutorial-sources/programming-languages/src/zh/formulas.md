---
title: 求值与类型规则
lead: 使用横线下的结论之前，先检查规则的前提。
---

## 名字与值 {#names}

$FV(x)=\{x\}$，$FV(\lambda x.b)=FV(b)\setminus\{x\}$，$FV(f\,a)=FV(f)\cup FV(a)$。整数字面量的自由变量集为空。在 $b[x:=v]$ 中只替换自由出现，若某个绑定结构会捕获传入名字，就先改名。

按值调用先算出实参的值 $v$，再把 $(\lambda x.b)\,v$ 归约为 $b[x:=v]$。按名调用直接代入实参表达式。按值调用、词法作用域下的闭包求值规则如下。

$$

\frac{\rho\vdash f\Downarrow(x,b,\sigma)\qquad\rho\vdash a\Downarrow u\qquad\sigma[x\mapsto u]\vdash b\Downarrow v}

{\rho\vdash f\,a\Downarrow v}.

$$

## 重建类型 {#types}

| 表达式 | 在 $\Gamma$ 下所需的类型 | 结果 |
| --- | --- | --- |
| 整数字面量 $n$ | 无 | $\mathrm{Int}$ |
| $x$ | 存在 $x$ 的条目 | $\Gamma(x)$ |
| $a+b$ | $a,b:\mathrm{Int}$ | $\mathrm{Int}$ |
| $\lambda x:A.b$ | $\Gamma[x\mapsto A]\vdash b:B$ | $A\to B$ |
| $f\,a$ | $f:A\to B,\;a:A$ | $B$ |
| $(a,b)$ | $a:A,\;b:B$ | $A\times B$ |
| $\mathrm{fst}\ p$ | $p:A\times B$ | $A$ |
| $\mathrm{snd}\ p$ | $p:A\times B$ | $B$ |

## 在下一步使用安全性 {#safety}

若闭项 $e$ 的类型为 $T$，进展性保证它要么是值，要么还能归约一步。若 $e\to e'$，保持性给出 $\varnothing\vdash e':T$。对有限执行中的每一步反复应用保持性，最后对所得的项应用进展性。参见[模块 6](module_06_ZH.html#preservation)。
