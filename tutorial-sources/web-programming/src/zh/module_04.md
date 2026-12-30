---
title: 根据观测站记录生成表格
part: 2
minutes: 60
needs: 模块 1 的表格结构和模块 3 的汇总函数
lead: 天文社切换了显示范围。摘要写着 45 分钟，表里却还留着上一次的行。学习如何更新浏览器中的页面，让表格和摘要始终一致，哪怕没有一行要显示。
goals:
  - 判断本地 HTML 文件中的脚本何时能找到页面元素
  - 创建含一个行表头和两个数据单元格的行，把站名当作文本处理
  - 检查第二次渲染是否替换了上一次的内容并同步更新摘要
---

## 页面运行时，变的是哪里？ {#tree}

在[模块 3](module_03_ZH.html) 中，源文件里写着等待计算的提示，浏览器里却显示了计算结果。用编辑器重新打开文件，原来的提示仍然在。JavaScript 改变的是浏览器在内存中维护的页面。

浏览器用**文档对象模型**（DOM）表示页面，它的结构像一棵由节点组成的树。表格元素的子节点可以包括表格标题、表头区和表体。表体下可以有行，行里可以有表头单元格和数据单元格。下面保留整张表格的结构和列标题，只替换表体的子节点。

新建文件夹，准备 `index.html` 和 `app.js`。也可以打开[课程下载包](web-programming-code.zip)中的 `lessons/04/`。两种语言的课程共用这个简短的英文页面，直接从磁盘打开即可。另一个目录 `project/` 中有完整的双语查看器。

## 让脚本在合适的时机运行 {#defer}

把下面的文件用 UTF-8 编码保存为 `index.html`。搜索框和排序选择框暂时禁用，下一课再启用。段落用来显示总数，空表体用来接收数据行。属性 [`aria-live="polite"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live) 提示辅助技术在合适的时机播报摘要后续的变化。

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog stations</title>
  <script src="app.js" defer></script>
</head>
<body>
  <main>
    <h1>Skylog stations</h1>
    <label for="search">Find a station</label>
    <input id="search" type="search" disabled>
    <label for="sort">Order</label>
    <select id="sort" disabled>
      <option value="original">Report order</option>
      <option value="name">Name</option>
      <option value="minutes">Most minutes first</option>
    </select>
    <p id="summary" aria-live="polite">Waiting for the report.</p>
    <table>
      <caption>Observations and minutes by station</caption>
      <thead>
        <tr>
          <th scope="col">Station</th>
          <th scope="col">Observations</th>
          <th scope="col">Minutes</th>
        </tr>
      </thead>
      <tbody id="rows"></tbody>
    </table>
  </main>
</body>
</html>
```

浏览器在文档头部遇到脚本时，还没有解析表格。放在这里的外部经典脚本如果没有 `defer` 或 `async`，通常会先执行脚本，再继续解析。本例的[延迟执行脚本](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script)可以在解析文档的同时加载，等文档解析完成后、`DOMContentLoaded` 事件触发前执行。它无须等到所有图片加载完毕。给内联经典脚本添加 `defer` 没有这种效果。

浏览器提供了 `document` 对象。它的 [`querySelector` 方法](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector)接收一个 CSS 选择器，返回第一个匹配的元素，找不到时返回 `null`。在 `document.querySelector("#rows")` 中，井号表示按 ID 选择。HTML 属性写作 `id="rows"`。同一个文档中各元素的 ID 应当唯一。

::: example 为什么找不到表体？ nocheck
假设你漏写了最后一个字母，写成 `"#row"`。找不到匹配的元素，于是 `rows` 的值是 `null`。接着调用 `rows.replaceChildren()` 就会引发 `TypeError`，脚本还没填入摘要就停止了。先核对拼写，再检查脚本运行的时机。即使名称正确，过早查找也可能找不到元素。
:::

## 把一条记录变成三个单元格 {#render}

把下面的完整文件保存为 `app.js`。其中包含上一课的数据和计算过程。新增的函数 `render(stations)` 负责改变读者看到的内容，无须返回计算结果。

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

const rows = document.querySelector("#rows");
const summary = document.querySelector("#summary");

function render(stations) {
  rows.replaceChildren();

  for (const row of stations) {
    const tr = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = row.station;
    const count = document.createElement("td");
    count.textContent = String(row.observations);
    const duration = document.createElement("td");
    duration.textContent = String(row.minutes);

    tr.append(name, count, duration);
    rows.append(tr);
  }

  const total = totals(stations);
  summary.textContent = "Observations: " + total.observations +
    " · Minutes: " + total.minutes;
}

render(report.stations);
```

打开 `index.html`。表体中应有两行，摘要应显示三次观测，共 75 分钟。要核对第一轮循环，可以依次跟踪下面的对象。

1. [`document.createElement("tr")`](https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement) 创建一个新行。此时它在内存中已经存在，但还没有父节点。
2. 脚本为站名创建一个 `th`，并设置 `scope="row"`。两个 `td` 元素分别存放观测次数和分钟数。用 `String` 明确地把数值转换为文本。
3. [`tr.append(name, count, duration)`](https://developer.mozilla.org/en-US/docs/Web/API/Element/append) 按列的顺序把三个单元格放进行里。`rows.append(tr)` 再把行接到表体下。下一轮循环会新建一组元素。

| 输入 | 行表头 | 次数单元格 | 分钟数单元格 |
|---|---|---:|---:|
| `report.stations[0]` | Ridge, West | 1 | 30 |
| `report.stations[1]` | 西湖 | 2 | 45 |

每一轮都需要创建新行。[追加已有节点](https://developer.mozilla.org/en-US/docs/Web/API/Node/appendChild)时，节点会移动到新位置。如果两个站共用同一个行对象，即使追加两次，表格里也不会出现两个独立的行。

## 让站名保持为文本 {#text}

把非空字符串赋给元素的 [`textContent`](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent) 属性，会用文本替换这个元素原有的子节点。把数据里的第一个站名改成 `"<b>West</b>"`，保存并刷新。尖括号和两边的标签都应作为站名的一部分显示出来。用浏览器开发者工具检查这个单元格，里面只有文本，没有嵌套的 `b` 元素。

::: pitfall
如果把同一字符串赋给 `innerHTML`，浏览器就会把它当作标记来解析，观测站数据也就能改变页面结构。请固定元素名称，把报告中的值作为文本写入普通单元格。这里讨论的是单元格里的文本，网址等其他使用场景另有规则。
:::

把站名改回原样。脚本还会设置 `summary.textContent`。如果对整个表格这样赋值，就会删除表格标题、列标题和表体。应当找到恰好包含待更新内容的最小元素。

## 第二次调用后应该留下什么？ {#replace}

不带参数调用 [`rows.replaceChildren()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren) 会移除表体当前的所有子节点，表体本身仍留在原处。清空操作在循环之前执行一次，即使本次没有任何行可添加，也会执行。

::: widget name=row-replacement
从页面上已有两个站开始，要求下一次只显示西湖。先比较替换与在旧行后面追加的效果，再重复同一请求。读者把当前看见的各行分钟数相加会得到多少？然后请求显示空表。为什么这个测试能检验清空操作的位置是否正确？
:::

在文件里做同一个实验。保留最后的调用，在下一行加上 `render([report.stations[1]]);`。刷新后，只应看到西湖一行，摘要显示 `Observations: 2 · Minutes: 45`。再加上 `render([]);` 并刷新。表体应为空，原来的列标题还在，摘要中的两个总数均为零。虽然文件中有三次调用，最终页面呈现的只是最后一次的结果。

要点是让表格与 `totals(stations)` 使用同一份输入。用相同的输入调用两次，即使新建的节点是不同对象，读者看到的内容也相同。[模块 5](module_05_ZH.html) 会根据搜索或排序操作选择输入。继续之前，请恢复到只有最初那一次调用的状态。

## 练习 {#exercises}

:::: exercise 找到父节点 {#ex-4-1} ★
显示两个站时，表体有多少个直接隶属于它的 `tr` 元素？整张表一共有多少行？脚本创建了多少个单元格？
::: solution nocheck
表体有两行。表头区本来就有一行，因此整张表有三行。每个数据行包含一个行表头和两个数据单元格，脚本共创建 $2\times3=6$ 个单元格。
:::
::::

:::: exercise 移动一条语句 {#ex-4-2} ★★
把 `rows.replaceChildren()` 移到循环体的最开头。渲染两个站后能看到什么？接着传入空数组再调用一次，又会怎样？
::: solution nocheck
第二轮循环清掉了第一行，只剩西湖，摘要仍然涵盖两个站。传入空数组时循环体一次也不执行，于是旧行留在了两个零总数旁边。把清空操作移回循环之前，让它只执行一次，就能同时解决两个问题。
:::
::::

:::: exercise 区分两种错误 {#ex-4-3} ★★★
先显示完整报告，再要求只显示西湖。第一种实现忘了清空表体。第二种能正确清空，却对每次显示都使用 `totals(report.stations)`。分别预测表体行数和摘要显示的分钟数。仅凭最初的页面能区分两者吗？
::: solution nocheck
最初都显示两行、75 分钟。切换后，第一种错误会留下三行，分钟数加起来是 $30+45+45=120$，摘要却写着 45。第二种错误只留下一行，时长 45 分钟，摘要却写着 75。切换显示范围后，应该核对行数、站名和摘要中的总数。
:::
::::

## 自测 {#quiz}

```quiz
? 本页延迟执行的外部脚本可以依赖哪个条件？
- [ ] 所有图片已经加载完毕
- [ ] 所有观测站都已显示
- [x] 包含表体的 HTML 已经解析完毕
> 浏览器解析完文档后才执行这个脚本。创建各个站的行仍然是脚本的任务。

? 怎样把站名按原样作为文本放入单元格？
- [x] 把站名赋给单元格的 textContent
- [ ] 把站名赋给单元格的 innerHTML
- [ ] 把站名用作元素类型
> 单元格的类型已经确定。按文本赋值能让站名里的字符保持原样，不被解析成标记。

? 哪个测试最能直接检查上一次显示的内容是否已被删除？
- [ ] 刚加载页面时读出第一个站名
- [x] 先显示两个站，再传入空数组渲染并检查表体
- [ ] 查看一次表格标题
> 第二次调用没有新增任何行。若表体中仍有行，就说明先前的行留了下来。
```
