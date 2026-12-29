---
title: 求值与类型规则
lead: 使用横线下的结论之前，先检查规则的前提。
---

## 名字与值 {#names}

$FV(x)=\{x\}$，$FV(\lambda x.b)=FV(b)\setminus\{x\}$，$FV(f\,a)=FV(f)\cup FV(a)$。整数字面量不贡献名字。在 $b[x:=v]$ 中只替换自由出现，若某个绑定结构会捕获传入名字，就先改名。

按值调用先算出实参的值，再把 $(\lambda x.b)\,v$ 归约为 $b[x:=v]$。按名调用直接代入实参表达式。按值调用、词法作用域下的闭包求值规则如下。

$$

\frac{\rho\vdash f\Downarrow(x,b,\sigma)\qquad\rho\vdash a\Downarrow u\qquad\sigma[x\mapsto u]\vdash b\Downarrow v}

{\rho\vdash f\,a\Downarrow v}.

$$

## 重建类型 {#types}

| 表达式 | 在 $\Gamma$ 下所需的类型 | 结果 |
| --- | --- | --- |
| $x$ | 存在 $x$ 的条目 | $\Gamma(x)$ |
| $a+b$ | $a,b:\mathrm{Int}$ | $\mathrm{Int}$ |
| $\lambda x:A.b$ | $\Gamma[x\mapsto A]\vdash b:B$ | $A\to B$ |
| $f\,a$ | $f:A\to B,\;a:A$ | $B$ |
| $(a,b)$ | $a:A,\;b:B$ | $A\times B$ |
| $\mathrm{fst}\ p$ | $p:A\times B$ | $A$ |
| $\mathrm{snd}\ p$ | $p:A\times B$ | $B$ |

## 在下一步使用安全性 {#safety}

对类型为 $T$ 且类型正确的闭项 $e$，进展性保证它是值或能迈步。若 $e\to e'$，保持性给出 $\varnothing\vdash e':T$。对有限运行反复使用这个蕴含，再于终点使用进展性。参见[模块 6](module_06_ZH.html#preservation)。
