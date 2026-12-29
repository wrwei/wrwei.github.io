---
title: 从容应对合并冲突
lead: 故意制造一个合并冲突，看懂 Git 在问你什么，在 VS Code 中解决它，然后完成合并。
minutes: 30
needs: 第 5 课（分支与合并）
goals:
  - 理解冲突为什么会发生，以及为什么它很正常
  - 看懂 Git 写进文件的冲突标记
  - 在 VS Code 中解决冲突并完成合并
  - 用 `git merge --abort` 中止一次你不想完成的合并
---

## 什么是冲突？ {#what}

在第 5 课里，Git 自己就把两个分支（branch）合在了一起，因为它们改的是 `index.html` 的不同部分。可如果两个分支以不同的方式修改了**同一行**呢？Git 没法知道你想要哪个版本，所以它会停下来问你。这就是**合并冲突**（merge conflict）。

两个分支上的提交（commit）都还在。Git 在创建合并提交（merge commit）之前停了下来，等你检查有冲突的改动，决定最终要保留什么内容。我们用一个标题来练习。

## 故意制造一个冲突 {#make}

在 VS Code 中打开 `my-page` 和终端（terminal）。运行 `git status`，确认当前分支是 `main`，并且看到“nothing to commit, working tree clean”（没有要提交的内容，工作区干净）。如果上次还有改动没处理，先处理好。现在为修改标题创建一个分支。

```terminal
$ git switch -c new-heading
Switched to a new branch 'new-heading'
```

按示例修改 `index.html` 里的 `<h1>` 行，也就是网页上显示的标题。浏览器标签页的标题 `<title>About me</title>` 保持原样。保存后提交。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Welcome to my page!</h1>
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
$ git commit -m "Change the heading"
[new-heading e54afda] Change the heading
 1 file changed, 1 insertion(+), 1 deletion(-)
```

切回 `main` 后，你会看到原来的标题“Hello, I'm learning Git!”。把**同一行**改成“Hello and welcome!”，保存后提交。

```terminal
$ git switch main
Switched to branch 'main'
```

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello and welcome!</h1>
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
$ git commit -m "Make the heading friendlier"
[main 822c471] Make the heading friendlier
 1 file changed, 1 insertion(+), 1 deletion(-)
```

两个分支从相同的标题出发，各自换上了不同的文字。你在 `main` 上，所以这里的标题是**当前**版本（current），`new-heading` 上的是**传入**版本（incoming）。试着合并这两个分支。

```terminal
$ git merge new-heading
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.
```

“Auto-merging”（正在自动合并）告诉你 Git 正在尝试合并哪个文件。这次紧接着出现的是“CONFLICT”（冲突），没有出现“Merge made”（合并完成）。合并**还在进行中**，Git 尚未创建合并提交。在 Windows 上，Git Bash 的提示符（prompt）可能会显示 `(main|MERGING)`。

## 看看 Git 需要你做什么 {#status}

和往常一样，`git status` 会给你解释：

```terminal
$ git status
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

在“Unmerged paths”（未合并的路径）下，`both modified`（双方都已修改）表示两个分支都改了 `index.html`，而 Git 无法自动合并这些改动。提示里给出了两种选择。你可以解决冲突，对文件执行 `git add`，再运行 `git commit`。也可以中止这次合并。

## 紧急出口：git merge --abort {#abort}

先别编辑文件，试着中止这次合并。[`git merge --abort`](https://git-scm.com/docs/git-merge/zh_HANS-CN) 会尝试恢复到合并前的状态。这也是我们要先确认工作文件夹（working folder）干净的原因。如果开始合并时已有未提交的改动，Git 未必能把它们恢复原样。你在解决冲突时做的修改也可能丢失。

```terminal
$ git merge --abort
$ git status
On branch main
nothing to commit, working tree clean
```

看一下 `index.html`。`main` 上的标题又变回了“Hello and welcome!”。`new-heading` 也保留着自己的提交。现在重新合并。

```terminal
$ git merge new-heading
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.
```

还是同一个冲突，等着你来解决。

## 读懂冲突 {#markers}

在 VS Code 中打开 `index.html`，和下面的示例对照一下。Git 已经把两个版本写进文件，并用默认的冲突标记把它们隔开。

```file index.html check
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
<<<<<<< HEAD
  <h1>Hello and welcome!</h1>
=======
  <h1>Welcome to my page!</h1>
>>>>>>> new-heading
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

::: figure id=fig-06-1
冲突的结构。`<<<<<<< HEAD` 和 `=======` 之间是你的版本，也就是你所在的分支，这里是 `main`。`=======` 和 `>>>>>>> new-heading` 之间是你要合并进来的那个分支的版本。标记以外的内容都已经顺利合并了。
:::

从 `<<<<<<< HEAD` 到 `>>>>>>> new-heading`，连同首尾两行标记在内，这一整段最后要换成一个标题。有些 Git 设置会在 `=======` 之前多显示一段内容。它以 `|||||||` 开头，列出了原来的标题，供你对照。手动编辑时也要删掉这一段。

在普通文件编辑器（editor）中，VS Code 通常会用颜色区分两个版本，并在冲突上方提供[几个操作链接](https://code.visualstudio.com/docs/sourcecontrol/merge-conflicts)。

- **Accept Current Change**（采用当前更改）保留 `main` 上的标题。
- **Accept Incoming Change**（采用传入的更改）保留 `new-heading` 上的标题。
- **Accept Both Changes**（保留双方更改）依次保留两个版本。这里就会出现两个 `<h1>` 标题。
- **Compare Changes**（比较变更）让你先对照两个版本再决定。

你可能还会看到 **Resolve in Merge Editor**（在合并编辑器中解决）。只改这一行，用普通编辑器就可以。如果看不到上面的链接，直接手动修改带标记的部分即可。

## 解决冲突 {#resolve}

这次练习保留“Welcome to my page!”。点击 **Accept Incoming Change**，或者手动修改。保存文件，再和下面的示例核对。`<h1>` 应该只剩一行，冲突标记应当全部删掉。

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Welcome to my page!</h1>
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

在自己的项目里，你也可以另写一个版本。Git 记录的是你保存并暂存的版本。在这次练习中，你只选用了传入的标题，合并后的历史里却会保留**两个分支**的提交。

::: trouble
**我点错了链接。**按 <kbd>Ctrl</kbd>+<kbd>Z</kbd>（Mac 上是 <kbd>Cmd</kbd>+<kbd>Z</kbd>）撤销（undo），或者手动编辑文件，直到它和上面的一样。
:::

::: pitfall
即使文件里还留着冲突标记，`git add` 也会接受它。暂存前，在 `index.html` 中按 <kbd>Ctrl</kbd>+<kbd>F</kbd>（Mac 上按 <kbd>Cmd</kbd>+<kbd>F</kbd>），依次搜索 `<<<<<<<`、`=======` 和 `>>>>>>>`。再刷新本地网页，核对一下标题。
:::

把保存好的文件放入暂存区（staging area），告诉 Git 这个文件的冲突已经解决。

```terminal
$ git add index.html
$ git status
On branch main
All conflicts fixed but you are still merging.
  (use "git commit" to conclude merge)

Changes to be committed:
	modified:   index.html
```

“All conflicts fixed but you are still merging.”（所有冲突都已解决，但合并仍在进行中。）每个有冲突的文件现在都有了暂存版本。用 `git diff --staged` 核对一下。本例中，标题应该从“Hello and welcome!”变成“Welcome to my page!”。如果看到 `(END)`，按 <kbd>q</kbd> 退出。如果发现错误，改正并保存，再执行一次 `git add index.html`。

运行 `git commit`，不加 `-m`。按第 2 课设置之后，VS Code 会打开 `COMMIT_EDITMSG` 标签页。保留第一行 `Merge branch 'new-heading'`。以 `#` 开头的行是说明，Git 会把它们从提交信息中去掉。如果其中提到 `git update-ref`，可以忽略。关闭标签页，接受提交信息，然后点回终端。

```terminal
$ git commit
[main 10984c7] Merge branch 'new-heading'
```

```terminal
$ git log --oneline --graph -4
*   10984c7 (HEAD -> main) Merge branch 'new-heading'
|\
| * e54afda (new-heading) Change the heading
* | 822c471 Make the heading friendlier
|/
*   618e8f4 Merge branch 'add-hobbies'
|\
```

`-4` 让日志只列出四个提交。最下面的线通向更早的提交。从 `10984c7` 沿两条线往下看，可以找到分别修改标题的两次提交。它们都在 `main` 的历史里。现在可以删除用完的分支了。

```terminal
$ git branch -d new-heading
Deleted branch new-heading (was e54afda).
```

::: trouble
**`fatal: cannot switch branch while merging`**（致命错误：合并过程中不能切换分支）、`error: Merging is not possible because you have unmerged files`（错误：无法合并，因为你有未合并的文件）或 `fatal: You have not concluded your merge (MERGE_HEAD exists)`（致命错误：你还没有完成合并，MERGE_HEAD 存在）。合并还在进行中。要么完成它（修好文件，执行 `git add` 和 `git commit`），要么用 `git merge --abort` 中止它。这里不要用 `git merge --quit`。它会让 Git 忘记正在进行的合并，却保留工作文件夹和暂存区的现状。

**浏览器里的页面显示了 `<<<<<<< HEAD`。**检查文件中是否还留着标记。只保留想要的标题，删掉标记，保存后执行 `git add index.html`。如果合并还在进行中，`git commit` 会完成它。如果你已经提交了这次合并，就用 `git commit -m "Remove conflict markers"` 把这次修正记录为一个新提交。
:::

## 减少冲突 {#fewer}

下面几个习惯有助于减少冲突，也能让冲突更容易解决。

- **每次只提交一小组相关改动**，以后更容易看懂。
- **经常合并**，免得分支之间一连几周越走越远。
- 和别人合作时，**开始工作前先拿到他们的最新改动**（第 9 课），并商量好谁负责哪一部分。

## 小结 {#summary}

- Git 无法自动合并改动时就会发生**合并冲突**。常见的例子有两边把同一行改成了不同的内容，或一边删除文件、另一边修改文件。
- 在本例的文本冲突中，`<<<<<<< HEAD` 到 `=======` 之间是当前版本，`=======` 到 `>>>>>>> new-heading` 之间是传入版本。
- 选好或写好最后的内容，删除标记，保存并检查文件。对每个已解决冲突的文件执行 `git add`，最后用 `git commit` 完成合并。
- `git merge --abort` 可以中止正在进行的合并。开始合并前，先确认工作文件夹干净。

| 命令 | 作用 |
|---|---|
| `git status` | 合并过程中：显示哪些文件有冲突 |
| `git add FILE` | 把一个文件的冲突标记为已解决 |
| `git diff --staged` | 比较暂存结果与当前提交 |
| `git commit` | 用 Git 准备好的提交信息完成合并 |
| `git merge --abort` | 中止合并，尝试恢复到合并前的状态 |

## 自测题 {#quiz}

```quiz
? 本课的合并冲突是怎么引起的？
- [ ] 仅仅因为两个分支都修改了同一个文件
- [x] 两个分支把同一个标题改成了不同的内容
- [ ] 其中一个分支上有不止一个提交
> 第 5 课里，Git 自动合并了同一文件中对标题和爱好列表的修改。这次两处修改都要替换同一行。

? 在这次合并中，`<<<<<<< HEAD` 和 `=======` 之间是哪个版本？
- [x] 你所在分支的版本
- [ ] 你要合并进来的那个分支的版本
- [ ] 两个分支最后一个共同提交里的版本
> `HEAD` 表示你现在所在的位置，所以这是你当前分支的版本。传入的版本在 `=======` 下面。

? 你已经改好并保存了文件。接下来的两步是什么？
- [ ] 再执行一次 `git merge`，然后 `git push`
- [x] 对文件执行 `git add`，然后 `git commit`
- [ ] 对文件执行 `git restore`，然后 `git commit`
> `git add` 暂存你选定的内容，并把这个文件的冲突标记为已解决。`git commit` 记录合并结果及两个父提交。

? 冲突解决到一半，你想以后再从头来。该用哪个命令（command）？
- [ ] `git restore .`
- [ ] `git branch -d`
- [x] `git merge --abort`
> 开始时工作文件夹是干净的。中止后，你可以从原来的两个提交重新合并，但这次解决冲突过程中做的修改可能会丢失。
```
