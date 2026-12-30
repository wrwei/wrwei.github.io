---
title: 打开新报告，保留上一份可用的报告
part: 3
minutes: 80
needs: 模块 5、课程下载包和浏览器
lead: 文件能打开，JSON 也能解析，可各站的时长加起来却跟总计对不上。这时页面上哪些内容应该更新，哪些应该保留？
goals:
  - 从本地文件的字节一路追踪到 JavaScript 值
  - 核对 Skylog 报告的结构、单位和合计
  - 防止先开始的读取操作覆盖后来的选择
---

## 导入失败后，什么应该留下？ {#trial}

解压[课程下载包](web-programming-code.zip)，用浏览器打开 `project/index.html`。这次实验直接使用完整的报告查看器。两个带延迟执行标记的脚本依次运行。`project/model.js` 负责计算，`project/app.js` 负责控件、提示和页面显示。用文本编辑器同时打开这两个文件，边做实验边看代码。需要的文件都在本机。

切换到中文，点**打开 JSON**，选择 `examples/expected.json`。这就是 [Python 实践编程模块 5](../practical-python/module_05_ZH.html#streams) 生成的报告。输入 `西湖`，选择**按时长从长到短**。整份报告有三次观测，共 75 分钟。当前可见的一行有两次观测，共 45 分钟。条形仍占全长的 60%，因为分母是整份报告的总分钟数。

接下来从同一个文件夹依次选择以下文件。每次选择前，先预测结果。

| 文件 | 要核对的现象 |
| --- | --- |
| `malformed.json` | 页面提示语法有误。搜索内容、排序方式、当前报告的文件名和可见的 45 分钟都保留下来。 |
| `wrong-total.json` | 提示改为合计不一致。原来的数据仍在。 |
| `empty.json` | 有效的空报告替换原报告。搜索框清空，上方三个数都变成零。 |
| `alternate.json` | 新报告替换空报告。把页面上的合计与文件中的数值逐一核对。 |

**清除筛选**会保留当前报告。**恢复示例**还会更换数据来源。遇到错误时，天文社的同学可以修改文件，再次选择同一个文件。

## 从文件到值 {#parse}

访客通过[文件输入控件](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file)选择文件。`accept` 属性给文件选择器提供提示。查看器还会检查文件名是否以 `.json` 结尾，忽略大小写。一个名为 `night.json` 的文件里照样可能写着购物清单。查看器直接在本机读取文件，一次将整个文件读入内存，所以这次练习请用小报告。

```javascript
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileInput.value = ""; // Allow another attempt with the same filename.
  if (file) loadFile(file);
});
```

监听器先保存对第一个所选文件的引用，再清空输入控件。清空控件不会删除磁盘上的文件。如果没有选中文件，监听器就不发起读取。

跟着 `loadFile` 看三步转换。

1. [`file.arrayBuffer()`](https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer) 返回一个 **Promise**。这个对象代表一次操作的结果，刚拿到它时，操作可能还没结束。读取成功时会得到存放字节的缓冲区，读取失败时会收到错误。
2. 浏览器按 UTF-8 解码字节。“西湖”两个字占六个 UTF-8 字节。设置 [`fatal: true`](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal) 后，只要遇到解码错误，就停止这次导入。悄悄替换出错的字节可能会改变站名。
3. [`JSON.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) 把合法的 JSON 文本转换成 JavaScript 值。`[1,]` 末尾多了一个逗号，会触发语法错误。`[1]` 和 `null` 都能解析成功，却都不是 Skylog 报告。

## 数字看着合理就够了吗？ {#validate}

跟着模型文件中的 `reportError` 逐项检查。它用一个简短的键名表示发现的第一个问题，全部通过时返回 `null`。界面根据键名查找提示语。这样切换语言后，仍能说明刚才失败的原因。

| 检查项 | 为什么要检查 |
| --- | --- |
| 报告是对象，且含有 `stations` 数组 | 先检查容器，再读取内容。判断对象时，要单独处理数组和空值。 |
| 两个合计都是非负整数 | 没有站点的报告总次数和总分钟数都必须是零。 |
| 站名不能全是空白，也不能重复 | 用 `trim()` 判断站名是否为空白，用 `Set` 记住原样的站名。搜索时忽略大小写，判断站名是否相同时则区分大小写。 |
| 每站的次数和分钟数都是正整数 | 每次观测持续 1 到 1,440 分钟。三次观测的总时长应在 3 到 4,320 分钟之间。 |
| 各站数据之和与报告总计相符 | 筛选前，遍历完整的站点数组，重新计算**两个**合计。 |

每个数值都要在解析后用 [`Number.isSafeInteger`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) 检查。字符串 `"45"`、带小数部分的数（如 `45.5`）和大于 `9007199254740991` 的整数都不能通过。JavaScript 数值的精度有限。如果转换时已经舍入，事后检查无法还原原始文本中的每一位数字。

先看第一次提前返回。`!` 将真假颠倒。`||` 表示“或”，只要左侧已经为真，就跳过右侧。如果解析器返回空值，`reportError` 的第一项检查就会结束函数的执行，避免读取空值的属性。

```javascript
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

// Return the reason for rejection, or null when the entire report agrees.
function reportError(report) {
  if (!isRecord(report) || !Array.isArray(report.stations)) return "shape";
  if (!isCount(report.observations) || !isCount(report.minutes)) return "counts";

  const names = new Set();
  for (const row of report.stations) {
    if (!isRecord(row) || typeof row.station !== "string" || !row.station.trim()) {
      return "badName";
    }
    if (names.has(row.station)) return "duplicate";
    names.add(row.station);
    if (!isCount(row.observations) || !isCount(row.minutes) || row.observations < 1 || row.minutes < 1) {
      return "rowCounts";
    }
    if (row.minutes < row.observations || row.minutes > 1440 * row.observations) {
      return "duration";
    }
  }

  const sum = totals(report.stations);
  if (sum.observations !== report.observations || sum.minutes !== report.minutes) {
    return "mismatch";
  }
  return null;
}
```

假设两行的站名分别为 `West` 和 `west`。两个字符串不完全相同，所以都能通过站名检查。如果第二行的站名也是 `West`，处理第一行时就已经把这个名字记了下来。处理第二行时还没开始求和，函数就返回了 `"duplicate"`。即使文件中所写的合计与各行之和一致，重复的站名也会导致报告被拒绝。

::: example 合计能证明每次观测都合规吗？ nocheck
某站两次观测共 45 分钟，能通过时长检查。原始记录可能是 25 分钟和 20 分钟，也可能是 45 分钟和零分钟。只有查看原始记录才能区分这两种情况。查看器检查合计有没有可能成立，Python 读取程序则逐条检查原始记录。
:::

## 先发起的读取也可能最后完成 {#revision}

`async` 函数执行到 [`await`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await) 时可以暂停。这一次调用在等待字节的同时，浏览器还能响应新的选择。先发起的读取反而可能最后完成。读取成功时，表达式 `await file.arrayBuffer()` 的值就是缓冲区。若 Promise 被拒绝，就在这个表达式处抛出错误。阅读项目时，把下面两个函数放在一起看。

```javascript
function rejectImport(reason) {
  problem = reason;
  state = "error";
  showStatus();
}

async function loadFile(file) {
  // A newer choice or a reset invalidates this read, including any late error.
  const mine = ++revision;
  if (!file.name.toLowerCase().endsWith(".json")) return rejectImport("file");
  state = "loading";
  showStatus();

  let candidate;
  try {
    const bytes = await file.arrayBuffer();
    if (mine !== revision) return;
    const source = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    candidate = JSON.parse(source);
  } catch (error) {
    if (mine !== revision) return;
    return rejectImport(error instanceof SyntaxError ? "json" : "read");
  }
  const error = reportError(candidate);
  if (error) return rejectImport(error);

  // Commit only after parsing and validating the entire file.
  report = candidate;
  filename = file.name;
  state = "ready";
  clearFilters();
  showStatus();
}
```

分两遍读这段代码。第一遍假设文件有效，沿着执行路径走到最后五条语句。第二遍假设文件的合计有误。调用 `rejectImport` 会更新提示，随后函数返回，不会执行替换当前报告的赋值语句。

共享计数器 `revision` 从零开始。`const mine = ++revision` 用前置自增，先加一，再为本次调用单独保存这个新值。先启动 A，再启动 B，两次调用分别记住 1 和 2。假设 B 先完成。它保存的版本号和共享计数器的值都是 2。等到 A 完成，`mine !== revision` 比较的是 1 和 2。函数提前返回，丢弃过期结果。恢复示例时，计数器也会加一。

`try` 块中的操作如果抛出错误，程序会转到 `catch`。`error instanceof SyntaxError` 用来判断是否为语法错误。问号后面有两个提示键名，条件成立时选第一个，否则选第二个。先前的读取也可能很晚才报错。如果 A 读取字节失败，程序根本不会执行紧接在读取操作之后的比较。若漏掉第二次比较，A 的错误就可能覆盖 B 导入成功的提示。版本号检查可以阻止过期结果更新页面，底层的读取操作仍然可以完成。

::: widget name=report-import
先把滑块移回零，从 75 分钟的示例开始。文件有效时，A 有 30 分钟，B 有 45 分钟。逐步查看文件的选择和读取结果。分别在核对版本号和跳过检查的情况下，从事件 3 前进到事件 4。然后让 B 的合计出错，或让 A 最后报错。除了分钟数，还要观察提示的变化。
:::

假设 B 出错时，A 还在读取。页面保留原来 75 分钟的示例。即便 A 随后成功，也不能悄悄换成访客已放弃的文件。只有最后选中的文件成功通过检查，才会执行赋值 `report = candidate`。随后 `clearFilters()` 会重新显示数据。若最后选中的文件导入失败，只有状态提示改变。在 HTML 中找找 `role="status"`。有了这个标记，辅助技术可以在键盘焦点不动的情况下播报提示。

## 练习 {#exercises}

:::: exercise 哪一项检查先失败？ {#ex-6-1} ★
比较 `{"minutes":75,}` 和 `{"minutes":75}`。解析器能读懂哪一个？它们能替换示例吗？
::: solution
第一段末尾多了一个逗号，解析失败。第二段是合法的对象，却缺少站点数组。第一项结构检查就会拒绝它，程序还没有走到检查总次数是否缺失的那一步。两次都保留示例。
:::
::::

:::: exercise 核对整份报告 {#ex-6-2} ★★
第一行有一次观测，时长 30 分钟，第二行有两次，共 45 分钟。文件写的合计是两次、45 分钟。某个搜索词恰好只会显示第二行。查看器该接受这个文件吗？如果把总分钟数改成 75 呢？
::: solution
报告描述的是所有记录，一共三次观测、75 分钟。文件中的合计只与筛选后的视图一致。改正分钟数只解决了一个问题，总次数仍少一次，所以文件依然不能通过检查。
:::
::::

:::: exercise 先恢复示例，后收到错误 {#ex-6-3} ★★★
刚打开页面，先启动 A，再启动 B。B 读取成功，共 45 分钟。此时恢复示例，随后 A 读取失败。页面应该显示什么？哪一次比较起了保护作用？
::: solution
A 记住 1，B 记住 2。页面一度显示 B 的 45 分钟。恢复示例后，计数器增至 3，页面显示 75 分钟。A 的读取失败，程序转到错误处理分支。A 保存的 1 与当前的 3 不同，于是函数在显示错误之前就返回。页面上留下示例及正常提示。
:::
::::

## 自测 {#quiz}

```quiz
? 哪一步能验证文件中的总分钟数与各站记录相符？
- [ ] 选择扩展名为 JSON 的文件
- [ ] 解析文本
- [x] 累加各站的分钟数，再与文件中的总计比较
> 解析器了解的是语法。字段之间应满足的关系由 Skylog 规定。

? 等待文件读取时，执行到 await 会怎样？
- [x] 浏览器可以处理另一次文件选择。
- [ ] 整个浏览器都停下来，直到字节到达。
- [ ] 先前的每一次读取都会取消。
> 暂停的是这一次调用。第一次调用恢复执行之前，第二次就可以开始。

? 最后选中的文件未通过校验。哪一部分应该立即改变？
- [ ] 当前报告名和全部合计
- [x] 说明失败原因的状态提示
- [ ] 原来各行的顺序
> 原来的报告和筛选条件仍然对应一个可用的视图。状态提示说明了新文件为何未能替换它。
```
