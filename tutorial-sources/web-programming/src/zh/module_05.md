---
title: 筛选和排序后，站点还能找回来吗？
part: 2
minutes: 65
needs: 模块 4 和浏览器
lead: 清空搜索框时，被滤掉的站点应该重新出现。保留原始记录，每次操作后重新计算要显示哪些行。
goals:
  - 区分原始报告和当前可见的记录
  - 手算筛选结果并跟踪数值比较函数
  - 更新表格和合计，同时让键盘焦点停在合适的位置
---

## 另一个站点去哪儿了？ {#source}

天文社的同学输入`西湖`，页面显示一个站点、两次观测，共 45 分钟。删掉这两个字，页面上仍然只有一个站点。重新加载页面，两个站点又都回来了。两次搜索之间，程序丢掉了什么信息？

一种可能的原因是 `report.stations = report.stations.filter(row => row.station.includes("西湖"))`。第一次筛选取出了一个子集，紧接着的赋值又用这个子集替换了以后每次搜索的输入。即使放宽条件，也找不回已被排除的记录。每次筛选都应该从**原始报告**出发。当前可见的记录只是临时结果。

打开[下载包](web-programming-code.zip)中的 `lessons/05/index.html`，或复制一份[模块 4](module_04_ZH.html) 的代码继续修改。同一个 `render` 函数能够显示任意长度的数组。每次调用时，它都要替换旧的表格行，并把实际显示的那份数组交给 `totals`。

## 让键盘也能操作控件 {#controls}

在复制的页面中，用下面的代码替换标题和合计段落之间的标签及禁用的控件。每个 ID 只出现一次。把合计段落中的 `aria-live="polite"` 换成 `role="status"`，让屏幕阅读器能在焦点留在输入框的同时播报新的合计。

```html
<label for="search">Station contains</label>
<input id="search" type="search">
<label for="sort">Order</label>
<select id="sort">
  <option value="original">Report order</option>
  <option value="name">Name</option>
  <option value="minutes">Most minutes first</option>
</select>
<button id="clear" type="button">Clear filters</button>
```

即使已经输入文字，标签仍能说明控件的用途。按 Tab 键在控件间移动。等接好脚本，按钮才能清空搜索框。浏览器自带的按钮既可以用鼠标点击，也可以用键盘激活。如果以后把这些控件放进表单，显式指定 `type="button"` 可以避免意外提交。

在模块 4 的延迟执行脚本之后加上 `<script src="filters.js" defer></script>`。两者都是普通外部脚本。前一个脚本提供 `report` 和 `render`。将下面的代码保存为同一目录下的 `filters.js`。

## 计算要显示的记录 {#filter}

```javascript
function visibleStations(report, query, order) {
  const term = query.toLowerCase();
  const matches = report.stations.filter(
    row => row.station.toLowerCase().includes(term)
  );
  if (order === "minutes") {
    matches.sort((a, b) => b.minutes - a.minutes);
  } else if (order === "name") {
    matches.sort((a, b) => {
      if (a.station < b.station) return -1;
      if (a.station > b.station) return 1;
      return 0;
    });
  }
  return matches;
}

const search = document.getElementById("search");
const sort = document.getElementById("sort");

function refresh() {
  const rows = visibleStations(report, search.value, sort.value);
  render(rows);
}

search.addEventListener("input", refresh);
sort.addEventListener("change", refresh);
document.getElementById("clear").addEventListener("click", () => {
  search.value = "";
  sort.value = "original";
  refresh();
  search.focus();
});
refresh();
```

[`filter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) 的第一个参数是一个函数，每处理一个站点就调用一次。箭头函数 `row => ...` 声明了一个参数，返回箭头右侧表达式的值。结果为真就保留这一行。新数组中的元素仍然引用原来的站点对象。这里可以放心调整数组的顺序。要是通过其中一个引用修改站点的 `minutes`，原始数据也会改变。

[`includes`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes) 按字面查找子串。程序把查询词和站名都转为小写，因此 `WEST` 能匹配 `Ridge, West`。任意字符串都包含空串，所以清空输入框就能选中所有行。这里保留空格，因为搜索逗号后接一个空格在这份报告里很有意义。仅仅转为小写还不能处理所有语言的大小写习惯，也无法识别一个带重音的字母的所有编码方式。

## 比较结果的含义 {#sort}

[`sort`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) 会重新排列调用它的数组中的元素。比较 `a` 和 `b` 时，负数表示前者排在前面，正数表示后者排在前面。现代 JavaScript 要求排序稳定，因此比较结果为零时，两者的相对顺序保持不变。

假设第一个站点有 30 分钟，第二个有 45 分钟。要让总时长最大的排在最前面，计算 `b.minutes - a.minutes`，结果是 `15`，所以第二个站点应该排在前面。浏览器会选哪些元素来比较、总共比较几次，都无法预先确定。比较函数需要始终遵循同一个排序规则，并保持数据不变。按名称排序时，这段代码按照 UTF-16 码元比较字符串。这个顺序可以复现，但可能与读者习惯的字典顺序不同。

::: widget name=station-filter
先显示所有站点，按总时长从长到短排序。再搜索一个站名，清空查询词，最后恢复报告顺序。单独改变顺序会影响哪些量？
:::

只排序会改变各行的位置，两个合计都不变。筛选会改变参与合计的观测记录。没有匹配项时，求和从零开始，结果仍是零。

## 页面应该在什么时候更新？ {#events}

`querySelector("#search")` 接收 CSS 选择器。这里的 `getElementById("search")` 直接接收 ID 值。两种写法在这个页面上找到的都是同一个元素。

`addEventListener` 接受一个将来才调用的函数。传入 `refresh` 就是把这个函数交给浏览器。写成 `refresh()` 则会立即调用它，再把返回值传进去。监听器只需注册一次。每次重新渲染时，只改变结果，保留原来的控件。

在搜索框里，用户编辑文字或粘贴内容时会触发 [`input` 事件](https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event)。在下拉框中确认选项时会触发 [`change` 事件](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event)。代码中的赋值 `search.value = ""` 不会触发用户输入事件，所以清空按钮要显式调用 `refresh()`，再把焦点移回搜索框。

| 依次执行的操作 | 当前可见的站点，按显示顺序排列 | 观测次数 | 分钟数 |
|---|---|---|---|
| 打开示例 | Ridge, West，接着是西湖 | 3 | 75 |
| 选择按总时长降序排列 | 西湖，接着是 Ridge, West | 3 | 75 |
| 输入 `west` | Ridge, West | 1 | 30 |
| 继续输入 `x` | 无 | 0 | 0 |
| 激活清空按钮 | Ridge, West，接着是西湖 | 3 | 75 |

保存两个文件并刷新页面。按 Tab 键移到清空按钮上，再按回车键。直接打字，文字应当出现在搜索框里。在[模块 6](module_06_ZH.html) 中，新文件可以替换原始报告。我们将判断什么时候可以安全地执行替换。

## 练习 {#exercises}

:::: exercise 两种不同的零 {#ex-5-1} ★
一份有效报告不含任何站点。另一份有两个站点，但搜索时一个也没有匹配上。两者都显示零次观测。怎样在页面上区分它们？
::: solution
把当前可见的行数与 `report.stations.length` 对照。如果原始报告为空，显示“报告中没有站点”。如果是筛选的结果，显示“没有匹配项。清空搜索框即可查看两个站点”。只有在第二种情况下，清空搜索框才能看到更多行。
:::
::::

:::: exercise 找出改变原始顺序的排序 {#ex-5-2} ★★
有人为了省事，在查询词为空时直接返回 `report.stations`。如果在这个数组上直接排序，怎样测试才能发现问题？
::: solution
加载示例，保持搜索框为空，选择按总时长从长到短排序。再选择按报告顺序排列。如果西湖仍排在第一位，说明原始顺序已经丢失。两次检查合计都会通过，所以还要核对站点名称的顺序。
:::
::::

:::: exercise 按平均时长排序 {#ex-5-3} ★★★
写一个比较函数，按每次观测的平均时长降序排列。哪个站点排在最前？假设每个站点都至少有一次观测。
::: solution
使用 `(a, b) => b.minutes / b.observations - a.minutes / a.observations`。两个平均时长分别为 30 分钟和 22.5 分钟。尽管总时长较短，Ridge, West 仍然排在第一位。这两个平均值可以精确表示。对于其他报告，要考虑数值非常接近时是否需要单独规定排序规则。
:::
::::

## 自测 {#quiz}

```quiz
? 在本例中，哪一步创建了可供单独排序的新数组？
- [x] 在原始站点数组上调用 filter
- [ ] 给站点数组再取一个名字
- [ ] 将查询词转为小写
> 新数组可以独立排序。两个数组仍然共享站点对象。

? 两行记录的总时长都是 40 分钟，按分钟数比较时会发生什么？
- [ ] 接着比较它们的名称。
- [x] 比较函数返回零，排序时保留它们在输入中的相对顺序。
- [ ] 删除第二行。
> 两者之差为零。每次计算要显示哪些行时，起点都是报告中的顺序。

? 清空按钮通过赋值改变了两个控件。哪一步让页面上的合计也随之更新？
- [ ] 每次点击时都注册一个新的搜索监听器
- [ ] 把焦点移到表格里
- [x] 两次赋值结束后，调用同一个刷新函数
> 在代码里赋值不会模拟用户输入。
```
