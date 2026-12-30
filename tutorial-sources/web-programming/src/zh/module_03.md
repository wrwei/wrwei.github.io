---
title: 用 JavaScript 汇总观测记录
part: 2
minutes: 60
needs: 会像模块 1 那样打开 HTML 文件即可，无须学过 JavaScript
lead: Skylog 报告里有两行观测站数据，却有三次观测。写一个函数，分别累计观测次数和分钟数。再把一个数字改成文本，看看为什么程序运行成功了，结果却可能出错。
goals:
  - 从包含观测站数组的对象中读出一个指定的值
  - 跟踪循环，解释为什么两个累计值都从零开始
  - 用全部观测站、单个观测站和空数组测试同一个函数
---

## 两行数据，三次观测 {#report}

天文社在 Ridge, West 观测了 30 分钟，在西湖又观测了两次，分别持续 25 分钟和 20 分钟。报告已经按观测站分过组。第一个站名里的逗号是名称的一部分。

| 观测站 | 观测次数 | 分钟数 |
|---|---:|---:|
| Ridge, West | 1 | 30 |
| 西湖 | 2 | 45 |

社团希望读者只选一个站时，摘要也能给出对应的数字。如果把整份报告的总数抄到标题里，即使页面只显示西湖，摘要也会写着 75 分钟。我们要从准备显示的那些行重新计算两个总数。

## 在本地运行两个文件 {#run}

新建一个文件夹，把第一段代码存为 `index.html`，第二段存为 `app.js`，两个文件都用 UTF-8 编码保存为纯文本。也可以解压[课程示例](web-programming-code.zip)，打开 `lessons/03/`。两种语言的课程共用一个英文示例页。无须启动服务器或安装软件包。

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog totals</title>
</head>
<body>
  <main>
    <h1>Skylog totals</h1>
    <p id="summary">Waiting for the calculation.</p>
  </main>
  <script src="app.js"></script>
</body>
</html>
```

浏览器按顺序读取 HTML。读到 `<script src="app.js"></script>` 时，前面的段落已经存在。浏览器会把同一目录中的这个文件当作 JavaScript 读取。文件里的许多语句以分号结尾。请把下面代码块中的 JavaScript 单独存入 `app.js`。

```javascript
const report = {
  "observations": 3,
  "minutes": 75,
  "stations": [
    {"station": "Ridge, West", "observations": 1, "minutes": 30},
    {"station": "西湖", "observations": 2, "minutes": 45}
  ]
};

function totals(stations) {
  let observations = 0;
  let minutes = 0;
  for (const row of stations) {
    observations += row.observations;
    minutes += row.minutes;
  }
  return { observations, minutes };
}

const total = totals(report.stations);
const summary = document.querySelector("#summary");
summary.textContent = "Observations: " + total.observations +
  " · Minutes: " + total.minutes;
```

用浏览器打开 `index.html`，应当看到 `Observations: 3 · Minutes: 75`，也就是 3 次观测、75 分钟。如果仍然显示等待计算的提示，请核对文件名和大小写，再查看浏览器开发者工具控制台中的第一条错误。每次修改后都要保存文件并刷新页面。脚本最后两条语句找到段落并填入结果，[模块 4](module_04_ZH.html) 会解释其中的原理。

## 读取对象和数组 {#values}

**变量**给值起了一个名字。`const report = ...` 中的等号用来指定初始值。最外层的花括号围成一个**对象**，里面存放着有名称的属性。每个冒号都把一个属性名和对应的值分开。这段代码直接写入了 [Python 实践编程](../practical-python/index_ZH.html) 中的 JSON 示例数据。此时数据已经在脚本里，还没有另行打开数据文件。

`report.stations` 中的点表示读取属性。这个属性的值是一个**数组**，方括号里的各项按顺序排列。数组下标从零开始。请从左向右读下面的表达式。

| 表达式 | 结果 |
|---|---|
| `report.stations.length` | 2 行观测站数据 |
| `report.stations[0].station` | `"Ridge, West"` |
| `report.stations[1].observations` | 2 次观测 |
| `report.minutes` | 整份报告给出的 75 分钟 |

`"西湖"` 两边的引号表示这是**字符串**，也就是一段文本。没有引号的 `45` 是数值。两个值在屏幕上看起来可能相似，参加计算时的行为却可能不同。

## 跟踪一次函数调用 {#loop}

[函数](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions)可以给一段能反复使用的计算过程命名。函数声明以 `function totals(stations)` 开头，后面的花括号里写着具体步骤。调用 `totals(report.stations)` 时，局部参数 `stations` 接收到调用者提供的数组，函数开始执行。

如果希望一个名称始终指向同一个值，可以用 [`const`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const) 声明。这样声明的普通对象仍然可以修改属性。需要重新赋值时用 `let`。两个累计值会随读入的行发生变化，每次调用都会新建一组局部变量。

[`for (const row of stations)`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of) 按顺序取出数组里的每个元素。每轮循环都有各自的局部变量 `row`。这里的 `minutes += row.minutes` 等价于 `minutes = minutes + row.minutes`，右边用的是更新前的累计值。

::: example 同时跟踪两个累计值 nocheck
| 已处理的行 | 观测次数 | 分钟数 |
|---|---:|---:|
| 尚未处理 | 0 | 0 |
| Ridge, West | $0+1=1$ | $0+30=30$ |
| 两行都已处理 | $1+2=3$ | $30+45=75$ |

每一轮结束后，两个累计值都恰好是已处理各行的合计。这就是**循环不变式**。一开始还没有处理任何行，两项贡献都是零，所以结论成立。每多读一行，就分别加上这一行的两项贡献。因此循环结束时，累计值涵盖整个输入数组。
:::

语句 `return { observations, minutes };` 结束本次调用，并把一个对象交给调用者。`{ observations, minutes }` 是 `{ observations: observations, minutes: minutes }` 的简写。冒号左边是属性名，右边的表达式给出属性值。调用者用 `total` 保存返回的对象。

读 `const total = totals(report.stations);` 时，从等号右边开始。先取出数组，再调用函数，最后给结果起个名字。复数形式的 `totals` 是函数名，单数形式的 `total` 指向返回的对象。整个计算过程没有改动原报告。

## 加号什么时候会拼接文本？ {#types}

对本例的输入，[加号运算符](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Addition)遇到两个数值会做加法，只要有一边是字符串就会拼接文本。脚本最后一条语句特意把标签和数值拼成文字，供页面显示。循环内部需要的则是数值加法。

::: widget name=running-totals
先把已处理行数调为零，然后逐行增加。只把第一行的分钟数改成文本。处理第二行时，会在原有结果上加什么？再试试只把第二行的分钟数改成文本。图中用引号来区分类型。
:::

留意第一次更新。如果第一个时长是文本，`0 + "30"` 得到的是 `"030"`。初始的零成了一个字符，后面再相加也会保留下来。

在副本里把第二行的时长从 `45` 改成 `"45"`。第一步得到 30，接下来 `30 + "45"` 得到 `"3045"`。页面上显示 3045，正确的总数却是 75。请把它改回数值。如果只检查段落有没有更新，就发现不了这个错误。[模块 6](module_06_ZH.html) 会介绍如何先检查从文件读入的值的类型，再做加法。

## 练习 {#exercises}

:::: exercise 沿着属性找值 {#ex-3-1} ★
`report.stations[1].station` 和 `report.stations[1].minutes` 各自得到什么？为什么每轮循环把观测次数加一会算错？
::: solution nocheck
下标一选中第二个对象，因此答案是 `"西湖"` 和 45。每轮加一只会数出两个站。第二行代表两次观测，所以要加上该行记录的次数。
:::
::::

:::: exercise 只改调用处 {#ex-3-2} ★★
把给 `total` 赋值的语句右侧改成 `totals([report.stations[1]])`，再改成 `totals([])`。预测两次显示的摘要。为什么单独传入一行也要在外面加一层方括号？
::: solution nocheck
两次分别显示 `Observations: 2 · Minutes: 45` 和 `Observations: 0 · Minutes: 0`。外层方括号构造了只含一个元素的数组。单独的观测站对象本身不支持这种循环。空数组让循环体执行零次，因此两个累计值都保留初始值。
:::
::::

:::: exercise 找回丢失的分钟数 {#ex-3-3} ★★★
假如误把更新语句写成 `minutes = row.minutes`，为什么只用一个站测试可能发现不了错误？将两个站按两种顺序分别传入，预测结果，并据此解释如何修正。
::: solution nocheck
输入只有一个站时，最后读到的值恰好就是总数。按原顺序，错误的结果是 45 分钟。把两行调换顺序就变成 30 分钟。观测次数始终是三。正确的加法满足 $30+45=45+30=75$。恢复 `minutes += row.minutes`，核对两种顺序。继续之前，请把调用改回 `totals(report.stations)`。
:::
::::

## 自测 {#quiz}

```quiz
? 为什么可以用 const 声明循环中的当前行？
- [ ] 数组只有一个元素
- [x] 每一轮循环都有自己的变量绑定
- [ ] 这样可以冻结观测站的全部属性
> 每轮循环都引入一个新的局部变量，这一轮内部没有给该变量重新赋值。

? 如果把返回语句移到循环体内，放在两条更新语句后面，会怎样？
- [ ] 返回两次完整的报告
- [ ] 函数会等到读完最后一项才返回
- [x] 对这份非空报告，处理完第一行就结束调用
> 第一行贡献一次观测和 30 分钟。立即返回会跳过第二行。

? 如果页面显示 3045 分钟，可以从哪里查起？
- [x] 检查第二个时长是否是文本
- [ ] 数一数站名有几个字母
- [ ] 改变摘要段落的宽度
> 把 30 和 45 对应的文本拼接起来，恰好得到这四个数字。修改显示方式之前应当先核对输入类型。
```
