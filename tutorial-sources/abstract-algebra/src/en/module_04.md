---
title: Homomorphisms and quotient groups
part: 2
minutes: 75
needs: Cosets and the membership test in Module 3
lead: A clock display keeps only the remainder after division by four. Determine precisely which information it forgets and why the display can still add.
goals:
  - Check whether a map preserves the group operation
  - Identify the kernel and explain why its cosets are the nonempty fibres
  - Construct a quotient group and prove the first isomorphism theorem for groups
---

## What does the display preserve? {#maps}

A device stores a counter modulo twelve but displays only its remainder modulo four. Suppose the counter reads $11$ internally and advances by $6$. It ends at $5$, so the display shows $1$. You could have worked on the display alone by adding $3+2$ modulo four. Is this a coincidence?

::: definition Homomorphism
A **group homomorphism** $f:G\to K$ satisfies $f(ab)=f(a)f(b)$ for all $a,b\in G$. The product on the right uses the operation in $K$. A bijective homomorphism is an **isomorphism**. We write $G\cong K$ when one exists.
:::

::: example A map on residue classes
Write $[t]_m$ for the class of the integer $t$ modulo $m$. The rule $f([t]_{12})=[t]_4$ is independent of the chosen representative because any two differ by a multiple of $12$, hence by a multiple of $4$. It preserves addition since both $f([u+v]_{12})$ and $f([u]_{12})+f([v]_{12})$ give $[u+v]_4$.

Try the same rule with modulus five. Then $0$ and $12$ represent one input but would give outputs $0$ and $2$. Choosing the least nonnegative representative would define a function, but adding $11$ and $1$ shows that this function fails to preserve addition.
```check
holds(all(((i+j)%12)%4==(i%4+j%4)%4 for i in range(12) for j in range(12)))
same(12%5,2)
holds(((11+1)%12)%5 != (11%5+1)%5)
```
:::

## Lost information and the kernel {#kernel}

A homomorphism sends the identity to the identity. Indeed $f(e)=f(e)f(e)$, so cancellation gives $f(e)=e_K$. Also $f(a)f(a^{-1})=f(e)=e_K$, proving $f(a^{-1})=f(a)^{-1}$.

The **kernel** $N=\ker f$ consists of the inputs sent to $e_K$. The **image** $\operatorname{im} f$ consists of all outputs that actually occur. Both are subgroups of their respective groups. For the kernel, $f(ab^{-1})=e_Ke_K^{-1}=e_K$ when $a,b\in N$. For the image, $f(a)f(b)^{-1}=f(ab^{-1})$ supplies the required preimage. Both contain the appropriate identity.

A **fibre** is the set of inputs giving a specified output. For an output $f(a)$,

$$
\begin{aligned}
f(a)=f(b)&\iff f(a^{-1}b)=e_K\\
&\iff a^{-1}b\in N\\
&\iff b\in aN.
\end{aligned}
$$

The display's kernel is $\{0,4,8\}$. Its fibres are exactly the four rows in [Module 3](module_03_EN.html#cosets). In general, $f$ is injective exactly when its kernel contains only $e$.

## Multiplying whole cosets {#quotient}

A subgroup $N$ is **normal**, written $N\trianglelefteq G$, if $gNg^{-1}=N$ for every $g\in G$. Equivalently $gN=Ng$. Suppose $N$ is the kernel of $f$. It is normal because $f(gng^{-1})=f(g)e_Kf(g)^{-1}=e_K$ for $n\in N$. This gives inclusion in $N$, and applying the same argument to $g^{-1}$ gives the reverse inclusion.

For normal $N$, the **quotient group** $G/N$ consists of the cosets with product $(aN)(bN)=abN$. To justify the rule, choose alternative representatives $an$ and $bm$ with $n,m\in N$. Their product is

$$
(an)(bm)=ab(b^{-1}nb)m.
$$

Normality puts $b^{-1}nb$ inside $N$. Hence the product still belongs to $abN$. Associativity descends from $G$, the identity is $N$ and the inverse of $aN$ is $a^{-1}N$.

Conversely, suppose the rule $(aN)(bN)=abN$ is independent of representatives. For $n\in N$ and $g\in G$ we may represent $N$ by $n$ or $e$, so $ngN=gN$. By the coset test $g^{-1}ng\in N$. This holds for all $g$, including their inverses, and gives normality. Thus we have found the precise condition needed to multiply cosets by this rule.

::: theorem First isomorphism theorem for groups
For every group homomorphism $f:G\to K$, the map $a\ker f\mapsto f(a)$ gives an isomorphism $G/\ker f\cong\operatorname{im} f$.
:::

::: proof
The fibre calculation shows that two representatives give the same output exactly when they represent the same coset. The map is therefore well defined and injective. Every output in the image has a representative, and $f(ab)=f(a)f(b)$ proves preservation of products. Surjectivity onto all of $K$ was never required.
:::

::: compute Which displays work?
Test every pair of readings for each candidate display size. A single disagreement rules out that size.
```python
def preserves(m):
    return all(((a + b) % 12) % m == (a % m + b % m) % m
               for a in range(12) for b in range(12))

print([m for m in range(1, 13) if preserves(m)])
for out in range(4):
    print(out, [a for a in range(12) if a % 4 == out])
```
```output
[1, 2, 3, 4, 6, 12]
0 [0, 4, 8]
1 [1, 5, 9]
2 [2, 6, 10]
3 [3, 7, 11]
```
The successful moduli divide twelve. The first worked example explains why every divisor works. The pair $11,1$ rules out all the other positive moduli in one go.
:::

## Exercises {#exercises}

:::: exercise A kernel with a different image {#ex-4-1} ★
For the additive map $f([x]_8)=[2x]_8$, find the kernel, image and quotient size.
::: solution
Multiplication by two preserves sums. We need $8$ to divide $2x$, so $x$ is a multiple of four. The kernel is $\{0,4\}$ and the image is $\{0,2,4,6\}$. There are $8/2=4$ cosets, agreeing with the image size.
```check
same([i for i in range(8) if 2*i%8==0],[0,4])
same_set({2*i%8 for i in range(8)},{0,2,4,6})
```
:::
::::

:::: exercise A product that depends on a choice {#ex-4-2} ★★
For $H=\{e,s\}$ in the triangle group, try multiplying $H$ by $rH$ using representatives $e,r$ and then $s,r$. Why does the rule fail?
::: solution
Both $e$ and $s$ represent $H$. The first product gives $rH$ and the second gives $srH$. All elements in the first coset send $0$ to $1$, whereas all elements in the second send it to $2$. The proposed operation gives two outputs for the same input pair.
```check
def mul(p,q): return tuple(p[j] for j in q)
rr,ss,ee=(1,2,0),(0,2,1),(0,1,2)
same({mul(rr,h)[0] for h in (ee,ss)},{1})
same({mul(mul(ss,rr),h)[0] for h in (ee,ss)},{2})
```
:::
::::

:::: exercise Recover a residue map {#ex-4-3} ★★★
Can a homomorphism from $\Z/12\Z$ to $\Z/8\Z$ send $[1]$ to $[3]$? What if its image of $[1]$ is $[2]$?
::: solution
Twelve copies of $[1]$ sum to zero. Twelve copies of $[3]_8$ give $[36]_8=[4]_8$, so that choice is impossible. Twelve copies of $[2]_8$ do give zero. The map $[x]_{12}\mapsto[2x]_8$ works because changing $x$ by twelve changes $2x$ by a multiple of eight, and doubling preserves addition.
```check
same(12*3%8,4)
same(12*2%8,0)
holds(all((2*((i+j)%12))%8==(2*i+2*j)%8 for i in range(12) for j in range(12)))
```
:::
::::

## Check yourself {#quiz}

```quiz

? What is $f(e_G)$ for a group homomorphism?
- [ ] Any element of the image
- [x] $e_K$
- [ ] It depends on whether $f$ is onto
> Apply $f$ to $e_Ge_G=e_G$ and cancel a factor.

? Which hypothesis makes multiplication of left cosets well defined?
- [ ] $G$ is finite
- [ ] $N$ has order two
- [x] $N$ is normal
> Conjugating an element of $N$ by any group element then keeps it in $N$.

? A homomorphism from a group of order 18 has a kernel of order 3. How large is its image?
- [x] $6$
- [ ] $15$
- [ ] $18$
> Each nonempty fibre is a coset of size three, so there are six distinct outputs.
```
