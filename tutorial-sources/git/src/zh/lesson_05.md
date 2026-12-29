---
title: 分支：放心尝试新想法
lead: 在分支上试试网页的新配色，来回切换两个版本，最后把改动并入主线。
minutes: 40
needs: 第 4 课（`my-page` 仓库，里面已有三个提交）
goals:
  - 理解什么是分支，以及 `HEAD` 是什么意思
  - 创建分支，并在分支之间切换
  - 用 `git merge` 把一个分支上的工作并入 `main`
  - 认出快进合并和合并提交
  - 删除用完的分支
---

## 为什么要用分支？ {#why}

假设你想给页面试一套深色配色，又不确定自己会不会喜欢。你可以直接修改 `style.css`，如果不喜欢结果，再想办法把改动全部撤销（undo）。或者，你也可以在一个**分支**（branch）上工作：分支是一条独立的工作线，你可以在上面随意尝试，而 `main` 保持原样。

::: figure id=fig-05-1
分支是一个指向提交（commit）的标签。起初，`main` 和新分支 `dark-theme` 指向同一次提交。在新分支上提交后，只有新分支的标签会向前移动。`HEAD` 表明你在哪个分支上。
:::

创建分支只需要给已有的提交加一个名字。两个分支共享截至这次提交的文件和历史，所以即使项目很大，创建分支也很快。你用的还是同一个工作文件夹（working folder）。**切换前先提交改动**，这样改动就会记在你修改文件时所在的分支上。

## 查看你的分支 {#list}

像之前一样，在 VS Code 中打开 `my-page` 和终端（terminal）。先保存打开的文件，再运行 `git status`。Git 只能看到已保存到磁盘的改动。确认当前分支是 `main`，并且看到“nothing to commit, working tree clean”（没有要提交的内容，工作区干净）。如果还有第 4 课想要保留的改动，先完成那次提交。接下来，列出本地分支。

```terminal
$ git branch
* main
```

你只有一个分支：`main`。`*` 标出你当前所在的分支。

::: tip
VS Code 会在窗口左下角的状态栏里显示当前分支。每当你不确定自己在哪个分支上，就看一眼那里。
:::

## 创建分支并切换过去 {#create}

```terminal
$ git switch -c dark-theme
Switched to a new branch 'dark-theme'
```

`git switch` 用来切换分支。加上 `-c`（create，即“创建”）就会先创建分支。分支名里不能有空格，可以用连字符 `-` 分隔单词。

```terminal
$ git branch
* dark-theme
  main
```

现在你在 `dark-theme` 上了。除此之外还什么都没变：两个分支指向同一个提交。

## 试试深色主题 {#dark}

修改 `style.css` 中高亮的三个颜色值。和第 4 课一样，可以复制框里的全部内容，替换整个文件的内容。

```file style.css
body {
  font-family: sans-serif;
  max-width: 40em;
  margin: 2em auto;
  padding: 0 1em;
  background: #1e1e2e;
  color: #e6e6e6;
}

h1 {
  color: #8ec5fc;
}
```

保存 `style.css`，然后在浏览器里刷新页面。如果已经关掉了页面，就像第 3 课那样打开本地的 `index.html`。你应该能看到深色背景。现在把这个改动提交到当前分支。

```terminal
$ git add style.css
$ git commit -m "Try a dark theme"
[dark-theme 85f8f42] Try a dark theme
 1 file changed, 3 insertions(+), 3 deletions(-)
```

输出开头的 `[dark-theme ...]` 告诉你哪个分支前进了。你看到的提交哈希值（hash）会和示例中的 `85f8f42` 不同。对照分支名和提交信息就能跟上。

## 来回切换 {#switch}

切换回 `main`。你猜页面会是什么颜色？

```terminal
$ git switch main
Switched to branch 'main'
```

在 VS Code 中看一看 `style.css`，再刷新网页。原来的浅色配色回来了。现在再切换一次。

```terminal
$ git switch dark-theme
Switched to branch 'dark-theme'
```

再刷新一次页面，深色主题又回来了。工作区干净时，切换分支会把已跟踪（tracked）的文件更新为目标分支中保存的版本。未提交的改动可能跟着你一起过去。如果切换会覆盖这些改动，Git 就会阻止切换。

要在历史中同时看到两个分支，就让 `git log` 显示所有分支：

```terminal
$ git log --oneline --all
85f8f42 (HEAD -> dark-theme) Try a dark theme
f952430 (main) Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

括号里的标签表示各个分支指向哪里。`HEAD -> dark-theme` 表示你在 `dark-theme` 上。再看下一行，`main` 仍指向添加配色的那次提交。如果日志占满终端，底部显示 `(END)`，按 <kbd>q</kbd> 回到提示符（prompt）。

::: keyidea
**`HEAD` 表示“你现在所在的位置”。**在这些例子里，它指向当前分支，分支又指向一次提交。你提交时，当前分支会向前移动。只要你不切换，`HEAD` 就会一直指向这个分支。如果看到“detached HEAD”（HEAD 处于分离状态），请先按[问题排查中的步骤](troubleshooting_ZH.html#detached)处理。
:::

::: trouble
**`error: Your local changes to the following files would be overwritten by checkout`**（切换分支会覆盖你对下列文件的本地修改）。Git 停止了切换。用 `git status` 确认当前分支。如果想把改动留在这个分支上，先保存、暂存并提交，再切换。要放弃改动时，请记住，`git restore style.css` 会丢弃这个文件中**未暂存**的修改，恢复为暂存区（staging area）中的版本。丢弃前先用 `git diff style.css` 看清楚改了什么。

**`fatal: a branch named 'dark-theme' already exists`**（致命错误：名为 dark-theme 的分支已经存在）。你之前已经创建过它了。不加 `-c` 就能切换过去：`git switch dark-theme`。

**`git switch` 在“Switched to branch”（已切换到分支）前面显示了 `M` 和一个文件名，而且页面还是深色的。**你没有提交对那个文件的改动，所以这个改动跟着你到了另一个分支。切换回去（`git switch dark-theme`），然后在那里对这个文件执行 `git add` 和 `git commit`。
:::

## 把改动并入 main：git merge {#merge}

你喜欢这个深色主题。要把它并入 `main`，就先回到 `main`，再把这个分支**合并**（merge）进来：

```terminal
$ git switch main
Switched to branch 'main'
$ git merge dark-theme
Updating f952430..85f8f42
Fast-forward
 style.css | 6 +++---
 1 file changed, 3 insertions(+), 3 deletions(-)
```

`git merge dark-theme` 的意思是“把 `dark-theme` 上的工作并入我所在的分支”。

看一下 `Updating f952430..85f8f42`。`main` 原来指向的提交已经在 `dark-theme` 的历史里，所以 Git 可以把 `main` 直接移到 `85f8f42`，并更新文件。这就是**快进**（fast-forward）。它不会额外创建提交。

```terminal
$ git log --oneline
85f8f42 (HEAD -> main, dark-theme) Try a dark theme
f952430 Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

现在两个标签都指向同一个提交。

## 收拾一下：删除分支 {#delete}

这个分支已经完成了它的任务。把这个标签删掉：

```terminal
$ git branch -d dark-theme
Deleted branch dark-theme (was 85f8f42).
```

删掉的只是标签。提交“Try a dark theme”现在已经是 `main` 的一部分，会保留下来。

::: trouble
**`error: the branch '...' is not fully merged`**（这个分支尚未完全合并）。本例中，`-d` 会检查要删除的分支上的提交是否已在当前分支里。用 `git branch` 和 `git log --oneline --graph --all` 核对。如果你想把这些改动并入 `main`，先切回 `main`，完成合并再删除分支。这里不要用 `-D`。它会跳过检查，可能导致你再也无法通过分支名找到这些提交。

以后你可能会给分支设置**上游分支**（upstream），也就是它要跟踪的分支（第 7 课）。如果上游分支存在，[`git branch -d`](https://git-scm.com/docs/git-branch/zh_HANS-CN) 会改为检查上游分支。即使删除成功，也不能据此断定改动已经并入 `main`。
:::

## 两条线都向前走了：合并提交 {#merge-commit}

如果两个分支各有对方没有的提交呢？直接把 `main` 移到另一条分支的末端，就会漏掉 `main` 独有的提交，因而无法快进。我们建个新分支，加上爱好列表，看看会发生什么。

```terminal
$ git switch -c add-hobbies
Switched to a new branch 'add-hobbies'
```

把高亮的几行加到 `index.html` 里，保存后提交。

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
  <h2>My hobbies</h2>
  <ul>
    <li>Walking</li>
    <li>Photography</li>
  </ul>
</body>
</html>
```

```terminal
$ git add index.html
$ git commit -m "Add a list of hobbies"
[add-hobbies b8140ac] Add a list of hobbies
 1 file changed, 5 insertions(+)
```

现在回到 `main`，在那里改点别的：页面标题，也就是浏览器在标签页上显示的文字。

```terminal
$ git switch main
Switched to branch 'main'
```

爱好列表从 `index.html` 里消失了，但仍保存在 `add-hobbies` 的提交中。在 `main` 上修改高亮的 `<title>` 行，保存后提交。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, I'm learning Git!</h1>
  <p>This is my first web page.</p>
  <p>I like walking, photography and good coffee.</p>
</body>
</html>
```

```terminal
$ git add index.html
$ git commit -m "Change the page title"
[main 15e66cc] Change the page title
 1 file changed, 1 insertion(+), 1 deletion(-)
```

两个分支都从同一个起点向前走了。`--graph` 会把这个情况画出来：

```terminal
$ git log --oneline --graph --all
* 15e66cc (HEAD -> main) Change the page title
| * b8140ac (add-hobbies) Add a list of hobbies
|/
* 85f8f42 Try a dark theme
* f952430 Add colours with a style sheet
* 358630b Add a sentence about me
* c50e3a0 Add my first web page
```

从下往上读，两个分支共有四个提交，到 `85f8f42` 之后才分成两条线。一条改了标题，另一条加了爱好列表。这里的 `*` 标的是提交。要看你在哪个分支上，找 `HEAD -> main`。

输入合并命令（command）前，先读完这段说明。按第 2 课设置编辑器（editor）后，Git 通常会在 VS Code 中打开 `MERGE_MSG` 标签页，里面是提交信息 `Merge branch 'add-hobbies'`。终端可能会显示“hint: Waiting for your editor to close the file...”（提示：正在等待编辑器关闭文件……）。点击 × **关闭这个标签页**，接受这条提交信息。然后点回终端。如果没打开标签页，合并却已经完成了，直接往下看日志即可。

```terminal
$ git merge add-hobbies
Auto-merging index.html
Merge made by the 'ort' strategy.
 index.html | 5 +++++
 1 file changed, 5 insertions(+)
```

“Auto-merging index.html”（正在自动合并 index.html）说明 Git 正在尝试合并。“Merge made”（合并完成）才说明合并成功。Git 把两个版本分别与共同的起点进行比较。两处修改相隔较远，Git 自动把它们合到了一起，并创建了一次**合并提交**（merge commit）。本例中合并策略名为 `ort`，旧版 Git 可能显示 `recursive`。

```terminal
$ git log --oneline --graph
*   618e8f4 (HEAD -> main) Merge branch 'add-hobbies'
|\
| * b8140ac (add-hobbies) Add a list of hobbies
* | 15e66cc Change the page title
|/
* 85f8f42 Try a dark theme
* f952430 Add colours with a style sheet
* 358630b Add a sentence about me
* c50e3a0 Add my first web page
```

沿着 `618e8f4` 下方的两条线往下看，就能找到它的两个**父提交**（parent），也就是它合并的 `15e66cc` 和 `b8140ac`。打开 `index.html`，确认新标题和爱好列表都在。

::: figure id=fig-05-2
左图中，`main` 落后于另一个分支。快进后，`main` 也指向了对方的最新提交。右图中，两个分支各有对方没有的提交，需要一次合并提交把它们连起来。
:::

把用完的分支删掉：

```terminal
$ git branch -d add-hobbies
Deleted branch add-hobbies (was b8140ac).
```

::: trouble
**终端显示“Waiting for your editor to close the file...”，然后就没有反应了。**Git 在等你关闭 VS Code 里的 `MERGE_MSG` 标签页。找到这个标签页，把它关掉。

**`error: there was a problem with the editor 'code --wait'`**（错误：编辑器“code --wait”出了问题）。Git 无法使用 VS Code，可能是终端找不到 `code` 命令。在 Mac 上，按第 2 课第 2 步的第 3 项操作。在 Windows 和 Linux 上，把 VS Code 完全关掉，再重新打开。等 `code` 能用了，先运行 `git status`。如果 Git 显示仍在合并且所有冲突都已解决，执行 `git commit`，关闭随后打开的标签页。

**终端里出现了一个奇怪的界面，左边一列全是 `~`。**Git 打开了 Vim 编辑器，可能是因为缺少第 2 课里的 `core.editor` 设置。按 <kbd>Esc</kbd>，输入 `:wq`，再按 <kbd>Enter</kbd>，就能接受这条提交信息并完成合并。然后设置编辑器：`git config --global core.editor "code --wait"`。

**终端顶部显示 `GNU nano`。**Git 打开了 nano 编辑器。如果你没有改动提交信息，按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 即可接受提交信息并完成合并。然后按上面的方法设置编辑器。
:::

## 试一试：图解分支 {#try}

演示开始时，`main` 指向 `c1`。这里模拟的是提交历史，操作不会影响你的项目。演示接受 `idea-2` 这样的短名称。实际的 Git [允许使用更多形式的分支名](https://git-scm.com/docs/git-check-ref-format)。请按顺序试一试。

1. 在 `main` 上点两次**提交**。保留名称 `idea`，点**新建分支并切换**，再提交两次。选中 `main`，点**切换**，再选中 `idea`，点**合并到当前分支**。快进后，两个标签都指向 `c5`。
2. 在 `main` 上提交一次，切换到已有的 `idea`，在那里也提交一次。切回 `main`，再次合并 `idea`。找一找有两个父提交的 `c8`。
3. 再合并一次 `idea`。“Already up to date.”（已经是最新的了）表示 `main` 已经包含了 `idea` 的全部提交。即使两个标签指向不同的提交，也可能没有要合并的内容。

::: widget name=branch-graph
这张图模拟了仓库（repository）的提交历史。绿色圆圈标出当前提交，`HEAD ->` 标出当前分支。
:::

## 小结 {#summary}

- **分支**是指向提交的可移动标签。在这些例子里，`HEAD` 指向当前分支。
- 提交会让当前分支向前移动。切换分支会改变当前分支，并更新已跟踪的文件。
- `git merge BRANCH` 把改动并入当前分支。默认情况下，如果对方分支的历史里已有当前提交，而且比当前分支领先，Git 就会**快进**。如果双方各有对方没有的提交，就用**合并提交**把它们连接起来。
- 如果对方的提交都已经包含在当前分支中，就没有要合并的内容。
- `git branch -d` 删除分支名。已并入 `main` 的提交会保留在它的历史中。

| 命令 | 作用 |
|---|---|
| `git branch` | 列出本地分支。`*` 标出你所在的分支 |
| `git switch -c NAME` | 创建一个分支并切换过去 |
| `git switch NAME` | 切换到一个已有的分支 |
| `git merge NAME` | 把分支 `NAME` 并入当前分支 |
| `git branch -d NAME` | 删除一个已经合并过的分支 |
| `git log --oneline --graph --all` | 画出包含所有分支的提交历史图 |

## 自测题 {#quiz}

```quiz
? 在 Git 里，分支是什么？
- [ ] 放在另一个文件夹（folder）里的、你所有文件的完整副本
- [x] 一个指向提交的标签，你在它上面提交时它会向前移动
- [ ] GitHub 上的一份备份
> 两个名字可以指向同一次提交。创建第二个名字不需要复制文件，也不会产生新的提交。

? 第一次合并前，你在 `main` 上。这时运行 `git merge dark-theme` 会发生什么？
- [ ] `main` 上的工作被复制到 `dark-theme`
- [x] `dark-theme` 上的工作被并入 `main`
- [ ] 两个分支互换了位置
> 你是把别的分支合并**进**你所在的分支。所以要先切换到 `main`，再合并另一个分支。

? 使用默认设置时，在哪种情况下合并两个分支需要创建合并提交？
- [ ] 每次都需要
- [ ] 当分支上有不止一个提交时
- [x] 当两个分支各有对方没有的提交时
> 如果传入的分支只是比当前分支领先，无论领先一个还是多个提交，都能快进。两条历史分叉后，合并提交会把两个分支的末端提交记作自己的父提交。

? 执行 `git branch -d dark-theme` 之后，提交“Try a dark theme”会怎样？
- [x] 它会保留，因为它是 `main` 的一部分
- [ ] 它会被删除
- [ ] 它会被移到一个新分支上
> 这次快进后，两个名字指向同一个提交。删除 `dark-theme` 之后，`main` 仍指向它。
```
