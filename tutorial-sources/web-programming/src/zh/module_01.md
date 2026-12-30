---
title: 用 HTML 编写观测报告
part: 1
minutes: 60
needs: 纯文本编辑器和浏览器
lead: 天文社在两个站点做了三次观测。请编写一个页面，让读者即使一次只听到一个表格单元格的内容，也能弄清楚 45 代表什么。
goals:
  - 将本地网页保存为 UTF-8 文件，设置文档标题、语言和页面主标题
  - 用行表头和列表头说明每个观测统计值的含义
  - 把标签与控件关联起来，测试浏览器自身提供的功能
---

## 从一个空文件开始 {#file}

新建文件夹 `skylog-page`。用纯文本编辑器在该文件夹下创建 `index.html`。如果想了解如何用 VS Code 新建网页，可以参考 [Git 第 3 课](../git/lesson_03_ZH.html#page)。本课可以在本地完成，无需登录账号、启动服务器或安装 Git。

在第一行输入 `<!doctype html>`，第二行输入 `<h1>Observation report</h1>`。以 UTF-8 编码保存。用浏览器打开文件，例如把它拖到空白标签页中。你应该会看到一个大标题。把“report”改成“log”，保存并刷新标签页。如果页面没变，请核对地址栏中的文件路径是否与正在编辑的文件一致。如果看到的是尖括号，检查文件名是否多了一层扩展名，例如 `index.html.txt`，并确认自己用的是纯文本编辑器。

HTML 描述文档由哪些部分组成。开始标签 `<h1>` 标出主标题的起点，结束标签 `</h1>` 标出终点。两者之间的文字属于这个标题。浏览器将文本文件解析成一棵由元素组成的树。在刚才的小实验中，浏览器可以推断出几个省略的元素。接下来，我们把结构完整写出来。

## 组装观测报告 {#page}

用下方的完整文件替换刚才的内容。数据来自 Python 实践编程课程中 Skylog 项目的示例文件 `expected.json`。即使没学过 Python 或 JSON，也可以直接输入这两行数据。名为 Ridge, West 的站点有**一次**观测，逗号是站点名称的一部分。

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog · Observation report</title>
</head>
<body>
  <main>
    <h1>Observation report</h1>
    <p id="summary">3 observations · 75 minutes</p>

    <p id="note">Preview only. The controls do not change the table yet.</p>
    <div class="filters">
      <div>
        <label for="search">Find a station</label>
        <input type="search" id="search" aria-describedby="note">
      </div>
      <div>
        <label for="sort">Order</label>
        <select id="sort" aria-describedby="note">
          <option value="original">Report order</option>
          <option value="name">Name</option>
          <option value="minutes">Most minutes first</option>
        </select>
      </div>
    </div>

    <table>
      <caption>Observations and minutes by station</caption>
      <thead>
        <tr>
          <th scope="col">Station</th>
          <th scope="col">Observations</th>
          <th scope="col">Minutes</th>
        </tr>
      </thead>
      <tbody id="rows">
        <tr><th scope="row">Ridge, West</th><td>1</td><td>30</td></tr>
        <tr><th scope="row" lang="zh-Hans">西湖</th><td>2</td><td>45</td></tr>
      </tbody>
    </table>
  </main>
</body>
</html>
```

保存并刷新。在浏览器标签页上找文档标题，在网页里找主标题。你应该会看到两行数据，表格上方还有一行汇总。分两步核对加法。观测次数为 $1+2=3$，总时长为 $30+45=75$ 分钟。若数的是站点，则只有两个。汇总数字是你写进去的文字，修改单元格不会让它们自动更新。

[课程下载包](web-programming-code.zip)的 `lessons/01/` 中有一份原始示例。请保留自己的练习文件夹。另一个文件夹 `project/` 存放的是完整的双语查看器。

## 各类信息应该放在哪里？ {#document}

文档类型声明让浏览器采用标准模式。最外层的 `html` 元素包含两大部分。`head` 存放网页的相关信息，`body` 包含可见的报告。报告中的 `main` 标出主要内容。`p` 表示段落，`div` 把多个元素归为一组，本身没有特殊含义。用缩进表示各组包含哪些子元素。

| 文件中的写法 | 作用 | 快速测试 |
| --- | --- | --- |
| `<meta charset="utf-8">` | 声明字符编码 | 检查“西湖”能否正确显示 |
| `<title>` | 给文档命名 | 只修改标签页上的标题 |
| `<h1>` | 标出网页里的主标题 | 只修改网页内可见的标题 |

把[编码声明](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta)放在文件开头附近，确保它全部位于前 1,024 个字节之内。声明告诉浏览器如何解读字节，无法把用错误编码保存的文件自动转成 UTF-8。第二个 `meta` 元素为下一课的移动端布局设置视口。

**属性**写在开始标签中，提供额外信息。示例网页使用英语，[语言属性](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/lang) `lang="en"` 指明主要语言，便于语音软件选择读音。站点名称所在的表头用 `lang="zh-Hans"` 将局部语言改为简体中文。若把整个网页译成中文，也要修改最外层的语言属性，并给保留的英文段落标上英语。单改语言代码不会翻译文字。

## 从两个方向读懂表格 {#table}

从 `table` 元素看起。`caption` 给表格命名，`thead` 把表头行归为一组，`tbody` 把数据行归为一组。每个 `tr` 表示一行。`th` 用作一组单元格的表头，`td` 存放普通数据。在这张简单的表格中，[表头的作用范围](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/th)指明了读表的方向。

找到 45。沿这一列向上看，标有 `scope="col"` 的列表头为 Minutes（分钟）。沿这一行向左看，标有 `scope="row"` 的行表头为西湖。合起来就是西湖站点共观测了 45 分钟。只把文字加粗无法表达这种表头关系。试着用同样的方法解释 1。

::: widget name=cell-headers
选中第二行数据和 Minutes 列。保持行号不变，把站点顺序颠倒。先预测哪个表头会变，哪个会保持不变。
:::

第二行数据现在属于 Ridge, West，数值变为 30。列的含义仍是分钟。这里的顺序变化只发生在示意图中，你电脑上的文件没有变化。

## 给每个控件起个名字 {#labels}

`input` 用于输入搜索词，`select` 提供三个选项，每项都是一个 `option`。最后一项显示的文字是“Most minutes first”，供程序读取的 `value` 是 `minutes`。两个控件都能在没有脚本时接受操作。让报告随之变化还需要额外的步骤。

同一个文档中的 `id` 必须唯一。写有 `for="search"` 的[显式标签](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/label)指向 `id="search"`。点击“Find a station”这几个词，再输入“West”。文字应当出现在搜索框中。排序控件以同样的方法关联 `sort`。两个控件都通过 `aria-describedby="note"` 关联了预览说明，让读者除了标签外还能获得补充解释。

CSS 选择器 `#search` 和 `#sort` 分别指向这两个控件。在模块 4 中，我们会用 `#summary` 更新汇总文字，用 `#rows` 单独替换数据行。井号属于按 ID 查找元素的选择器。这个文件中的 ID 值本身不带井号。

换一个排序选项。选中的项目变了，表格行序却没变，这是当前网页的预期行为。[模块 2](module_02_ZH.html) 将改进布局。模块 3 至 5 将介绍如何计算汇总、更新页面，让读者通过控件改变显示结果。

## 练习 {#exercises}

:::: exercise 找到正确的修改位置 {#ex-1-1} ★
同伴想把标签页标题改成“Skylog · Friday”，同时保持网页里的标题不变。应该修改哪段文字？如何核对？
::: solution
只修改 `title` 中的文字。保存并刷新。先看标签页，再看网页中的 `h1`。浏览器将这两个元素用于不同的场合。
:::
::::

:::: exercise 标签为什么没有指向搜索框？ {#ex-1-2} ★★
一个控件写着 `id="search"`，它外面的独立标签却写着 `for="#search"`。直接在框内输入文字没有问题。为什么点击标签可能无法选中控件？请修复并说明测试方法。
::: solution
浏览器直接把属性值与 ID 比较。多出的井号让两个名字不再相同。改回 `for="search"`，并确保只有一个元素使用这个 ID。点击标签，不要再点击输入框，直接打字。文字应当出现在框内。
:::
::::

:::: exercise 增加第三个站点 {#ex-1-3} ★★★
Hill 站有两次观测，共 12 分钟。表格和汇总要如何修改？新行需要几个数据单元格？
::: solution
新建一个 `tr`，把它追加到 `tbody` 末尾。用 `th` 写 Hill，设置 `scope="row"`，再用两个 `td` 分别写 2 和 12。这一行有三个单元格，其中两个是数据单元格。保留原有的列表头。把汇总更新成 $3+2=5$ 次观测和 $75+12=87$ 分钟。继续学习前请恢复原来的两行数据，并把汇总改回三次观测、75 分钟。
:::
::::

## 自测 {#quiz}

```quiz
? 怎样帮助语音软件朗读一段用其他语言写的文字？
- [ ] 放大标题
- [x] 给这段文字设置相应的 `lang`
- [ ] 再加一个文档标题
> 局部指定的语言会覆盖从外层文档继承的语言。

? 哪一对表头能解释数值 2？
- [ ] Ridge, West 和 Minutes
- [ ] 西湖和 Minutes
- [x] 西湖和 Observations
> 沿行找到站点，沿列找到统计量。

? 为什么输入 West 后两个站点仍然可见？
- [x] 尚未加入筛选功能
- [ ] 站名中的逗号把单元格拆开了
- [ ] 搜索框会忽略字母
> 控件能够接受文字，还需要代码把文字与站名进行比较并更新数据行。
```
