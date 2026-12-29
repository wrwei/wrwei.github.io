---
title: 保存改动，回顾历史
lead: 修改你的网页，准确看清改了什么，保存更多快照，回看以前的快照，再丢弃一个你不想要的改动。
minutes: 40
needs: 第 3 课（已有一个提交的 `my-page` 仓库）
goals:
  - 用 `git diff` 查看你改了什么
  - 用 `git add .` 暂存相关改动，再把它们保存到同一次提交中
  - 用简短的形式列出历史记录，并查看某一个提交的内容
  - 先弄清 `git restore` 会从哪里恢复文件，再丢弃不需要的未暂存修改
  - 写出日后对你有帮助的提交信息
---

## 从上次停下的地方继续 {#start}

在 VS Code 中打开你的项目：**File**（文件）> **Open Folder...**（打开文件夹），选择 `my-page`。然后通过 **Terminal**（终端）> **New Terminal**（新建终端）打开终端，检查一切是否还是你上次离开时的样子：

```terminal
$ git status
On branch main
nothing to commit, working tree clean
```

在这里，“working tree clean”（工作区干净）表示 Git 没有要报告的改动。确认你在 `my-page` 中，当前分支是 `main`。如果看到了自己的其他改动，请先停下来，妥善保存这些工作，再跟着示例操作。用 `git log --oneline` 检查是否有第一个提交（commit）“Add my first web page”（添加我的第一个网页）。

::: tip
VS Code 会记住你打开过的文件夹。下次用 **File** > **Open Recent**（打开最近的文件）就能很快回到 `my-page`。
:::

## 修改你的网页 {#edit}

在 `index.html` 中加一句自我介绍。示例给出了整个文件，要加的那一行已经高亮。先保留示例文字，方便对照下面的输出。

如果完全按照第 3 课操作，而且没有其他要保留的修改，可以点击**复制**，再在 VS Code 的 `index.html` 中点一下。按 <kbd>Ctrl</kbd>+<kbd>A</kbd> 全选，再按 <kbd>Ctrl</kbd>+<kbd>V</kbd> 粘贴（Mac 上分别按 <kbd>Cmd</kbd>+<kbd>A</kbd> 和 <kbd>Cmd</kbd>+<kbd>V</kbd>）。如果已经给网页加了自己的内容，就只插入高亮的那一行。输入 `<p>` 时，VS Code 可能自动补上 `</p>`。用 Git 检查前先保存文件。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My page</title>
</head>
<body>
  <h1>Hello, I'm learning Git!</h1>
  <p>This is my first web page.</p>
  <p>I like walking, photography and good coffee.</p>
</body>
</html>
```

问问 Git 看到了什么：

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

Git 在“Changes not staged for commit”（尚未暂存的改动）下面把 `index.html` 列为**已修改**（modified）。工作文件夹（working folder）里保存的版本和暂存区（staging area）里的版本不同。此时暂存区里的版本仍与上一次提交相同。

## 准确查看改了什么：git diff {#diff}

`git status` 列出文件名。对于已跟踪（tracked）的文件，`git diff` 把暂存区里的版本和磁盘上的版本作比较。你预计会看到新增了哪一行？

```terminal
$ git diff
diff --git a/index.html b/index.html
index 800ba6d..7baeae6 100644
--- a/index.html
+++ b/index.html
@@ -7,5 +7,6 @@
 <body>
   <h1>Hello, I'm learning Git!</h1>
   <p>This is my first web page.</p>
+  <p>I like walking, photography and good coffee.</p>
 </body>
 </html>
```

把输出分成三部分来读。

::: figure id=fig-04-2
`git diff` 先显示文件头信息，再显示一段文件内容。在内容部分，`+` 表示新增行，`-` 表示删除行，空格表示未改动的行。Git 显示这些未改动的行，是为了让你看出修改的位置。
:::

- 文件头说明比较的是哪个文件。`---` 和 `+++` 分别标明前后两个版本。`index` 那一行的短代码标识文件内容，和稍后要查找的提交标识不同。
- `@@ -7,5 +7,6 @@` 给出这段内容的范围。旧版本从第 7 行起显示 5 行，新版本也从第 7 行起显示 6 行。
- 接着有三行没变。然后 `+` 标出新文件第 10 行新增的段落。最后两行结束标签也没变。数一数这些行，就能核对上面给出的范围。

颜色可能不同，请看每行内容的第一个字符。替换一个句子时，通常会看到旧行前有 `-`，新行前有 `+`。

::: tip
如果想[在 VS Code 里直观地检查改动](https://code.visualstudio.com/docs/sourcecontrol/overview)，点击左侧栏中的 **Source Control**（源代码管理），再点击 **Changes**（更改）下面的 `index.html`。编辑器可以并排显示两个版本，也可以在同一栏中显示差异。点击 **Explorer**（资源管理器）即可回到文件列表。
:::

::: trouble
**`git diff` 没有输出。**按 <kbd>Ctrl</kbd>+<kbd>S</kbd> 保存文件（Mac 上按 <kbd>Cmd</kbd>+<kbd>S</kbd>），再检查 `git status`。未跟踪（untracked）的文件通常不会出现在普通的差异输出中。如果已经运行了 `git add`，就用 `git diff --staged` 比较上一次提交与准备好的快照。同一个文件里可以同时有已暂存和未暂存的改动。[Git 的差异比较说明](https://git-scm.com/docs/git-diff)介绍了这两种比较。

**底部显示 `:` 或 `(END)`。**Git 可能正在分页显示输出。按 <kbd>q</kbd> 回到提示符（prompt）。
:::

## 保存这个改动 {#commit}

下面两条命令请逐条输入，**复制**按钮会把两条一起复制下来。执行第一条后，试试 `git diff`，再试试 `git diff --staged`。如果只改了这一句，第一次比较没有输出，第二次会显示新增的句子。确认暂存的只有这一项改动，再运行提交命令。

```terminal
$ git add index.html
$ git commit -m "Add a sentence about me"
[main 358630b] Add a sentence about me
 1 file changed, 1 insertion(+)
```

现在有两个提交了。回看第一张快照（snapshot），里面仍是原来的网页。

## 添加第二个文件 {#css}

在 **Explorer** 中点击 **New File...**（新建文件），新建 `style.css`，把它放在 `index.html` 旁边。这个 CSS 文件用来设置网页的颜色、字体和宽度。粘贴以下内容并保存。

```file style.css
body {
  font-family: sans-serif;
  max-width: 40em;
  margin: 2em auto;
  padding: 0 1em;
  background: #fdfaf3;
  color: #222;
}

h1 {
  color: #2a6f97;
}
```

现在把高亮的那一行加到 `index.html` 的 `<head>` 中。`href="style.css"` 告诉浏览器到哪里找样式表。两个文件都要保存。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, I'm learning Git!</h1>
  <p>This is my first web page.</p>
  <p>I like walking, photography and good coffee.</p>
</body>
</html>
```

刷新浏览器标签页（按 <kbd>F5</kbd>，Mac 上按 <kbd>Cmd</kbd>+<kbd>R</kbd>）。背景应该变为奶油色，标题变为蓝色，宽屏上能看到正文在中间排成一栏。若没有变化，检查文件名、大小写和已保存的 HTML 中的链接。

运行下一条命令前，先猜猜 Git 已经跟踪的是哪个文件。

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	style.css

no changes added to commit (use "git add" and/or "git commit -a")
```

`index.html` 已经修改，`style.css` 是未跟踪的新文件。两者合在一起才是一次完整的改动。缺了 CSS 文件，链接就指向不存在的文件。缺了链接，网页又用不上新样式。

**添加前先核对范围。**`git add .` 中的点代表当前文件夹。这条命令也会处理子文件夹里的改动，包括新增文件、修改和删除。Git 默认会跳过被忽略的未跟踪文件，但隐藏文件仍可能被添加。参见 [Git 添加文件的规则](https://git-scm.com/docs/git-add)。

用 `pwd` 确认自己在 `my-page` 中。用 `git status --untracked-files=all` 列出新文件夹里的各个文件。查看两个文件的内容，包括普通 `git diff` 不会显示的新 CSS 文件。若还有 `.DS_Store` 等其他文件，可以用 `git add index.html style.css` 只暂存需要的两个文件，再用 `git status` 检查。只有当文件夹中的所有改动都应该进入本次提交时，才照下面的示例操作。

```terminal
$ git add .
$ git status
On branch main
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	modified:   index.html
	new file:   style.css
```

即使用文件名添加，也要看完“Changes to be committed”（要提交的改动）下面的整个清单，因为以前暂存的改动仍会被一起提交。这里应该只列出 `index.html` 和 `style.css`。用 `git diff --staged` 核对，HTML 中多了一行链接，CSS 连空行在内一共 12 行。两者合计正是下一个结果中的 13 行新增内容。若看到私人信息或无关改动，请先停下来。

```terminal
$ git commit -m "Add colours with a style sheet"
[main f952430] Add colours with a style sheet
 2 files changed, 13 insertions(+)
 create mode 100644 style.css
```

## 回顾你的历史记录 {#oneline}

`git log` 会为每个提交显示很多信息。加上 `--oneline`，每个提交就只占一行：

```terminal
$ git log --oneline
f952430 (HEAD -> main) Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

在这段历史里，最新的提交排在最前面。每行开头是短哈希值（short hash），后面可能有 `(HEAD -> main)` 这样的标记，再接着是提交信息的标题，在这里就是每条提交信息的第一行。你的哈希值通常和示例不同。

::: figure id=fig-04-1
这三个提交连成一条链，每个提交都指向一张快照。第二个提交指回第一个，第三个指回第二个。第一个提交没有父提交。这里 `main` 指向第三个提交，`HEAD` 表示我们当前在 `main` 分支上。
:::

在**你自己的**列表中找到“Add a sentence about me”（添加一句自我介绍）。输入 `git show`，加一个空格，再输入那一行的短哈希值，用它替换示例中的 `358630b`。如果从本页复制整条命令，用到的就是示例里的哈希值。

```terminal nocopy
$ git show 358630b
commit 358630b7b7a64b3326a6d4c22d224a02ffaaf8a9
Author: Your Name <12345678+your-username@users.noreply.github.com>
Date:   Thu Nov 5 10:05:00 2026 +0000

    Add a sentence about me

diff --git a/index.html b/index.html
index 800ba6d..7baeae6 100644
--- a/index.html
+++ b/index.html
@@ -7,5 +7,6 @@
 <body>
   <h1>Hello, I'm learning Git!</h1>
   <p>This is my first web page.</p>
+  <p>I like walking, photography and good coffee.</p>
 </body>
 </html>
```

这里查看的提交只有一个父提交。`git show` 显示提交详情，以及相对于父提交的差异（diff）。可以看到新增的段落，却看不到样式表，因为样式表是在下一次提交中才加入的。查看差异不会改动当前文件。

::: tip
用哈希值的前几位就可以，前提是这些字符能在仓库中唯一确定一个对象。随着项目变大，需要的位数可能增加。可以从 `git log --oneline` 复制缩写。如果缩写有歧义，就用 `git log` 中的完整哈希值。
:::

::: trouble
**`fatal: ambiguous argument '358630b': unknown revision or path not in the working tree`（参数不明确，找不到对应的版本或工作区路径）。**Git 在这里无法识别这个名称。用 `pwd` 确认所在的文件夹，再用 `git log --oneline` 找出自己那条提交信息旁边的哈希值。

**输出暂停，底部显示 `:`。**按 <kbd>Space</kbd> 查看下一屏，按 <kbd>q</kbd> 回到提示符。要增大面板高度，可以向上拖动它的上边缘。
:::

## 丢弃不想要的改动：git restore {#restore}

只用练习文件做这个实验。先用 `git status` 确认工作区干净，并确认最后一次提交中有你要保留的网页版本。然后在 `index.html` 中修改标题，删掉介绍自己的那句话，按下面的样子保存文件。不要暂存这些改动。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Oops, I broke it</h1>
  <p>This is my first web page.</p>
</body>
</html>
```

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

**先检查会丢掉什么。**运行 `git diff -- index.html`，应该能看到改过的标题和删掉的段落。再运行 `git diff --staged -- index.html`，这里应该没有输出。如果结果与预期不符，或有任何想保留的内容，请先停下来。在项目外另存一份副本，再决定要丢弃什么。

默认情况下，[git restore](https://git-scm.com/docs/git-restore) 把暂存区里的版本复制到工作文件中。本例中，这个版本与上次提交相同。下一条命令会覆盖这个文件中**所有**未暂存的修改。只有确认愿意放弃练习中的修改时，才运行它。

```terminal
$ git restore index.html
$ git status
On branch main
nothing to commit, working tree clean
```

看看 VS Code 里的 `index.html`。原来的标题和自我介绍都回来了。提交历史没有改变。

::: pitfall
假如你已经暂存了新标题，之后又改了一次，`git restore index.html` 恢复的就是已暂存的新标题。Git 可能没有保留后来那次修改。这里恢复后工作区干净，是因为本例中没有已暂存的改动，也没有其他修改。
:::

## 写出将来的你会感谢的提交信息 {#messages}

假设你在一长串提交里找当初修复样式表未加载问题的那次修改。什么样的标题能帮你找到它？

- **说清这次提交做了什么。**可以从动词写起，例如“Fix the link to the style sheet”（修复指向样式表的链接）。
- **首行写短一些。**[Git 的写作建议](https://git-scm.com/docs/git-commit)是 50 个字符左右，这只是建议。如需补充细节，可以空一行再写。
- **按目的组织改动。**CSS 文件和引用它的 HTML 链接应该一起提交。另一个无关的拼写修正可以单独提交。

| 不太有用 | 有用 |
|---|---|
| `update`（更新） | `Add a list of hobbies`（添加爱好列表） |
| `stuff`（一些东西） | `Fix the spelling of "photography"`（修正“photography”的拼写） |
| `changes to index and css`（修改了网页和样式表） | `Add colours with a style sheet`（用样式表设置颜色） |

## 小结 {#summary}

- `git diff` 显示已跟踪文件中尚未暂存的改动，`git diff --staged` 显示准备提交的改动。
- `git add .` 可以暂存当前文件夹及其子文件夹里的改动。添加前后都要检查 `git status`。
- `git log --oneline` 简要显示历史。在 `git show HASH` 中换上你自己的哈希值。
- `git restore FILE` 用暂存区中的版本覆盖工作文件。操作前先确认会丢掉什么。
- 好的提交信息会说明这次修改的目的。

| 命令 | 作用 |
|---|---|
| `git diff` | 比较暂存区和 Git 跟踪的工作文件 |
| `git diff --staged` | 比较上一次提交和暂存区 |
| `git add .` | 暂存当前目录及子目录中的新增、修改和删除，跳过被忽略的新文件 |
| `git log --oneline` | 列出提交的短哈希值和标题 |
| `git show HASH` | 显示一个提交及其改动 |
| `git restore FILE` | 用暂存区中的版本覆盖工作文件 |

## 自测题 {#quiz}

```quiz
? 在 `git diff` 输出中，`@@` 标记下面的文件内容里，行首的 `+` 表示什么？
- [ ] 很重要的一行
- [x] 新添加的一行
- [ ] 提交时会被删除的一行
> 在这段内容中，`+` 表示添加，`-` 表示删除。文件头里的 `+++` 和 `---` 则用来标明文件的两个版本。

? 你只修改了 `index.html`，保存后运行 `git add index.html`。如果之后没再修改，为什么 `git diff` 没有输出？
- [x] `git diff` 比较工作文件和暂存区里的版本。两者现在相同。
- [ ] `git add` 已经保存了提交
- [ ] 改动丢失了
> `git diff --staged` 仍会显示相对于上次提交的改动。此时还没有创建新提交。

? 你想看看昨天的某个提交改了什么。该用哪个命令？
- [ ] `git status`
- [ ] `git diff`
- [x] `git show`，后面加上这个提交的哈希值
> 从 `git log --oneline` 中找出这次提交的哈希值。把 `HASH` 换成这个值，再运行 `git show HASH`，就可以查看改动，不会修改文件。

? 你只修复了指向样式表的失效链接，没有其他改动。哪条提交信息最准确？
- [ ] `fixed stuff`（修了些东西）
- [x] `Fix the link to the style sheet`（修复指向样式表的链接）
- [ ] `Changed index.html, style.css and README.md and fixed the title`（修改了 index.html、style.css 和 README.md，并修正了标题）
> 第二条说明了修复的内容。第一条太笼统，第三条还写进了你没有做的事。
```
