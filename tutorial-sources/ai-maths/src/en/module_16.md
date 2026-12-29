---
title: Convolution as a matrix, and its Fourier view
part: 7
minutes: 80
needs: Matrices and transposes, and complex numbers with Euler's formula
lead: Write a convolution as a matrix to see its shared weights and its backward pass, then watch it become multiplication in the Fourier domain.
goals:
  - Write a one-dimensional cross-correlation with a small kernel as a banded matrix, and count its parameters against a dense layer
  - Show that the backward pass multiplies by the transpose, which is the transposed convolution used for upsampling
  - Compute a four-point discrete Fourier transform, verify the convolution theorem for circular convolution, and say what keeping only the low frequencies does
---

## A sliding dot product is a matrix {#toeplitz}

A real, single-channel convolution layer without bias slides a kernel $w$ along its input and takes a dot product at each position: $y_i=\sum_u w_u\,x_{i+u}$. Strictly this is a cross-correlation; the convolution of signal processing flips the kernel first, and reversing the order of the learnable weights converts between the two conventions. The operation is linear in $x$, so it is a matrix product $y=Mx$. For the kernel $w=(1,0,-1)$ and an input of length 5, the three complete windows give
$$
M=\begin{bmatrix}1&0&-1&0&0\\0&1&0&-1&0\\0&0&1&0&-1\end{bmatrix}.
$$
Each row is the previous one shifted one place right, so $M$ is constant along its diagonals: a banded **Toeplitz** matrix. A dense layer from 5 inputs to 3 outputs has 15 weights; this one has 3, shared by every row. For a single-channel image of $n$ pixels and a $k\times k$ kernel, a dense layer from $n$ pixels to $n$ outputs has $n^2$ weights against the kernel's $k^2$. For the one-dimensional example, stride 2 keeps every second row starting with the first.

The backward pass follows from the matrix. If $y=Mx$ and the gradient $g=\partial\mathcal L/\partial y$ arrives from the layer above, then
$$
\frac{\partial\mathcal L}{\partial x}=M^{\mathsf T}g.
$$
Column $m$ of $M$ holds the weights with which $x_m$ entered each output, so $M^{\mathsf T}$ scatters each $g_i$ back through the kernel onto the inputs that its window read. Applying $M^{\mathsf T}$ is a **transposed convolution**. This transpose cannot recover the input in our example. The five input coordinates produce only three outputs, and adding a constant to every input leaves all three differences unchanged. Run forwards, it maps a short signal to a long one: the transpose of a stride-2 convolution roughly doubles the length. This is the learned upsampling of segmentation networks.

::: example An edge detector
For $x=(1,2,4,7,11)$ the outputs are $y=Mx=(-3,-5,-7)$: each is the difference of the inputs two places apart. A gradient $g=(1,1,1)$ from above gives $M^{\mathsf T}g=(1,1,0,-1,-1)$. The middle input entered one output with weight $+1$ and another with weight $-1$, so its gradient is zero.
```check
M = Matrix([[1, 0, -1, 0, 0], [0, 1, 0, -1, 0], [0, 0, 1, 0, -1]])
same(M*Matrix([1, 2, 4, 7, 11]), Matrix([-3, -5, -7]))
same(M.T*Matrix([1, 1, 1]), Matrix([1, 1, 0, -1, -1]))
```
:::

## Frequencies turn convolution into multiplication {#fourier}

Wrap the signal round, so that index $N$ is index 0 again. The **circular convolution** $(w\circledast x)_n=\sum_{m=0}^{N-1}w_m\,x_{(n-m)\bmod N}$ is then turned into something simple by the **discrete Fourier transform**
$$
X_k=\sum_{n=0}^{N-1}x_n\,e^{-2\pi\mathrm i\,kn/N},\qquad k=0,\dots,N-1,
$$
whose inverse is $x_n=\tfrac1N\sum_kX_k\,e^{2\pi\mathrm i\,kn/N}$.
The **convolution theorem** says that the transform of $w\circledast x$ is $W_kX_k$, one product per frequency. To see why, transform the convolution and substitute $n'=(n-m)\bmod N$. The exponential has period $N$ in $n$, so $e^{-2\pi\mathrm ikn/N}=e^{-2\pi\mathrm ikm/N}\,e^{-2\pi\mathrm ikn'/N}$, and $n'$ runs over $0,\dots,N-1$ as $n$ does. The double sum therefore splits into $W_k$ times $X_k$. This is where the wrap-around is needed: for an ordinary convolution of signals of lengths $N_w$ and $N_x$, first pad both with zeros to a length of at least $N_w+N_x-1$. Here the kernel is flipped, as in signal processing; for **circular** cross-correlation with a real kernel the transform is $\overline{W_k}X_k$. To recover the valid windows of the first section, pad the kernel to the input length, compute the circular correlation and keep only the windows that do not wrap. Each complex exponential $e^{2\pi\mathrm ikn/N}$ is an eigenvector of every circular convolution, with eigenvalue $W_k$.

So a kernel as wide as the whole signal costs one multiplication per frequency once the signals are transformed. For a power-of-two length the radix-2 fast Fourier transform computes a transform with about $\tfrac N2\log_2N$ complex multiplications instead of $N^2$. The **Fourier neural operator** builds its layers on this: a layer computes $\sigma\big(Wv+\mathcal F^{-1}(R\,\mathcal Fv)\big)$. The spectral part transforms its input $v$, multiplies the lowest $k_{\max}$ frequencies by learned weights $R$, sets the rest to zero and transforms back. Its output is a sampled trigonometric polynomial and can depend on every input point. A pointwise linear map $W$ is added and a nonlinearity $\sigma$ applied. For real outputs, keep conjugate frequency pairs and use conjugate weights on each pair, with real weights at any self-conjugate bins. The same learned weights can be reused on grids that resolve the retained modes.

::: example Four points
Take $N=4$, $x=(1,2,3,4)$ and $w=(1,1,0,0)$, so $(w\circledast x)_n=x_n+x_{n-1}$, which is $(5,3,5,7)$ with the wrap-around. With $e^{-2\pi\mathrm i/4}=-\mathrm i$, the transforms are $X=(10,-2+2\mathrm i,-2,-2-2\mathrm i)$ and $W=(2,1-\mathrm i,0,1+\mathrm i)$. Their products are $(20,4\mathrm i,0,-4\mathrm i)$, which is exactly the transform of $(5,3,5,7)$. The kernel has $W_2=0$: it removes the fastest oscillation $(1,-1,1,-1)$ completely, so it is a low-pass filter. The transforms also show a symmetry: for a real signal $X_{(-k)\bmod N}=\overline{X_k}$. Bins $k$ and $N-k$ form a positive and negative frequency pair for $0<k<N/2$. The slow modes sit at both ends of $0,\dots,N-1$, and for even $N$ the fastest is at $k=N/2$. Keeping the low frequencies keeps both ends.
```check
def dft(v):
    N = len(v)
    return [expand(sum(v[n]*exp(-2*pi*I*k*n/N) for n in range(N))) for k in range(N)]
x4, w4 = [1, 2, 3, 4], [1, 1, 0, 0]
y4 = [sum(w4[m]*x4[(n - m) % 4] for m in range(4)) for n in range(4)]
same(y4, [5, 3, 5, 7])
same(dft(x4), [10, -2 + 2*I, -2, -2 - 2*I])
same(dft(w4), [2, 1 - I, 0, 1 + I])
same([expand(a*b) for a, b in zip(dft(w4), dft(x4))], dft(y4))
same(dft(y4), [20, 4*I, 0, -4*I])
```
:::

::: compute Check the convolution theorem
Compute a circular convolution directly, then compare the transform of the result with the product of the transforms, frequency by frequency.
```python
import cmath

def dft(v):
    N = len(v)
    return [sum(v[n] * cmath.exp(-2j * cmath.pi * k * n / N) for n in range(N)) for k in range(N)]

def circular(w, x):
    N = len(x)
    return [sum(w[m] * x[(n - m) % N] for m in range(N)) for n in range(N)]

def show(z):
    return f"{round(z.real, 9) + 0:+.1f}{round(z.imag, 9) + 0:+.1f}i"

x, w = [1, 2, 3, 4, 0, 1, 0, 2], [0.5, 0.25, 0, 0, 0, 0, 0, 0.25]
y = circular(w, x)
print("w * x =", y)
for k, (a, b) in enumerate(zip(dft(y), [p * q for p, q in zip(dft(w), dft(x))])):
    print(f"k={k}: {show(a)} {show(b)}")
```
```output
w * x = [1.5, 2.0, 3.0, 2.75, 1.25, 0.5, 0.75, 1.25]
k=0: +13.0+0.0i +13.0+0.0i
k=1: +0.2-4.4i +0.2-4.4i
k=2: -1.0+1.5i -1.0+1.5i
k=3: +0.2+0.1i +0.2+0.1i
k=4: +0.0+0.0i +0.0+0.0i
k=5: +0.2-0.1i +0.2-0.1i
k=6: -1.0-1.5i -1.0-1.5i
k=7: +0.2+4.4i +0.2+4.4i
```
:::

## In the AI series {#ai}

[Module 3](../ai/module_03_EN.html#s2) of the AI series introduces convolution in "Cross-correlation or convolution", writes it as a Toeplitz matrix in "The convolution as a matrix", and derives the backward pass in "The backward pass, and the transposed convolution". [Its section on segmentation](../ai/module_03_EN.html#s12) uses the transposed convolution to upsample. [Module 5](../ai/module_05_EN.html#s10) builds the Fourier neural operator.

[Module 5 of the Control Theory series](../control/module_05_EN.html#bandwidth) uses the continuous form of this theorem. A stable linear time-invariant system's zero-state output is the convolution of its input with its impulse response, so its frequency response is the Fourier transform of the impulse response, and each sinusoid in the input is scaled and shifted on its own. A CPU package whose power switches between 50 W and 30 W every 30 s turns the square wave's harmonics of ±12.732, ±4.244 and ±2.546 W into temperature swings of ±2.0513, ±0.2643 and ±0.0965 K, for $k=1,3,5$. At high frequencies the power amplitudes decay as $1/k$ and the temperature amplitudes as $1/k^2$. Combining **all** the harmonics with their phase shifts recovers the steady periodic swing of ±2.2848 K from the time-domain solution.

## Exercises {#exercises}

:::: exercise A kernel and a stride {#ex-16-1} ★
Write the matrix of the kernel $(2,-1)$ on an input of length 4, first with stride 1 and then with stride 2.
::: solution
With stride 1 there are three windows: rows $(2,-1,0,0)$, $(0,2,-1,0)$ and $(0,0,2,-1)$. Stride 2 keeps the first and third rows.
```check
M1 = Matrix([[2, -1, 0, 0], [0, 2, -1, 0], [0, 0, 2, -1]])
xs = symbols('x0:4')
same(M1*Matrix(xs), Matrix([2*xs[i] - xs[i + 1] for i in range(3)]))
same(M1[::2, :], Matrix([[2, -1, 0, 0], [0, 0, 2, -1]]))
```
:::
::::

:::: exercise Scatter a gradient {#ex-16-2} ★★
For the matrix $M$ of the kernel $(1,0,-1)$ above, compute $M^{\mathsf T}g$ for $g=(1,0,2)$, and say which inputs receive gradient from which outputs.
::: solution
$M^{\mathsf T}g=1\cdot(1,0,-1,0,0)+2\cdot(0,0,1,0,-1)=(1,0,1,0,-2)$. Counting from 0, as the formulas do, output 0 sends its gradient to inputs 0 and 2, and output 2 to inputs 2 and 4; output 1 sends nothing, since $g_1=0$. Input 2 receives contributions from both, with weights $-1$ and $+1$, giving $-1+2=1$.
```check
M = Matrix([[1, 0, -1, 0, 0], [0, 1, 0, -1, 0], [0, 0, 1, 0, -1]])
same(M.T*Matrix([1, 0, 2]), Matrix([1, 0, 1, 0, -2]))
```
:::
::::

:::: exercise The cost of a wide kernel {#ex-16-3} ★★★
A complex circular convolution of length $N=1024$ uses a kernel as wide as the signal. Count the multiplications of the direct sum, taken as $N^2$, and of the route through the Fourier domain: two forward transforms and one inverse, each $\tfrac N2\log_2N$ complex multiplications, plus $N$ products. By what factor does the multiplication count fall in this model?
::: solution
Directly, $1024^2=1{,}048{,}576$. Through the Fourier domain, $3\times512\times10+1024=16{,}384$. The second route uses 1/64 as many complex multiplications. That saving factor grows like $N/\log_2N$.
```check
N = 1024
direct = N**2
fourier = 3*(N//2)*10 + N
same(direct, 1048576)
same(fourier, 16384)
same(Rational(direct, fourier), 64)
same(log(N, 2), 10)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can the bias-free convolution layer be written as a matrix product?
- [x] Each output is a fixed weighted sum of the inputs, so the layer is linear
- [ ] Its kernel is a square matrix
- [ ] It is computed with the Fourier transform
> Linearity in $x$ is all that is needed; at stride 1 the matrix is Toeplitz because the weights are shared.

? What does the backward pass of $y=Mx$ compute?
- [ ] $Mg$
- [x] $M^{\mathsf T}g$, a transposed convolution of the output gradient
- [ ] $M^{-1}g$
> Column $m$ of $M$ records how $x_m$ entered each output.

? What does a circular convolution become in the Fourier domain?
- [x] A multiplication at each frequency
- [ ] A sum over all frequencies
- [ ] A shift of the spectrum
> The transform of $w\circledast x$ is $W_kX_k$.
```
