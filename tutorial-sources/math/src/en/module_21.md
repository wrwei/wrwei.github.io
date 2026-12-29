## Probability begins with an experiment and a model {#start}

A classifier flags 90% of the records it ought to find. You pick a flagged record at random. Is there a 90% chance that it belongs to the class you wanted? We will build a model in which that chance is only $2/13$, using the same 900 correct flags in both calculations. The difference is entirely in the denominator.

**Before you start**

Recall the meanings of union, intersection and complement from [Module 03](module_03_EN.html#s1). In [Module 05](module_05_EN.html#s1) we calculated probabilities by counting equally likely outcomes. Here we make that choice explicit and also work with unequal weights. The examples use invented rates. The labs use the Python standard library, exact fractions and a seeded generator.

## Sample spaces, events and probability axioms {#s1}

An experiment produces one **outcome** $\omega$ in a **sample space** $\Omega$. An **event** $A$ is a set of outcomes in the collection $\mathcal F$ specified by the model. It happens when $\omega\in A$. A probability model $(\Omega,\mathcal F,P)$ specifies the sample space, the collection of events and the probability of each event. In a finite model we can take $\mathcal F$ to be all subsets of $\Omega$. In general $\mathcal F$ must be a **sigma-algebra**. It contains $\Omega$ and is closed under complements and countable unions. This ensures that questions we build from events by these operations are still events.

The first two axioms say that $P(A)\ge0$ and $P(\Omega)=1$. The third, **countable additivity**, says that for pairwise disjoint events $A_1,A_2,\ldots$,

$$P\left(\bigcup_{i=1}^{\infty} A_i\right)=\sum_{i=1}^{\infty}P(A_i).$$

Apply this first to $\Omega,\varnothing,\varnothing,\ldots$. The left side is 1, and the first summand on the right is already 1. Nonnegativity forces $P(\varnothing)=0$. Now we can pad any finite disjoint list with empty events to get finite additivity. In particular, $A$ and $A^c$ partition the whole space, so $P(A^c)=1-P(A)$. As the complement has nonnegative probability, $P(A)\le1$.

In a finite space, assign a mass $p_\omega\ge0$ to each outcome so that $\sum_{\omega\in\Omega}p_\omega=1$. Set $P(A)=\sum_{\omega\in A}p_\omega$. Each outcome enters a disjoint union at most once, so the axioms hold. To convert nonnegative weights to probabilities, divide each $w_\omega$ by the same positive total $W=\sum_{\omega\in\Omega}w_\omega$. Only equal weights give the uniform model $p_\omega=1/\lvert\Omega\rvert$.

::: worked title="Drawing a card printed with two letters"
Draw one of ten cards uniformly. One says $\mathrm{HH}$, two say $\mathrm{HT}$, three say $\mathrm{TH}$ and four say $\mathrm{TT}$. If we record only the printed pair, our sample space is $\{\mathrm{HH},\mathrm{HT},\mathrm{TH},\mathrm{TT}\}$ with weights $1,2,3,4$. Let $A$ mean the first letter is H and $B$ the second is H. Counting the cards gives

$$P(A)=\frac{1+2}{10},\qquad P(B)=\frac{1+3}{10},\qquad P(A\cap B)=\frac1{10}.$$

A different experiment with two independent fair coin tosses would give each printed pair probability $1/4$.
:::

For a countably infinite example, put $p_n=2^{-n}$ on $n=1,2,\ldots$. The first $N$ masses sum to $1-2^{-N}$, tending to 1. Could we give every positive integer the same mass $c$? If $c>0$, choose $N>1/c$, and the partial sum $Nc$ exceeds one. If $c=0$, countable additivity gives total mass zero. For a finite range of $m$ integers, taking $c=1/m$ makes the total exactly one.

If $A_1\subseteq A_2\subseteq\cdots$, the newly admitted parts $D_1=A_1$ and $D_k=A_k\setminus A_{k-1}$ for $k\ge2$ are disjoint. Finite additivity gives $P(A_n)=\sum_{k=1}^n P(D_k)$. Taking limits and applying countable additivity gives

$$\lim_{n\to\infty}P(A_n)=P\left(\bigcup_{n=1}^\infty A_n\right).$$

For decreasing events, apply this to the complements to get $\lim_{n\to\infty}P(A_n)=P(\bigcap_n A_n)$. Countability matters. In the next module every single point of a uniform draw from an interval has probability zero, yet their uncountable union has probability one.

The event $A\cap B$ means both occur, $A\cup B$ means at least one occurs, and $A^c$ means $A$ fails to occur. Exactly one occurs on $(A\setminus B)\cup(B\setminus A)$. A **partition** consists of disjoint cases covering $\Omega$. We will use partitions to calculate probabilities by cases.

::: figure #fig-21-1
Four possible recorded pairs can have four different probabilities. A uniform draw of a card gives more weight to pairs printed on more cards.
:::

::: check
Which are outcomes and which are events in the recorded-pair model? Why does a uniform draw from a countably infinite list fail?
:::
::: answer
$\mathrm{HT}$ is an outcome. The event $A=\{\mathrm{HH},\mathrm{HT}\}$ contains two outcomes. Equal positive masses on an infinite list eventually add up to more than one, while equal zero masses add up to zero.
:::

## Uniformity, inclusion–exclusion and probability bounds {#s2}

The counting formula $P(A)=\lvert A\rvert/\lvert\Omega\rvert$ requires a finite space of equally likely outcomes. Roll two fair dice independently. There are 36 equally likely ordered pairs, but the eleven possible sums are unevenly distributed. Six pairs have sum seven, giving $6/36$, and only one has sum two, giving $1/36$. Grouping outcomes adds their masses. It need not make the groups equally likely.

If $A\subseteq B$, then $B$ is the disjoint union of $A$ and $B\setminus A$. Hence $P(B)=P(A)+P(B\setminus A)\ge P(A)$. This is **monotonicity**. For arbitrary events, adding $P(A)$ and $P(B)$ counts $A\cap B$ twice. Subtract one copy to get **inclusion–exclusion**.

$$P(A\cup B)=P(A)+P(B)-P(A\cap B).$$

For a list of events, count only the part of each event that previous events missed. Write $D_i=A_i\setminus\bigcup_{j<i} A_j$. The $D_i$ are disjoint, have the same union as the original list, and satisfy $P(D_i)\le P(A_i)$. This proves the **union bound**

$$P\left(\bigcup_{i=1}^m A_i\right)=\sum_{i=1}^mP(D_i)\le\sum_{i=1}^mP(A_i).$$

The same proof works for countably many events. If the sum exceeds one, the bound $P(\bigcup_i A_i)\le1$ is tighter. No independence assumption is needed.

::: worked title="What can three failure rates tell us?"
Suppose three components have failure probabilities $0.01,0.02,0.03$ during one operation. The event $F$ that at least one fails includes the third component's failure, so $0.03\le P(F)\le0.06$ by monotonicity and the union bound. Both endpoints are possible. Nested failures attain the lower end, disjoint failures the upper. Under mutual independence we can multiply success probabilities and take the complement, giving

$$P(F)=1-(0.99)(0.98)(0.97)=0.058906.$$

A common power supply could make the independence assumption implausible.
:::

Disjoint events cannot happen together, so $P(A\cap B)=0$. Independence requires $P(A\cap B)=P(A)P(B)$. When both probabilities are positive, these two conditions contradict each other. A null event, by contrast, is independent of every event by the product test, since all its intersections have probability zero. Conditioning on the null event still has no elementary ratio definition.

In the card example, the union has probability $0.3+0.4-0.1=0.6$. Exactly one H has probability $0.3+0.4-2(0.1)=0.5$. For independent fair tosses, the corresponding probabilities are $0.75$ and $0.5$. The models agree on the second question and disagree on the first.

Suppose a randomised algorithm makes $m$ checks on a fixed input. If each check fails with probability at most $\varepsilon$ over its random bits, any failure has probability at most $m\varepsilon$. To keep that probability below or equal to $\delta$, a sufficient choice is $\varepsilon=\delta/m$. This works even if the checks share random bits, as long as the individual bounds still hold. A claim averaged over random inputs would need an input distribution too.

A box holds three red and two blue tokens. Draw uniformly from the remaining tokens each time. Without replacement the chance of two reds is $(3/5)(2/4)=3/10$. Of the ten equiprobable unordered pairs, three are red pairs, giving the same answer. Replacing the first token and redrawing independently changes the probability to $(3/5)^2=9/25$. The drawing rule determines the denominator on the second draw.

::: check
Which assumption justifies a counting ratio? Does the union bound need independence? Can two disjoint events of positive probability be independent?
:::
::: answer
A counting ratio needs finitely many equiprobable elementary outcomes. The proof of the union bound uses disjoint pieces and monotonicity. For disjoint events of positive probability the intersection has zero probability while the product is positive, so they are dependent.
:::

## Conditioning, chain rules and denominators {#s3}

When $P(B)>0$, restrict attention to outcomes in $B$, then divide each retained mass by $P(B)$ so the new total is one. For any event $A$ this gives the **conditional probability**

$$P(A\mid B)=\frac{P(A\cap B)}{P(B)}.$$

The event after the bar tells you which population to count. It can describe information received after $A$ occurred. Conditioning only selects outcomes. Intervening to change how they are generated is a different operation requiring a causal model.

In the card model the two questions share a numerator. Looking among cards with H second gives $P(A\mid B)=(1/10)/(4/10)=1/4$. Looking among cards with H first gives $P(B\mid A)=(1/10)/(3/10)=1/3$. The card marked HH belongs to both groups. The groups have different sizes.

::: worked title="One table, two denominators"
Return to the classifier. A record has target label $D$ with probability $0.01$. Its flag is positive with probability $0.9$ inside $D$ and $0.05$ outside it. Denote the two flag events by $+$ and $-$. Multiplying probabilities by 100,000 gives the following **expected** counts for 100,000 records.

| True class | Flagged | Unflagged | Total |
|---|---:|---:|---:|
| $D$ | 900 | 100 | 1,000 |
| $D^c$ | 4,950 | 94,050 | 99,000 |
| Total | 5,850 | 94,150 | 100,000 |

Read across the first row for sensitivity, $P(+\mid D)=900/1000=0.9$. Read down the flagged column for the probability we wanted, $P(D\mid +)=900/5850=2/13\approx0.154$. A random sample need not realise these counts exactly.
:::

Multiplying back by the denominator gives $P(A\cap B)=P(B)P(A\mid B)$. Apply this repeatedly to a list of events. Put $C_0=\Omega$ and $C_i=A_1\cap\cdots\cap A_i$. Provided all the conditioning events $C_0,\ldots,C_{k-1}$ have positive probability,

$$P(C_k)=\prod_{i=1}^k P(A_i\mid C_{i-1}).$$

This **chain rule** follows by cancelling consecutive factors in $\prod_{i=1}^k P(C_i)/P(C_{i-1})$. It uses no independence. In a probability tree each factor is the probability of a branch given the path so far. The branches from a reachable node must sum to one if they partition the possible next outcomes.

If $P(C_i)=0$, monotonicity gives $P(C_k)=0$ for $k\ge i$. Stop the calculation there. Dividing by zero to define the next factor would be meaningless. A generative model can assign branch parameters to unreachable nodes, but the joint probabilities cannot identify them. Exact observations in continuous models also call for a different definition, which we will meet in Module 23.

Let $B_i$ be a finite or countable partition of $\Omega$. The intersections $A\cap B_i$ split $A$ into disjoint parts. Adding their probabilities proves the **law of total probability**.

$$P(A)=\sum_iP(A\cap B_i)=\sum_{i:\,P(B_i)>0}P(A\mid B_i)P(B_i).$$

The second sum drops cases of zero probability because their intersections have zero mass. Overlapping groups would double-count outcomes.

For instance, groups $H,L$ have probabilities $0.2,0.8$ and respective rates $0.8,0.1$ for event $E$. Then $P(E)=0.2(0.8)+0.8(0.1)=0.24$. The mass in both $H$ and $E$ is $0.16$, so $P(H\mid E)=0.16/0.24=2/3$. The group that made up a fifth of the whole population accounts for two thirds of the selected records.

For tokens $t_1,\ldots,t_k$, the same chain rule reads

$$P(t_1,\ldots,t_k)=\prod_{i=1}^k P(t_i\mid t_1,\ldots,t_{i-1}).$$

Each token here denotes the event that its position has that value. The first factor uses the empty prefix. A language model estimates the conditional distributions. The chain rule specifies how to combine them, while their accuracy depends on the data and model.

::: figure #fig-21-2
The same 900 records appear in two ratios. Divide by 1,000 for sensitivity, by 5,850 for the fraction of positives that belong to the target class. The overall positive rate is $0.0585$.
:::

::: worked title="What happens when two components share a power supply?"

Imagine a service that stores each record on two machines. The record is unavailable if **both** machines are down. We are told that each machine is down on one request in a hundred. A first calculation might multiply these rates to get one unavailable record per ten thousand requests. What would we have to check before quoting that number?

Start with the events $A,B$ that the respective machines are down on a randomly chosen request. We know $P(A)=P(B)=0.01$. At one extreme the two machines could always fail on different requests. At the other they could always fail together. Monotonicity and nonnegativity give $0\le P(A\cap B)\le0.01$. This already tells us that the reported product comes from an assumption about the relationship between the machines.

Now suppose that the shared supply fails with probability $0.005$, disabling both machines. When the supply is working, the machines fail independently, each with probability $q$. Choose $q$ so that the marginal rates stay at one per cent. Conditioning on the supply gives

$$0.01=0.005+0.995q,\qquad q=\frac{0.005}{0.995}=\frac1{199}.$$

On a request during a supply failure, the conditional probability of losing both machines is one. On a request with power, it is $q^2$. Weight those two probabilities by the probabilities of the supply states to get

$$P(A\cap B)=0.005+0.995q^2=\frac1{199}\approx0.005025.$$

The result is about fifty times the independent product. As a check, the probability of a double outage must be at least the probability of a supply failure, since every supply failure causes a double outage. The independent product fails even that simple test. In a reliability argument, ask which random events a pair of supposedly independent components still share. Later in this lesson we will use the same calculation to explain how mixing groups can create dependence.

:::

::: check
When is elementary conditioning defined? Does the chain rule need independence? What weights combine the rates on a partition?
:::
::: answer
The conditioning event must have positive probability. The chain rule retains conditional factors and needs no independence. Total probability weights each within-group rate by that group's probability.
:::

## Bayes' rule, likelihood ratios and prior odds {#s4}

Compute $P(A\cap B)$ in two orders. Equating $P(A\mid B)P(B)$ to $P(B\mid A)P(A)$ and dividing by $P(B)$ gives **Bayes' rule** when $P(A)>0$ and $P(B)>0$.

$$P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}.$$

The **prior** $P(A)$ gives the probability of $A$ before observing $B$. The **likelihood** $P(B\mid A)$ gives the probability of that evidence assuming $A$ holds. The **posterior** $P(A\mid B)$ is the updated probability. To compute the evidence denominator, sum the prior times the likelihood over an exhaustive partition.

In our binary model put $\pi=P(D)$, $s=P(+\mid D)$ and $r=P(+\mid D^c)$, with $0<\pi<1$. Then

$$P(+)=\pi s+(1-\pi)r,\qquad P(D\mid +)=\frac{\pi s}{\pi s+(1-\pi)r}$$

whenever $P(+)>0$. Here the two positive masses are $0.009$ and $0.0495$. Even a small false-positive rate can produce more flags than the correct detections when the target class is rare.

::: worked title="How much does one observation change the odds?"
The odds corresponding to probability $p<1$ are $o=p/(1-p)$, so $p=o/(1+o)$. Before the flag, the odds are $1/99$. A positive flag is $s/r=0.9/0.05=18$ times as likely under $D$ as under $D^c$. Thus the posterior odds are $18/99=2/11$, giving probability $2/13$.

A negative flag gives likelihood ratio $(1-s)/(1-r)=2/19$, posterior odds $2/1881$ and probability $2/1883$. The same prior leads to two different updates because the observed events differ.
:::

Why multiply? Divide the two Bayes expressions and cancel $P(B)$. When $0<P(D)<1$ and $P(B\mid D^c)>0$,

$$\frac{P(D\mid B)}{P(D^c\mid B)}=\frac{P(B\mid D)}{P(B\mid D^c)}\frac{P(D)}{P(D^c)}.$$

If $r=0$ and $\pi s>0$, the direct probability formula gives posterior one even though the posterior odds cannot be expressed as a finite number. If $P(+)=0$, the elementary posterior is undefined.

What if the classifier works in a population split equally between the classes? Holding $s,r$ fixed while setting $\pi=0.5$ gives $0.9/(0.9+0.05)=18/19\approx0.9474$. This calculation assumes both class-specific response rates carry over to the new population. In an application we would need evidence that they do.

With two observations $E_1,E_2$, the evidence multiplier is $P(E_1\cap E_2\mid D)/P(E_1\cap E_2\mid D^c)$ when the denominator is positive. If the observations are independent conditional on each class, both joint probabilities factor, so the individual likelihood ratios multiply. A duplicate flag is the same event twice. Since $B\cap B=B$, copying it adds no evidence.

For example, two genuinely independent checks within each class, both positive with the same rates as before, would give odds $18^2/99=36/11$ and posterior $36/47$. Two copies of a single positive still give $2/13$. Knowing how the observations were generated matters as much as counting them.

In code, form the joint masses first and normalise only if their sum is positive. When multiplying many tiny factors, use log probabilities to avoid rounding positive products down to zero. Keep exact zeros separate. Our worked rates are specified by the model. Later modules treat the case where the rates themselves must be estimated.

::: widget name=bayes
:::

Use the explorer to change the prior, sensitivity and false-positive rate. Predict the positive count per 100,000 records before changing a slider. Try setting both response rates to zero. There are then no positives to condition on. At a prior of zero or one, the model may still specify a response parameter for the absent class, although its conditional ratio cannot be read from the table.

::: worked title="How rare can the target be before false flags dominate?"

Instead of evaluating a posterior for one chosen prior, suppose you want a randomly chosen flagged record to have probability at least $1/2$ of belonging to the target class. Keep the two response rates fixed at $s=0.9$ and $r=0.05$. How large must the target share $\pi$ be? Before doing algebra, look back at the table. In the flagged column, the count from the target row has to equal or exceed the count from the other row.

The expected counts in a population of size $N$ are $N\pi s$ and $N(1-\pi)r$. Cancel $N$ and collect the terms involving the prior. For positive response rates the result is

$$\pi s\ge(1-\pi)r\quad\Longleftrightarrow\quad \pi\ge\frac{r}{s+r}=\frac1{19}.$$

At the threshold, imagine 1,900 records with exactly 100 in the target class. We expect 90 correct flags from those 100 records and another 90 flags from the 1,800 others. The two contributions are equal even though a target record is eighteen times as likely to be flagged. This count also checks the direction of the inequality. Increasing the target share increases the first contribution and decreases the second.

You can also turn the question around. If the target share is fixed at one per cent and the sensitivity stays at ninety per cent, how low must the false-positive rate be? Use the same inequality, this time solving for $r$. It requires $r\le \pi s/(1-\pi)=1/110$, just under one per cent. The original five per cent is too high for this target. Whether a classifier can actually achieve that lower rate while keeping its sensitivity is an empirical question. This calculation gives a requirement against which to test it.

:::

::: check
What is the evidence denominator for a positive flag? What happens if it is zero? Why does copying a flag leave the result unchanged?
:::
::: answer
The denominator is the probability of a positive across both classes. At zero, the elementary conditional probability is undefined. Copying a result leaves the conditioning event unchanged.
:::

## Pairwise, mutual and conditional independence {#s5}

Events $A,B$ are **independent** when $P(A\cap B)=P(A)P(B)$. If $P(B)>0$, this is equivalent to $P(A\mid B)=P(A)$. Replacing $B$ with its complement preserves independence, since

$$P(A\cap B^c)=P(A)-P(A\cap B)=P(A)(1-P(B)).$$

Repeating the argument handles either or both complements. The product identity concerns model probabilities. Even for independent events, their observed joint frequency can differ from the product of their observed frequencies in a finite sample. With small samples the difference can be substantial.

For $k$ events, **mutual independence** requires a product for every nonempty subcollection with index set $I\subseteq\{1,\ldots,k\}$.

$$P\left(\bigcap_{i\in I} A_i\right)=\prod_{i\in I}P(A_i).$$

**Pairwise independence** checks only sets $I$ of size two. To see what the pair tests can miss, draw two independent fair bits $X,Y$. Let $A=\{X=1\}$, $B=\{Y=1\}$ and $C=\{X\ne Y\}$. The third event says their exclusive OR (XOR) equals one.

::: worked title="Three events that pass every pair test"
List the four equiprobable pairs $(0,0),(0,1),(1,0),(1,1)$. Each event contains two pairs. The three intersections $A\cap B$, $A\cap C$, $B\cap C$ contain only $(1,1)$, $(1,0)$, $(0,1)$ respectively, so their probabilities are all $1/4=(1/2)^2$. However, the first two events together force equal bits. Thus $A\cap B\cap C=\varnothing$, with probability zero instead of $(1/2)^3=1/8$.
:::

**Conditional independence given** $E$ means independence inside the population selected by $E$. With $P(E)>0$ the test becomes

$$P(A\cap B\mid E)=P(A\mid E)P(B\mid E).$$

Selecting a group can either remove or create dependence. The next two examples work in opposite directions.

**Mixing groups.** Draw a fair bit $Z$. Given $Z=1$, generate $A$ and $B$ independently with probability $0.9$ each. Given $Z=0$, do the same with probability $0.1$. Then $P(A)=P(B)=0.5$, whereas

$$P(A\cap B)=0.5(0.9)^2+0.5(0.1)^2=0.41>0.25.$$

Seeing one event makes the high-rate group more plausible, which raises the chance of the other event. Conditioning on the group removes this source of dependence.

**Filtering records.** Return to the fair bits $X,Y$ and keep only $S=A\cup B$. The retained outcomes $(1,0),(0,1),(1,1)$ each have conditional probability $1/3$. Consequently $P(A\mid S)=P(B\mid S)=2/3$ but $P(A\cap B\mid S)=1/3\ne4/9$. In the selected population, observing $X=0$ forces $Y=1$.

::: figure #fig-21-3
Each pair in the XOR example passes the independence test. Knowing the first two bits together determines the third event completely.
:::

A fixed seed lets you reproduce a simulation. Rerunning it from that same seed and appending the identical results to the first run would count every observation twice. To assess how much information a simulation contains, specify how the random draws are generated and which are reused.

**Is checking the full intersection enough?** Let $A$ and $B$ both be the event that a fair die shows an even number. These two events are dependent. To see how a correct triple product can hide that dependence, take $C$ to mean the die shows one of $1,2,3,5$. Now $P(C)=4/6$. The triple intersection contains only 2, so its probability is $1/6=(1/2)(1/2)(4/6)$. Yet $P(A\cap B)=1/2\ne1/4$. This is why the definition tests every subcollection.

::: check
Does pairwise independence suffice for a triple product? Does independence within every group guarantee independence overall? What happens if we retain only records with at least one bit set?
:::
::: answer
The XOR example rules out the first claim. Mixing the two groups above gives joint probability $0.41$ versus a marginal product of $0.25$. Removing $(0,0)$ from the fair-bit model gives $1/3$ versus $4/9$. Both operations can introduce dependence.
:::

## Selection and fair comparisons across populations {#s6}

A random sample **from the flagged records** estimates $P(D\mid +)=2/13$ through its fraction of target records. Our original population has $P(D)=1/100$. Taking a larger random sample from the flagged group can estimate the first probability very precisely while leaving the discrepancy with the second probability intact. A valid comparison starts by specifying the population.

Suppose we compare two systems on different sets of easy and hard records. The entries below give successes divided by attempts.

| System | Easy | Hard | Pooled |
|---|---:|---:|---:|
| A | $9/10$ | $30/100$ | $39/110$ |
| B | $80/100$ | $2/10$ | $82/110$ |

A performs better in both groups, since $0.9>0.8$ and $0.3>0.2$. Yet B wins overall. Almost all of A's records were hard. Almost all of B's were easy. This change of ranking under aggregation is **Simpson's paradox**.

::: worked title="Compare both systems on the same mixture"
Choose a target population with half easy and half hard records. Assuming the group-specific rates still apply, the standardised success rates are

$$p_A=\frac{0.9+0.3}{2}=0.6,\qquad p_B=\frac{0.8+0.2}{2}=0.5.$$

More generally, if the easy share is $w$, the rates become $0.3+0.6w$ and $0.2+0.6w$. The difference is $0.1$ for **every** common weight $0\le w\le1$. A causal comparison would also need a design or assumptions justifying what would happen if we switched systems.
:::

To check a finite model, list the outcomes or draw the tree. Verify nonnegative masses and a total of one. For each partition, check coverage and disjointness. At every conditional probability, name the population in the denominator. Exact enumeration can prove a claim about this particular finite table. How well it represents a real population is a separate question.

Lab 1 enumerates card outcomes and XOR pairs exactly. Lab 2 simulates a million records and prints cumulative frequencies at checkpoints. The errors can increase between successive checkpoints. A single trace cannot prove convergence. Module 24 will give precise hypotheses for convergence and error bounds. If a checkpoint has no positives, report the corresponding proportion as undefined.

Lab 3 uses exact fractions to compare sensitivity and posterior, filter fair bits and demonstrate the ranking reversal. With real data, a group rate calculated from just ten attempts can be much less precise than one calculated from a hundred. The table arithmetic alone does not quantify that uncertainty.

::: figure #fig-21-4
Within-group rates use the same difficulty level. Pooled rates also depend on how often each system encounters that level.
:::

Try one last change to the classifier. Let the target class become rarer while holding both conditional response rates fixed and positive. Which probability stays the same? Which approaches zero? The sensitivity stays fixed by assumption. The posterior probability of the target given a positive flag approaches zero because the true-positive mass vanishes while the false-positive mass approaches $r$.

::: check
Does taking more flagged records estimate the population prevalence? Can one simulation prove Bayes' rule? What assumption makes a common-mixture comparison meaningful?
:::
::: answer
The target fraction among sampled positives estimates $P(D\mid +)$. Bayes' rule follows from the definition of conditional probability, while simulation illustrates it in one model. Applying common weights to observed group rates assumes those rates remain valid in the target population.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Finite outcomes are automatically uniform. | Specify elementary masses or a mechanism establishing uniformity. |
| Disjoint events are independent. | Disjoint events with positive probabilities are dependent. |
| $P(A\mid B)=P(B\mid A)$ always. | The denominators can differ, even with a common numerator. |
| The chain rule assumes independence. | It uses conditional factors wherever the prefix probabilities are positive. |
| High sensitivity means a high positive posterior. | The prior and false-positive mass also matter. |
| Pairwise independence allows every product. | Mutual independence requires factorisation for every subcollection. |
| Conditioning preserves independence. | Mixture and selection can alter it. |
| A larger sample eliminates selection bias. | More data can estimate a different target more precisely. |

## Three reproducible labs {#labs}

### Lab 1 · Exact weighted events and independence {#lab1}

{{LAB:lab1}}

Write the two event sets first and predict both conditional denominators. Compare the exact products for all three pairs and for the triple intersection.

### Lab 2 · Synthetic base-rate simulation {#lab2}

{{LAB:lab2}}

Predict $2/13$ for the positive posterior. Verify that the four counts sum to $N$. Which two counts form the sensitivity denominator? Which form the posterior denominator? Look for checkpoints at which the absolute error increases.

### Lab 3 · Reversed conditioning and selected populations {#lab3}

{{LAB:lab3}}

Reconstruct the selected fair-bit table. For each system calculate the pooled rate from counts, then the standardised rate with a common easy share of $1/2$. What happens if you change that share to $1/4$?

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the ten-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=6
The recorded pairs $\mathrm{HH},\mathrm{HT},\mathrm{TH},\mathrm{TT}$ have weights $1,2,3,4$. Compute the probabilities of H first, H second and at least one H.
:::
::: solution
Divide the weights by 10. The first two events $A,B$ have masses $3/10$ and $4/10$. Only HH is in both, with probability $1/10$. Thus $P(A\cup B)=(3+4-1)/10=0.6$. As a check, TT has the remaining probability $0.4$.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
Using the same weights and the events $A$ (first letter H) and $B$ (second letter H), find $P(A\mid B)$ and $P(B\mid A)$.
:::
::: solution
Restricting to $B$ leaves HH and TH, with weights 1 and 3. Restricting to $A$ leaves HH and HT, with weights 1 and 2. Therefore $P(A\mid B)=1/(1+3)=1/4$ and $P(B\mid A)=1/(1+2)=1/3$.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Three events have probabilities $0.02,0.03,0.04$. Give upper and lower bounds on their union without assuming independence. Can both bounds be attained?
:::
::: solution
The largest event gives a lower bound of $0.04$ and the union bound gives $0.09$. On 100 equiprobable points, take the first 2, first 3 and first 4 points to attain the lower bound. Take disjoint groups of 2, 3 and 4 points to attain the upper bound.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
For $\pi=0.01$, $s=0.9$ and $r=0.05$, compute $P(+)$, $P(D\mid +)$ and the positive likelihood ratio.
:::
::: solution
The two contributions are $0.01(0.9)=0.009$ and $0.99(0.05)=0.0495$. Hence $P(+)=0.0585=117/2000$ and $P(D\mid +)=0.009/0.0585=2/13$. The likelihood ratio $s/r=18$ turns prior odds $1/99$ into posterior odds $2/11$.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove the complement identity and monotonicity from the probability axioms.
:::
::: solution
The disjoint decomposition $\Omega=A\cup A^c$ gives $1=P(A)+P(A^c)$, so $P(A^c)=1-P(A)$. If $A\subseteq B$, then the union $B=A\cup(B\setminus A)$ is disjoint. Thus $P(B)=P(A)+P(B\setminus A)\ge P(A)$ by nonnegativity.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Prove total probability for a finite partition and derive Bayes' rule. State all positivity conditions.
:::
::: solution
Given a partition $B_i$, the events $A\cap B_i$ split $A$ without overlap. Summing gives $P(A)=\sum_i P(A\cap B_i)$. If $P(B_i)>0$, replace the summand by $P(A\mid B_i)P(B_i)$. Otherwise the intersection has zero mass and can be omitted. For $P(A),P(B)>0$, compute $P(A\cap B)$ in both orders and divide by $P(B)$ to obtain $P(A\mid B)=P(B\mid A)P(A)/P(B)$.
:::

::: exercise #e7 level=2 kind=proof minutes=14
If $A,B$ are independent, prove that $A,B^c$ are independent. Does the proof require $P(B)>0$?
:::
::: solution
Subtract the part where both occur. Then $P(A\cap B^c)=P(A)-P(A\cap B)=P(A)(1-P(B))=P(A)P(B^c)$. No division occurs, so even $P(B)=0$ is allowed. In that case $P(A\mid B)$ is undefined.
:::

::: exercise #e8 level=2 kind=application minutes=10
A box has three red and two blue tokens. Draw uniformly twice. Compare the chance of two reds for independent draws with replacement and for draws without replacement.
:::
::: solution
Given a red first draw, replacing it restores the original three red tokens among five, giving $(3/5)^2=9/25$. Without replacement, only two of the four remaining tokens are red, giving $(3/5)(2/4)=3/10$.
:::

::: exercise #e9 level=2 kind=application minutes=10
Groups $H,L$ have shares $0.2,0.8$ and rates $0.8,0.1$ for $E$. Compute $P(E)$ and $P(H\mid E)$. Explain the second denominator.
:::
::: solution
Total probability gives $P(E)=0.2(0.8)+0.8(0.1)=0.24$. The first term $0.16$ is the joint mass, so $P(H\mid E)=0.16/0.24=2/3$. The denominator includes all records with $E$ from both groups.
:::

::: exercise #e10 level=2 kind=application minutes=10
Set $\pi=0.5$ and keep $s=0.9,r=0.05$. Compute the new probability of a target record given a positive flag. Which assumption lets you reuse the old rates?
:::
::: solution
The two positive masses are $0.45$ and $0.025$, giving posterior $0.45/0.475=18/19$. This assumes that, within each class, changing populations leaves the chance of a positive response unchanged.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A report multiplies the three event probabilities in the XOR example because every pair is independent. Find the error and the correct answer.
:::
::: solution
Each pairwise intersection has probability $1/4$, yet $X=Y=1$ rules out $X\ne Y$. The triple intersection is empty, so its probability is zero. Multiplying the three marginals gives $1/8$ and would require a separate justification for the triple.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
A report treats the observed target fraction among randomly sampled positives as population prevalence. It also uses a copied result as independent confirmation. Correct both conclusions.
:::
::: solution
The selected fraction estimates $P(D\mid +)=2/13$, whereas prevalence is $P(D)=1/100$. Copying the same positive leaves the evidence event unchanged. The likelihood ratio is $18$ once, and applying it twice would produce the unjustified posterior $36/47$.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Start with independent fair bits $X,Y$. Retain records with at least one bit equal to one. Derive the selected joint table and test independence.
:::
::: solution
The selection probability is $3/4$. Divide the three surviving masses $1/4$ by $3/4$. The resulting masses in order $(0,0),(0,1),(1,0),(1,1)$ are $0,1/3,1/3,1/3$. Each bit is one with probability $2/3$, but $1/3\ne(2/3)^2$. The selected bits are dependent.
:::

::: exercise #e14 level=3 kind=extension minutes=20
A succeeds on $9/10$ easy and $30/100$ hard records. B succeeds on $80/100$ easy and $2/10$ hard records. Compute pooled rates and rates with both difficulty levels weighted equally. Explain the reversal.
:::
::: solution
Pooling gives A $(9+30)/110=39/110$ and B $(80+2)/110=82/110$. Equal weights give A $(0.9+0.3)/2=0.6$ and B $(0.8+0.2)/2=0.5$. B faced a much larger proportion of easy records. Reweighting to a common mix restores A's lead within each difficulty level, assuming the group-specific rates still apply.
:::

## Ten-question self-check {#quiz}

```quiz
? Four labels are possible. How do we assign their probabilities?
- [x] Use the specified masses or generating mechanism.
- [ ] Give each mass $1/4$ whenever the labels differ.
- [ ] Assign mass one to every possible label.
> A model specifies relative weights. A uniform model needs an additional reason for equal weights.

? Are disjoint events of positive probability independent?
- [ ] Yes, because they never overlap.
- [x] No, the intersection has zero mass while the product is positive.
- [ ] It depends on whether their probabilities are equal.
> Knowing that one has occurred rules out the other.

? Which denominator defines $P(A\mid B)$?
- [ ] $P(A)$
- [ ] $P(A\cup B)$
- [x] $P(B)$, which must be positive
> Restrict to $B$ and renormalise the retained mass to one.

? Does the probability chain rule require independence?
- [x] No, it retains conditional factors for positive-probability prefixes.
- [ ] Yes, every factor must be a marginal probability.
- [ ] Only for a sequence of three or more events.
> The product of successive conditional probabilities telescopes. Independence may simplify the factors.

? For $\pi=0.01,s=0.9,r=0.05$, what is $P(+)$?
- [ ] $0.058$
- [x] $0.0585$
- [ ] $0.9$
> Add $0.009$ true-positive mass and $0.0495$ false-positive mass. The rate $0.9$ uses a different denominator.

? In that same model, what is $P(D\mid +)$?
- [ ] $0.9$
- [ ] $0.01$
- [x] $2/13\approx0.153846$
> Among positives, the target fraction is $0.009/0.0585$.

? Does pairwise independence imply mutual independence?
- [x] No, the XOR example fails the triple test.
- [ ] Yes, for any finite set of events.
- [ ] Yes, whenever the sample space has four outcomes.
> In the four-outcome XOR model, every pair factors while the triple has mass $0$ and the product is $1/8$.

? How can conditioning affect independence?
- [ ] It always preserves independence.
- [x] It can create or remove independence within the selected population.
- [ ] It changes the probabilities in the original unconditioned population.
> A group label can explain an association. Selecting at least one success from two independent attempts can introduce one.

? You randomly sample flagged records. What does the fraction belonging to the target class estimate directly?
- [ ] Population prevalence
- [ ] Sensitivity
- [x] $P(D\mid +)$
> A larger sample from the same population still estimates the same conditional rate.
```

<div class="free-response" data-free-response data-key="math-series:m21:q10">
<label for="q10-response">10. In a population with 1% target records, 90% sensitivity and a 5% false-positive rate, write out all four joint probabilities. Find the chance of the target given a positive by normalising masses and by updating odds. Discuss copied flags and positive-only sampling.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Name the populations behind both denominators and check that the evidence probability is positive."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I checked the four masses and explained which observations count as new evidence.</label>
</div>

::: answer
With rows $D,D^c$ and columns $+,-$, the mass matrix is

$$\begin{pmatrix}0.009&0.001\\0.0495&0.9405\end{pmatrix}.$$

Its entries sum to one. The positive column sums to $0.0585>0$, so $P(D\mid +)=0.009/0.0585=2/13$. The odds update gives $(1/99)18=2/11$ and hence probability $2/13$. A copied flag leaves the evidence unchanged. Sampling uniformly from positives estimates the posterior directly, whereas population prevalence is $0.01$.
:::

## Guided reading {#reading}

Use the probability-model and conditioning materials in [MIT 6.041SC](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/) and the discrete probability selections in [MIT Mathematics for Computer Science](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/). All worked tables and demonstrations here are original constructions with explicit assumptions.

| When | Selection and question |
|---|---|
| Session 1 · 15 minutes | Models and axioms: where does uniformity enter a counting calculation? |
| Session 4 · 15 minutes | Conditioning and independence: what denominator and factorisation does each claim require? |

## Review and next steps {#summary}

Create a weighted model, calculate a union and two reversed conditionals, derive Bayes' rule in probabilities and odds, and give a counterexample to the claim that pairwise independence always implies mutual independence.

**Exit task**

Reproduce the four-cell count table and posterior $2/13$. Explain why sensitivity $0.9$ answers a different question, and why copying one result does not justify updating twice.

**Ready to move on:** you can specify probabilistic assumptions and conditional denominators. Random variables next map outcomes to numerical observations and distinguish discrete masses, continuous densities and distribution functions. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $\Omega,\omega,A$ | Sample space, outcome, event | 样本空间、结果、事件 |
| $P(A\mid B)$ | Conditional probability for $P(B)>0$ | 条件概率 |
| Partition / union bound | Exhaustive disjoint cases / upper bound on a union | 划分、并集界 |
| Prior / likelihood / posterior | Initial probability / probability of evidence given the hypothesis / updated probability | 先验、似然、后验 |
| Odds / likelihood ratio | $p/(1-p)$ / ratio of evidence probabilities | 几率、似然比 |
| Pairwise / mutual independence | Factorisation for each pair / for every subcollection | 两两、相互独立 |
| Selection / target mixture | Conditional population / specified group weights | 选择、目标混合 |
