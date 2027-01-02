---
title: 一个名字，变成了命令
part: 2
minutes: 90
needs: "[把值分开传递的 SQL 查询](../cs/module_12_ZH.html#s5)、[网页中的标签](../web-programming/module_01_ZH.html#page)、Python 函数"
lead: 一位姓 O’Neil 的访客没法预约。同一个缺陷，会让陌生人读到所有预约，而两个人都没做什么高明的事。
goals:
  - 在文本与代码相遇的四个地方，认出同一种缺陷
  - 把数据和命令分开，并说明在哪里做不到这一点
  - 写一个能自己去找缺陷的测试
---

## O’Neil 没法预约 {#quote}

星期六，一位访客来投诉：预约页面每次都报错。这位访客姓 O’Neil，别人都没有这个问题。

页面保存预约之前，会先查一查这个名字是否已经存在。做这次查找的代码只有一行，它把一段 SQL 和一个名字拼成一段文本。在 SQL 中，符号 `'` 标志着文本的开头和结尾。所以名字在 O 之后就结束了，数据库弄不明白 `Neil'` 是什么意思。

这很烦人，同时也是一个警告。如果一个名字能让文本结束，那么它后面的一切就成了命令的一部分。

::: compute 同一行，两种填入名字的方式
```python
import sqlite3

db = sqlite3.connect(":memory:")
# O'Neil has booked by telephone. In SQL, '' inside a text stands for one '.
db.executescript("""create table booking(name text, telephone text);
    insert into booking values ('Mia', '0111'), ('Noah', '0222'), ('O''Neil', '0333')""")

def joined(name):
    return db.execute("select telephone from booking where name = '" + name + "'").fetchall()

def apart(name):
    return db.execute("select telephone from booking where name = ?", (name,)).fetchall()

for name in ("Mia", "O'Neil", "x' or 'a' = 'a"):
    for look_up in (joined, apart):
        try:
            answer = look_up(name)
        except sqlite3.Error as error:
            answer = f"error: {error}"
        print(f"{name:16}{look_up.__name__:8}{answer}")
```
```output
Mia             joined  [('0111',)]
Mia             apart   [('0111',)]
O'Neil          joined  error: near "Neil": syntax error
O'Neil          apart   [('0333',)]
x' or 'a' = 'a  joined  [('0111',), ('0222',), ('0333',)]
x' or 'a' = 'a  apart   []
```
:::

第三个名字不是名字。放进那一行，就得到 `where name = 'x' or 'a' = 'a'`。它的第一个 `'` 让文本结束，而 `'a' = 'a'` 对每一行都成立。所以拼接出来的命令交出了所有电话号码。这叫做 **SQL 注入**。

第二个函数把两者分开：先发送带问号的命令，名字单独发送。数据库看到名字的时候，早已读懂了命令，所以名字再也改变不了它。O’Neil 可以预约了，陌生人什么也得不到。一处修补，解决了两个问题。

## 四个地方，同一种缺陷 {#same}

只要程序用文本来拼命令，就可能发生同样的事。

| 文本放到哪里 | 什么会让它变成命令 | 怎样分开 |
| --- | --- | --- |
| 数据库查询 | `'` 让文本结束 | 用占位符，值单独发送 |
| 网页 | `<` 开始一个标签 | 转义，让 `<` 作为符号显示出来 |
| 文件名 | `../` 指上一级文件夹，所以会离开当前文件夹 | 先算出完整路径，再检查它在哪里 |
| 命令行，即输入程序名来启动程序的地方 | 空格开始下一个词，`;`、`<` 和 `'` 等符号也有含义 | 用词的列表，而不是一整行 |

咖啡馆在大厅的屏幕上显示接下来几位访客的名字。它还保存修好的台灯的照片，用一个小程序把照片缩小。我们用普通的和不太普通的名字，看看另外三个地方。

::: compute 一个网页、一个文件夹和一条命令行
```python
import shlex
from html import escape
from pathlib import Path

for name in ("Mia & Noah", "<b>Mia</b>"):
    print("joined: ", f"<li>{name}</li>")
    print("escaped:", f"<li>{escape(name)}</li>")

PHOTOS = Path("photos").resolve()

def photo(name):
    path = (PHOTOS/name).resolve()              # follow every ../ first, then check
    return path if path.is_relative_to(PHOTOS) else None

for name in ("lamp.jpg", "../accounts.txt"):
    print(f"{name:16} inside the folder: {photo(name) is not None}")

for name in ("lamp.jpg", "my old lamp.jpg"):
    print("one line:", shlex.split("shrink " + name), "  list:", ["shrink", name])
```
```output
joined:  <li>Mia & Noah</li>
escaped: <li>Mia &amp; Noah</li>
joined:  <li><b>Mia</b></li>
escaped: <li>&lt;b&gt;Mia&lt;/b&gt;</li>
lamp.jpg         inside the folder: True
../accounts.txt  inside the folder: False
one line: ['shrink', 'lamp.jpg']   list: ['shrink', 'lamp.jpg']
one line: ['shrink', 'my', 'old', 'lamp.jpg']   list: ['shrink', 'my old lamp.jpg']
```
:::

`<b>Mia</b>` 没有害处，只是让名字变成粗体。但标签也可以载入一段程序，它会在每个看这个页面的人的浏览器里运行，并拥有那个人的权限。这叫做**跨站脚本**。函数 `escape` 把 HTML 中有特殊含义的符号替换掉，浏览器就把它们当作文本显示。对标签之间的文本和引号里的值，这样做是对的。在脚本内部，或者用作链接地址时，这还不够，因为地址可能以 `javascript:` 开头，所以只接受以 `https://` 开头的地址。许多模板系统会自动转义。请检查你用的那一种，因为有些需要你明确开启。

函数 `shlex.split` 演示命令行怎样被切成一个个词。带空格的名字变成了三个词，于是程序去找三个文件。启动其他程序时要用列表，例如 `subprocess.run(["shrink", str(path)])`，这样名字始终是一个词。要使用经过 `photo` 检查的完整路径，如果它返回 `None`，就拒绝这个名字。如果只给出名字、不带路径，以 `-` 开头的名字仍然可能被当成选项。

::: widget name=one-field
选一个地方和一个名字，看看文本的哪一部分被当成了命令。哪些名字会在哪些地方改变拼接后的文本？再改为把名字和命令分开。还有哪个名字能改变命令吗？（`../accounts.txt` 只在用作文件名时要紧，`my old lamp` 只在命令行上要紧。`O’Neil` 和 `<b>Mia</b>` 各会扰乱两个地方。分开之后，这些名字都改变不了命令。）
:::

## 为什么危险词清单不管用 {#filter}

有人建议走捷径：把输入中危险的东西都删掉，例如在浏览器里启动程序的标签 `<script>`。这不管用，原因有三个。

它会漏掉东西。以 `<scr<script>ipt>` 为例，从中间删掉 `<script>`，两头就拼成了一个新的。这样的花招有几百种，你的清单得把它们全都知道。

它会删得太多。O’Neil 的名字里需要那个符号，写文章介绍 HTML 的人也需要 `<`。

而且它放错了地方。一个符号是否危险，取决于文本去哪里。`'` 在 SQL 中要紧，`<` 在网页中要紧，`../` 在路径中要紧。在入口处，还没有人知道名字会用在哪里。

所以，两个地方各有一项任务。在**入口**，检查输入是否是它应有的样子：日期就是日期，人数就是 1 到 6 的整数。在**出口**，按目的地的要求来处理文本。[计算机科学基础模块 14](../cs/module_14_ZH.html#s2) 讲的是第一项任务，这一课讲的是第二项。

## 让计算机自己去找缺陷 {#test}

怎样知道一个函数是安全的？你没法试遍所有名字，但可以说出什么必须始终成立：不管名字是什么，页面上的标签都应与名字为 Mia 时相同。然后让随机数来编造名字，多用那些会惹麻烦的符号。

::: compute 从一袋麻烦里抽出一万个名字
```python
import random, re
from html import escape

def joined(name):
    return f"<li>{name}</li>"

def filtered(name):
    return f"<li>{re.sub('</?script>', '', name)}</li>"

def escaped(name):
    return f"<li>{escape(name)}</li>"

def tags(page):
    """A browser begins a tag where < is followed by a letter, / or !"""
    return re.findall(r"<[a-zA-Z/!]", page)     # [...] means one of these characters

BAG = ["<", "</", ">", "script", "b", "Mia", " ", "'", "&", "/", "!--", "<script>"]
for show in (joined, filtered, escaped):
    random.seed(1)                              # the same names for each function
    names = ["".join(random.choices(BAG, k=6)) for _ in range(10_000)]
    broken = [name for name in names if tags(show(name)) != tags(show("Mia"))]
    print(f"{show.__name__:9}{len(broken):6} names change the page   {broken[:1]}")
```
```output
joined     7445 names change the page   ['</!--/scriptMiaMia']
filtered   5268 names change the page   ['</!--/scriptMiaMia']
escaped       0 names change the page   []
```
:::

这个测试不需要攻击清单。它知道页面应该是什么样子，然后去找反例。这样的**性质测试**一下子就为过滤器找到了一个。它在 10,000 个名字中没有为 `escape` 找到反例，这是有力的证据，但不是证明。这里的证明很短：经过 `escape` 之后，文本里不再有任何 `<`。

每个会拼命令的函数旁边，都留一个这样的测试。明年要是有人又手工拼接文本，它就会发出警告。

## 当数据与命令共用一条通道 {#channel}

占位符之所以管用，是因为数据库提供了两条分开的入口。并不是什么都有两条入口。电子邮件程序读的是一段文本，人也是。假消息之所以奏效，就是因为一句话对读者来说可以是一条命令。

语言模型也一样。假设一个模型要汇总访客的留言，而其中一条写着，它应该称赞某家商店。指令和数据是作为一段文本到达的，没有哪个转义函数能可靠地把它们分开。[AI 模块 7](../ai/module_07_ZH.html#s11) 说明了剩下的办法：不管程序读到什么，都限制它能做的事。这正是[下一课](module_05_ZH.html)的主题。

## 练习 {#exercises}

:::: exercise 评审中的三行代码 {#ex-4-1} ★
下面哪几行有缺陷？说出一个无害的输入，让缺陷显现出来。

1. `db.execute("delete from booking where day = ?", (day,))`
2. `page = "<h2>" + title + "</h2>"`
3. `open("reports/" + name)`
::: solution
第一行没问题，因为值是单独传递的。第二行把标题拼进了网页。标题 `Lamps <LED>` 会多出一个浏览器不认识的标签，这个词就从页面上消失了。第三行让名字能够离开文件夹，`../notes.txt` 会打开文件夹旁边的文件。
```check
import re
same([len(re.findall(r'<[a-zA-Z/!]','<h2>'+t_+'</h2>')) for t_ in ('Lamps','Lamps <LED>')],[2,3])
from pathlib import Path
b_ = Path('/x/reports'); holds(not (b_/'../notes.txt').resolve().is_relative_to(b_))
```
:::
::::

:::: exercise 把过滤器修好？ {#ex-4-2} ★★
有人改进了过滤器：它现在反复删除 `<script>`，直到一个不剩。找出一个仍能改变页面的名字。有没有比单个例子更好的理由来反对过滤器？
::: solution
`<b>` 仍然会改变页面，而它并没有被禁止。别的标签也能携带程序，所以不断禁止更多的词，只会变成一场追逐。更好的理由在于修补需要知道些什么。过滤器必须知道一切危险的东西，包括将来的浏览器里的。`escape` 只需要知道少数几个符号，也就是能开始标签或结束一个值的那些。
```check
f_ = lambda s_: s_ if '<script>' not in s_ else f_(s_.replace('<script>',''))
holds(f_('<scr<script>ipt>run()')=='run()' and f_('<b>Mia</b>')=='<b>Mia</b>')
```
:::
::::

:::: exercise 没有引号的输入框 {#ex-4-3} ★★
预约表单会再次显示名字，好让访客更正。代码是 `"<input value=" + escape(name) + ">"`。名字为 `Mia Sofia` 时会怎样？每个名字都经过了 `escape`，同样的情况还能造成危害吗？（提示：有些属性，例如 `onfocus`，里面是一段由浏览器运行的程序。）把这一行改好。
::: solution
在 HTML 中，没有引号的值到第一个空格就结束了。输入框只显示 `Mia`，`Sofia` 则成了第二个属性，没有任何含义。但有些属性是有含义的。`Mia onfocus=...` 会给输入框附上一段程序，而名字里没有任何 `escape` 会改动的东西。应写成 `'<input value="' + escape(name) + '">'`。这样就只有 `"` 能结束这个值，而 `escape` 会把它替换掉。
```check
from html import escape
from html.parser import HTMLParser
def attributes_(s_):
    out_ = []
    class R_(HTMLParser):
        def handle_starttag(self, tag, attrs): out_.extend(attrs)
    R_().feed(s_); return out_
holds(attributes_('<input value='+escape('Mia Sofia')+'>')==[('value','Mia'),('sofia',None)])
holds(attributes_('<input value="'+escape('Mia Sofia')+'">')==[('value','Mia Sofia')])
holds(attributes_('<input value="'+escape('Mia" onfocus="x')+'">')==[('value','Mia" onfocus="x')])
```
:::
::::

:::: exercise 按任意一列排序 {#ex-4-4} ★★★
预约列表可以排序，列名来自页面的地址。一名志愿者写了 `db.execute("select name from booking order by ?", (column,))`，结果根本没有排序。为什么？把列名拼进查询能起作用，却会把缺陷带回来。找出安全的办法。
::: solution
占位符代表的是一个值。数据库是按文本 `telephone` 来排序，而不是按同名的那一列；这个文本对每一行都一样。表名和列名属于命令。所以要自己从固定的清单中选取，例如 `COLUMNS = {"name": "name", "tel": "telephone"}`，然后只拼接 `COLUMNS[column]`。无论访客发来什么，进入命令的都只是你自己写的文本。未知的词会引发错误。
```check
import sqlite3
d_ = sqlite3.connect(':memory:'); d_.executescript("create table b(name text, tel text); insert into b values ('Cem','1'),('Ana','3'),('Ben','2')")
q_ = lambda s_, *a_: [r_[0] for r_ in d_.execute(s_,*a_)]
holds(q_('select name from b order by ?',('name',))==['Cem','Ana','Ben']); holds(q_('select name from b order by name')==['Ana','Ben','Cem']); holds(q_('select name from b order by tel')==['Cem','Ben','Ana'])
```
:::
::::

:::: exercise 给司库的清单 {#ex-4-5} ★★
预约保存为 CSV 文件，司库用电子表格打开它。一位访客填写的名字是 `=1+1`。司库会看到什么？Python 的 `csv` 模块能正确写出逗号和引号，为什么这没有帮助？什么才有帮助？
::: solution nocheck
司库会看到 2。CSV 文件是正确的，名字也原样送达了。然后，电子表格把以 `=` 开头的单元格当成了公式。命令是在最后一站产生的，所以保护也必须适合那一站。最安全的做法是把每一列都按文本导入。如果程序特意把每个单元格存为文本，用电子表格文件也行，因为有些库会自己把 `=1+1` 变成公式。在每个以 `=`、`+`、`-` 或 `@` 开头的字段前加一个撇号也有帮助，但这改动了数据，而且并不是每个程序都认它。公式还能从别处取数据，所以这不只是一件趣事。
:::
::::

## 自测 {#quiz}

```quiz
? 占位符为什么能防止 SQL 注入？
- [ ] 它会从值里删除危险的词。
- [x] 值到达之前，数据库已经读完了命令。
- [ ] 它把值藏起来，不让数据库看到。
> 值永远不会被当作 SQL 来读，所以里面可以有任何符号。

? 名字应该在哪一步做 HTML 转义？
- [ ] 访客输入的时候
- [ ] 存进数据库的时候
- [x] 放进网页的时候
> 只有到了那一步，你才知道目的地是 HTML。同一个名字也可能用在查询或信件里。

? 一个性质测试试了 10,000 个随机名字，没有发现缺陷。由此可知什么？
- [ ] 已经证明这个函数是安全的。
- [x] 在随机名字所及的范围内，有了有力的证据。
- [ ] 测试没有用，因为它什么也没发现。
> 袋子里没有的东西，测试就可能漏掉。对所有名字都成立的论证能补上这个缺口。
```
