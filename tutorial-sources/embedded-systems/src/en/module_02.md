---
title: What does code 1,400 mean?
part: 1
minutes: 60
needs: powers of two, rounding down and Python tuples
lead: The converter hands the program the number 1,400. Is it a warm day, a broken wire or a rounding error? Turn raw codes into temperatures, say how fine they are and refuse the ones that cannot be true.
goals:
  - Convert a raw code to a temperature and state the interval it stands for
  - Choose integer arithmetic whose intermediate values fit the word
  - Keep invalid readings out of an average without hiding them
---

## From warmth to a whole number {#scale}

The sensor turns temperature into a voltage. Ours gives 500 mV at 0 °C and 10 mV more for each degree, the same scale as the [TMP36](https://www.analog.com/media/en/technical-documentation/data-sheets/tmp35_36_37.pdf), a common sensor chip. A program cannot store a voltage. An **analogue-to-digital converter** (ADC) measures it from 0 V up to a fixed **reference**, 2,048 mV here, and returns a whole number, the **code**. Ours has 12 bits, so it divides that range into $2^{12}=4096$ steps of 0.5 mV each.

For a temperature of $\theta$ degrees the voltage is $V=500+10\theta$ millivolts. An ideal converter returns $n=\lfloor V/0.5\rfloor$, limited to the range 0 to 4,095. Solve for the temperature at the bottom of step $n$.

$$
\theta_n=\frac{0.5n-500}{10}=\frac{n}{20}-50 .
$$

::: example Decode one reading
At 20 °C the sensor gives 700 mV and the converter returns $700/0.5=1400$. Back again, $1400/20-50=20$ °C. The next code, 1,401, means 20.05 °C. Every temperature from 20.00 °C up to, but not including, 20.05 °C gives the same code. The program cannot tell them apart.
```check
same((500+10*20)/Rational(1,2),1400)
same((Rational(1400,20)-50,Rational(1401,20)-50),(20,Rational(2005,100)))
```
:::

Replacing a range of values by one code is **quantisation**. The size of a step, 0.05 °C here, is the **resolution**. Reporting the bottom of the step is too low by less than 0.05 °C, and reporting the middle would halve the largest error. Resolution says how finely the converter divides the scale and nothing about whether the sensor is right. The TMP36 data sheet gives a typical error of 1 °C at room temperature, which is twenty of our steps. Two decimal places on a chart are not evidence of accuracy.

## Check every intermediate value for overflow {#word}

Many small processors have no hardware for fractions, so programs work in whole hundredths of a degree. Suppose the code goes through millivolts first, as $n\times2048/4096$. The result is at most 2,047. The product on the way is far larger, 2,867,200 at $n=1400$. Our processor multiplies in an unsigned 16-bit word. It holds 0 to 65,535 and keeps only the remainder of anything larger on division by 65,536.

::: example Minus 48.8 degrees in a warm greenhouse
The remainder is $2{,}867{,}200-43\times65{,}536=49{,}152$. Dividing by 4,096 gives 12 mV instead of 700. At 20 °C the program reports −48.8 °C. Work out the combined factor on paper instead. In hundredths of a degree,
$$
c=100\,\theta_n=5n-5000 .
$$
The product is now at most $5\times4095=20{,}475$ and the result at least −5,000. Both fit a signed 16-bit word, which holds −32,768 to 32,767. Signed matters. An unsigned word would turn −10 °C into 645.36 °C.
```check
same((1400*2048,1400*2048%65536,1400*2048%65536//4096),(2867200,49152,12))
same(Rational(12-500,10),Rational(-488,10))
same((1400*2048-49152)//65536,43)
same(5*4095,20475)
holds(20475 <= 32767 and -5000 >= -32768)
same(Rational(-1000%65536,100),Rational(64536,100))
```
:::

The answer would have fitted from the start. Only a value on the way did not. [Computer Architecture, Module 1](../computer-architecture/module_01_EN.html#width) shows why the surplus bits disappear.

## Refuse what cannot be true {#valid}

A wire comes loose. On our board a resistor then pulls the input down to 0 V, and the converter reads 0. Without the resistor it could read anything. The formula turns the 0 into −50 °C without complaint. What could the program have noticed?

| Check | Catches | Cannot catch |
| --- | --- | --- |
| Code is 0 or 4,095 | An input stuck at either end of the scale | A sensor stuck at 20 °C |
| Temperature outside −10 to 50 °C | A reading no greenhouse here would show | An error of two degrees |
| Change since the last valid reading too fast for the time that passed | A sudden spike | A slow drift |
| No new reading for a second | A converter that has stopped | A wrong but punctual value |

The range check would also refuse codes 0 and 4,095 here. The first check earns its place by naming the fault. The accepted range comes from this greenhouse, not from the sensor’s data sheet. Return a **status** with every reading, and keep the reason. Somebody has to decide whether to mend a wire or change a limit.

The next script averages six codes, and one of them is 0 and another 4,095. Without the checks, will the mean come out too low or too high?

::: compute Average six codes, with and without the checks
```python
def read(code):
    if code in (0, 4095):
        return None, "stuck"
    value = 5 * code - 5000                  # hundredths of a degree
    if not -1000 <= value <= 5000:
        return None, "range"
    return value, "ok"

codes = [1400, 1402, 0, 1399, 4095, 1401]
raw = [5 * code - 5000 for code in codes]
readings = [read(code) for code in codes]
valid = [value for value, status in readings if status == "ok"]

print(raw)
print(readings)
print("unchecked mean", round(sum(raw) / len(raw) / 100, 2))
mean = sum(valid) / len(valid) / 100
print("checked mean  ", mean, "from", len(valid), "of", len(codes))
```
```output
[2000, 2010, -5000, 1995, 15475, 2005]
[(2000, 'ok'), (2010, 'ok'), (None, 'stuck'), (1995, 'ok'), (None, 'stuck'), (2005, 'ok')]
unchecked mean 30.81
checked mean   20.025 from 4 of 6
```
Two codes are impossible. One reads 70 degrees too low, the other about 135 too high, and the mean comes out at 30.81 °C. That is a warm afternoon. Nobody would look twice at it on a chart. The checked mean is 20.025 °C and says that it rests on four readings out of six.
:::

The function returns `None` for a bad reading. Returning 0 would be a mistake, because 0 °C is an ordinary winter night. So would repeating the last good value without saying so. That makes a dead sensor look like calm weather.

| ID | Requirement |
| --- | --- |
| R3 | A reading is invalid if its code is 0 or 4,095 or its temperature lies outside −10 to 50 °C. Every average leaves out invalid readings and states how many it left out. |

::: widget name=sensor-code
Note the error at 12 bits. Then switch to 8 bits, move the temperature and watch how large the error gets. Break the wiring both ways. Would the range check alone have refused these readings? Last, go below −10 °C with sound wiring and explain the verdict.
:::

## Exercises {#exercises}

:::: exercise Decode by hand {#ex-2-1} ★
The converter returns 1,234. Give the temperature at the bottom of the step and the whole interval the code stands for.
::: solution
$1234/20-50=11.7$. The code stands for every temperature from 11.70 °C up to, but not including, 11.75 °C.
```check
same((Rational(1234,20)-50,Rational(1235,20)-50),(Rational(117,10),Rational(1175,100)))
```
:::
::::

:::: exercise How many bits are enough? {#ex-2-2} ★★
The club wants steps of at most 0.1 °C with the same sensor and reference. How many bits does the converter need? What step would an 8-bit converter give?
::: solution
With $b$ bits a step is $2048/2^b$ mV, and 1 mV is 0.1 °C. We need $2048/2^b\le1$, so $b\ge11$. Eight bits give steps of 8 mV, or 0.8 °C.
```check
same(min(b_ for b_ in range(1,17) if Rational(2048,2**b_)<=1),11)
same(Rational(2048,2**8)/10,Rational(8,10))
```
:::
::::

:::: exercise Another converter, the same mistake {#ex-2-3} ★★
A 10-bit converter has the same sensor and reference. Its program works out `(n * 20480) / 1024 - 5000` in hundredths of a degree. The product is kept in an unsigned 16-bit word, the rest in a signed one. What does the program report at $n=350$, when the greenhouse is at 20 °C? Repair the formula.
::: solution
The product is 7,168,000, and its remainder on division by 65,536 is 24,576. Dividing by 1,024 gives 24, so the program reports $24-5000=-4976$, or −49.76 °C. The combined factor is $20{,}480/1{,}024=20$, so use $20n-5000$. The product is then at most $20\times1023=20{,}460$ and the result lies between −5,000 and 15,460. Both fit a signed 16-bit word.
```check
same((350*20480,350*20480%65536,24576//1024),(7168000,24576,24))
same(20*350-5000,2000)
same((20*1023,20*1023-5000),(20460,15460))
```
:::
::::

:::: exercise Nothing valid to report {#ex-2-4} ★★
All the codes in a report are 0. What should the average be? R3 does not cover this case. Write the missing rule.
::: solution nocheck
There is no average, since the divisor would be zero. Report “no valid reading” together with the number left out. Sending 0 would invent a cold night. A possible addition to R3 is that a report with no valid readings says so and contains no temperature.
:::
::::

:::: exercise Does averaging sharpen the reading? {#ex-2-5} ★★★
The temperature is perfectly steady and sixteen readings all return 1,400. A friend divides the step by sixteen and claims a resolution of about 0.003 °C. What is wrong? When could averaging help? Think of a voltage that wobbles a little between readings.
::: solution
Sixteen copies of the same code say no more than one. Every steady temperature from 20.00 to 20.05 °C would give exactly these sixteen readings, so none of them can be ruled out. Averaging can help if the voltage wobbles by at least a step or so between readings. The mix of neighbouring codes then depends on where the true value lies within the step. That needs noise of a suitable size and a steady temperature, and both have to be checked. Even then the error of the average shrinks only with the square root of the number of readings, so sixteen readings gain a factor of about four.
```check
same({5*n_-5000 for n_ in [1400]*16},{2000})
```
:::
::::

## Check yourself {#quiz}

```quiz
? A chart shows 20.05 °C. What does the second decimal place establish?
- [ ] The sensor is accurate to 0.05 °C.
- [x] The converter returned a particular code.
- [ ] The air was measured twice.
> Resolution describes the step. Accuracy needs a comparison with a trusted thermometer.

? Why does the program report −48.8 °C at 20 °C?
- [ ] The sensor is broken.
- [ ] The reference voltage dropped.
- [x] A product on the way to the answer did not fit in 16 bits.
> The final answer would have fitted. The product 2,867,200 did not.

? Which value should a failed reading return?
- [x] No value, with a status that gives the reason
- [ ] 0
- [ ] The last good value, unmarked
> Zero and repeated values both look like real weather.

? Which fault passes every check in the table?
- [ ] A wire that holds the input at 0 V
- [ ] A spike to 90 °C
- [x] A sensor that reads two degrees too high all the time
> Each check compares a reading with limits or with earlier readings. A constant error agrees with both.
```
