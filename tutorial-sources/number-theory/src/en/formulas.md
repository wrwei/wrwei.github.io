---
title: Results and their hypotheses
lead: Use the conditions in these statements to decide which tool applies to your problem.
---

## Divisibility {#divisibility}

- [Division](module_01_EN.html#division). For $a\in\mathbb Z$ and $b>0$, choose $q=\lfloor a/b\rfloor$ and $r=a-bq$. Then $0\le r<b$.
- [Euclid's lemma](module_02_EN.html#lemma). For a prime $p$, $p\mid ab$ implies $p\mid a$ or $p\mid b$.
- [Prime exponents](module_03_EN.html#bounds). For positive $a,b$, take the smaller exponent of each prime for the gcd and the larger for the lcm. Their product equals $ab$.
- [Divisor functions](module_06_EN.html#sum). For $n=\prod p_i^{e_i}$ with distinct primes, $\tau(n)=\prod(e_i+1)$ and $\sigma(n)=\prod(p_i^{e_i+1}-1)/(p_i-1)$, where the product in the last formula runs over the fractions.

## Equations {#equations}

For $a,b>0$ integers put $d=\gcd(a,b)$.

- [Integer solutions](module_04_EN.html#family). If $d\mid c$, start from any solution $(x_0,y_0)$ of $ax+by=c$. All others are $x=x_0+(b/d)t$, $y=y_0-(a/d)t$ with integer $t$. For payments impose $x,y\ge0$.
- [Schedules](module_05_EN.html#crt). Two periods $a,b$ with offsets $r,s$ align exactly when $d\mid(s-r)$. Meetings repeat every $ab/d$ time units.
- [Rational approximation](module_07_EN.html#dirichlet). Given real $\alpha$ and positive integer $N$, some integers $p,q$ satisfy $1\le q\le N$ and $\lvert\alpha-p/q\rvert<1/(qN)$.
- [Primitive right triangles](module_08_EN.html#parameters). Use $(m^2-n^2,2mn,m^2+n^2)$ for positive coprime $m>n$ of opposite parity.
