---
title: Embeddings and conjugates
part: 2
minutes: 75
needs: Simple extensions, splitting fields and separability
lead: Can a field map send a positive real number to a nonreal number? Watch what happens when the real cube root of two moves to either of its nonreal conjugates.
goals:
  - Extend an embedding by choosing a root of a transformed polynomial
  - Count all embeddings of a finite extension in characteristic zero
  - Characterise normality by the images of embeddings
---

## The image of a generator {#embeddings}

A **field embedding** $\sigma:K\to\mathbb C$ preserves addition, multiplication and $1$. It is automatically injective. A nonzero element $a$ sent to zero would give $1=\sigma(aa^{-1})=0$. Applying this to differences rules out collisions. Every embedding fixes $\mathbb Q$, since it preserves sums of ones, negatives and quotients. For a specified base $F\subseteq K$, an **$F$-embedding** fixes each element of $F$.

Suppose $\alpha$ has minimal polynomial $m$ over $K$. Apply $\sigma$ to its coefficients to obtain $\sigma m\in\sigma(K)[t]$. An extension $\tau:K(\alpha)\to\mathbb C$ with $\tau|_K=\sigma$ must satisfy

$$
0=\tau(m(\alpha))=(\sigma m)(\tau(\alpha)).
$$

The equation limits the possible images. Remarkably it also suffices. When $\sigma$ is the inclusion, the choices for $\tau(\alpha)$ are all the roots of $m$, called the **conjugates of $\alpha$ over $K$**. This includes $\alpha$ itself.

::: theorem Extend one step
For every root $\beta$ of $\sigma m$ in $\mathbb C$ there is exactly one extension of $\sigma$ with $\tau(\alpha)=\beta$.
:::

::: proof
The only possible definition is $\tau(p(\alpha))=(\sigma p)(\beta)$, since $\tau$ must respect the coefficients and operations. Every element has that polynomial form. If $p(\alpha)=q(\alpha)$ then $p-q$ is a multiple of $m$. Applying $\sigma$ coefficientwise preserves polynomial multiplication, so $\sigma p-\sigma q$ is a multiple of $\sigma m$ and vanishes at $\beta$. Thus the image is independent of the polynomial representative.

Applying the coefficient map and then evaluating preserves sums, products and one. Constant polynomials show that this extends $\sigma$. The definition therefore gives the required embedding, and its forced values prove uniqueness.
:::

::: example A real field with nonreal images
For $\alpha=\sqrt[3]2$ and $\omega=(-1+i\sqrt3)/2$, send $\alpha$ to $\omega\alpha$. This embeds $\mathbb Q(\alpha)$ into $\mathbb C$. The element $1+\alpha+\alpha^2$ goes to $1+\omega\alpha+\omega^2\alpha^2$. Multiplying the latter by $\omega\alpha-1$ still gives one, because $(\omega\alpha)^3=2$. The image field is different from the original real field.
```check
w0=(-1+I*sqrt(3))/2
same(rem(expand((w0*t-1)*(1+w0*t+w0**2*t**2)),t**3-2,t),1)
```
:::

## Count the branches {#count}

If $m$ is irreducible over $K$, then $\sigma m$ is irreducible over $\sigma(K)$. A factorisation there could be pulled back by the inverse on the image field. In characteristic zero, Module 3 now gives exactly $\deg m$ distinct choices in the extension theorem.

::: theorem Count extensions of an embedding
If $L/K$ is finite, each embedding of $K$ into $\mathbb C$ extends to exactly $[L:K]$ embeddings of $L$ into $\mathbb C$.
:::

::: proof
Choose a finite $K$-basis of $L$. Adjoining its members one by one reaches $L$, since the resulting field contains all their $K$-linear combinations. Each step is algebraic. At a step of degree $d$, each current embedding has exactly $d$ extensions by the previous result. Distinct choices stay distinct on every larger field by restriction. The total count is the product of the step degrees, equal to $[L:K]$ by the tower law.
:::

## When do the images stay inside? {#normality}

For finite $L/F$, the following statements are equivalent.

1. $L/F$ is normal.
2. Every $F$-embedding $\sigma:L\to\mathbb C$ has image $L$.
3. $L$ is the splitting field over $F$ of some polynomial.

For $1\Rightarrow2$, the image of any element is a conjugate over $F$ and hence belongs to $L$ by normality. An injective $F$-linear map $L\to L$ is onto in finite dimension. For $2\Rightarrow1$, any conjugate of $a\in L$ can be reached by embedding $F(a)$ and extending to $L$. By statement 2 that conjugate is in $L$, so the minimal polynomial splits there.

For $1\Rightarrow3$, multiply the minimal polynomials of a finite basis. All roots of this product lie in $L$, and its roots include a basis generating $L$. For $3\Rightarrow2$, every $F$-embedding takes the finite set of roots to itself. Injectivity makes the induced map a permutation. Those roots generate $L$, so the image is $L$.

::: compute Track fourth roots exactly by their labels
Write $\theta=\sqrt[4]2>0$. Its possible images under a $\mathbb Q$-embedding are $i^k\theta$ for $k=0,1,2,3$, as Exercise 2 will establish. Squaring sends $\theta^2=\sqrt2$ to $(-1)^k\sqrt2$. Group the images by the restriction to $\mathbb Q(\sqrt2)$.
```python
images = ["theta", "i theta", "-theta", "-i theta"]
for sign in [1, -1]:
    group = [label for k, label in enumerate(images)
             if (-1)**k == sign]
    print(sign, group)
```
```output
1 ['theta', '-theta']
-1 ['i theta', '-i theta']
```
When $\sqrt2$ goes to $-\sqrt2$, the relation $t^2-\sqrt2$ changes to $t^2+\sqrt2$. Its roots are precisely the two nonreal choices in the output.
:::

::: widget name=fourth-root-branches
Choose the image of $\sqrt2$, then propose an image for $\theta$. Predict which pairs preserve $\theta^2=\sqrt2$ and how many valid pairs give automorphisms of the original real field. Each line in the tree represents a valid extension.
:::

For example, sending $\sqrt2$ to $-\sqrt2$ while fixing $\theta$ would give two different images for $\theta^2$. Moving $\theta$ to $i\theta$ repairs the equation, since $(i\theta)^2=-\sqrt2$. This extension is an embedding whose image contains a nonreal number. Only the two choices on the positive branch map $\mathbb Q(\theta)$ onto itself, as both $\theta$ and $-\theta$ generate that same field.

## Exercises {#exercises}

:::: exercise Two quadratic embeddings {#ex-4-1} ★
Find both images of $3+2\sqrt2$ under $\mathbb Q$-embeddings of $\mathbb Q(\sqrt2)$ and multiply them.
::: solution
The two choices for $\sqrt2$ are $\pm\sqrt2$. Thus the images are $3\pm2\sqrt2$ and their product is $9-8=1$.
```check
same((3+2*sqrt(2))*(3-2*sqrt(2)),1)
```
:::
::::

:::: exercise Four possible images {#ex-4-2} ★★
Show that $\theta=\sqrt[4]2$ has degree four over $\mathbb Q$ by first considering $\theta^2$. Which embeddings of $\mathbb Q(\theta)$ have real image?
::: solution nocheck
If $\theta=a+b\sqrt2$ for rational $a,b$, squaring gives $a^2+2b^2=0$ and $2ab=1$. The first forces both coefficients to vanish, contradicting the second. So $t^2-\sqrt2$ is irreducible over $\mathbb Q(\sqrt2)$, and the tower has degree four. Thus $t^4-2$ is minimal over $\mathbb Q$. The embeddings send $\theta$ to its four roots $\pm\theta,\pm i\theta$, and precisely the first pair yield real image fields.
:::
::::

:::: exercise A normal extension remains normal over an intermediate base {#ex-4-3} ★★★
If $L/F$ is finite normal and $F\subseteq K\subseteq L$, show $L/K$ is normal. Does the same argument show $K/F$ is normal?
::: solution nocheck
Every $K$-embedding of $L$ fixes $F$ and hence has image $L$, proving normality over $K$. For the other direction take the splitting field of $t^3-2$ over $\mathbb Q$ and its real cubic subfield from Module 3. The latter omits two conjugates, so is not normal.
:::
::::

## Check yourself {#quiz}

```quiz

? What polynomial must the image of $\alpha$ satisfy when extending $\sigma$?
- [ ] Always the unchanged $m$, regardless of its coefficients
- [x] $\sigma m$, with each coefficient mapped
- [ ] The derivative of $m$
> Applying a homomorphism to the relation also maps its coefficients.

? A finite extension in our setting has degree six. How many base-fixing embeddings into $\mathbb C$ does it have?
- [x] Six
- [ ] At most three
- [ ] Exactly one
> The distinct extensions at successive steps multiply to the full degree.

? Which property forces every base-fixing embedding to have the original field as image?
- [ ] Having a real root
- [ ] Being generated by a single element
- [x] Normality
> An embedding sends each element to a conjugate, and normality keeps every conjugate inside.
```
