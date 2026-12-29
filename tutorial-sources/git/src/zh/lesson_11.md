---
title: 撤销与修正错误
lead: 先弄清改动保存在哪里，再选择撤销命令。练习取消暂存、修正本地提交，以及在保留所需工作的前提下还原已发布的改动。
minutes: 40
needs: 第 10 课（`my-page` 已在 GitHub 上，本地已更新）
goals:
  - 用 `git restore --staged` 把文件移出暂存区
  - 用 `.gitignore` 让常规的暂存操作跳过指定的未跟踪文件
  - 用 `git commit --amend` 修正尚未共享的上一次提交
  - 用 `git reset --soft` 回退一个提交，同时保留工作成果
  - 用 `git revert` 还原已发布的改动
  - 用 `git reflog` 查找不见了的提交
---

## 先记住两条规则 {#rules}

要撤销（undo）编辑器里刚写的一行字、已经暂存的修改或已经发布的提交（commit），用的方法各不相同。选择命令（command）之前，先想清楚你要保留哪个版本。

::: keyidea
1. **先保护手头的工作。**保存打开的文件。用 `git status`、`git diff` 和 `git diff --staged` 检查所在分支（branch）、尚未暂存的修改和已经暂存的改动。如果接下来的操作可能覆盖文件，先把重要内容备份到仓库（repository）之外。需要保留在项目里的工作应及时提交，私密内容则不要提交。
2. **只改写自己尚未共享的提交。**修改上一次提交（amend）会替换它，重置（reset）可以让分支回退。如果已经推送（push）或以其他方式共享了提交，请另做一次修正提交，或者用还原（revert）操作抵消它的影响。
:::

在 VS Code 中打开原来的 `my-page` 和终端（terminal）。从第 10 课结束时的状态开始。此时你应该在 `main` 上，工作区干净，本地已更新。接下来的两节供查阅，**动手练习从[笔记文件](#unstage)开始**，请按顺序完成。

## “我想丢弃对某个文件的改动” {#restore}

这个例子现在只要阅读，无需运行。[`git restore FILE`](https://git-scm.com/docs/git-restore) 会用**暂存区（staging area）中的版本**覆盖工作文件夹（working folder）里相应的已跟踪（tracked）文件。如果没有对这个文件暂存新的修改，暂存区里的版本通常与上一次提交中的版本相同。

```terminal norun nocopy
$ git restore index.html
```

假设你先暂存了新标题，又修改了同一文件中的一段正文。上面的命令会保留已暂存（staged）的标题，丢弃后来对正文的修改。决定之前先看 `git diff`。一旦丢弃尚未暂存的修改，Git 可能没有任何副本可供恢复。

如果你误删了已跟踪的文件，而且还没有暂存这次删除，上面的命令可以把文件找回来。如果删除已经暂存，先用 `git restore --staged FILE` 把 `HEAD` 中的文件条目恢复到暂存区，再用 `git restore FILE` 恢复工作文件。把 `FILE` 换成实际路径（path）。

## “我想把文件恢复成旧提交里的样子” {#old-version}

这一节也供查阅。开始前，先确认这个文件没有待处理的改动。用 `git log --oneline` 找到要查看的旧提交，用 `git show HASH` 检查它。想预览整个文件又不改动任何内容，可以用 [`git show HASH:index.html`](https://git-scm.com/docs/gitrevisions)。把 `HASH` 换成该提交的哈希值（hash）。如果源提交中没有这个路径，先别继续，否则恢复操作可能会删除对应的已跟踪文件。

例如，要取回第一次提交时的 `index.html`，就把下面的 `c50e3a0` 换成**你自己**的历史记录中对应的哈希值。

```terminal norun nocopy
$ git restore --source c50e3a0 index.html
```

这会替换工作文件，暂存区和分支保持不变。用 `git diff` 检查结果。想保留旧版本，就把它作为一次新的修改暂存并提交。如果在**暂存之前**想放弃这次尝试，`git restore index.html` 能把暂存区里的版本写回工作文件，同时也会丢弃后来对该文件的其他修改。

## “我不小心添加了一个文件” {#unstage}

从这里开始动手。用下面这段不含私密信息的示例文字模拟个人笔记。在 `my-page` 中，与 `index.html` 同级的位置创建并保存 `notes.txt`。

```file notes.txt
Ideas for my page:
- add a photo
- try a different font
```

确认当前文件夹里除了新建的笔记文件以外没有其他改动。为了练习，故意把当前文件夹里的改动一并暂存，让笔记也进入暂存区。

```terminal
$ git add .
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	new file:   notes.txt
```

看看“Changes to be committed”（将要提交的改动）下面列出了什么。如果现在正常提交，笔记就会包含在提交中。接着如果把这个提交推送到公开仓库，别人就能读到这些笔记。按提示把笔记移出暂存区。

```terminal
$ git restore --staged notes.txt
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	notes.txt

nothing added to commit but untracked files present (use "git add" to track)
```

`notes.txt` 又变成了未跟踪（untracked）文件。`--staged` 让**暂存区中的条目**与 `HEAD` 一致。上一次提交里没有 `notes.txt`，所以 Git 移除了暂存区中的条目，工作文件保持原样。对于已跟踪的文件，同一个命令会取消暂存，同时保留工作文件中的修改。

在仓库根目录下执行 `git restore --staged .`，会取消整个仓库内的暂存。如果你曾经仔细挑选过某几处改动单独暂存，这个操作也会清除那份选择。这里你只需要处理一个文件。

在实际项目中，请在**取消暂存之前**对照检查 `git diff --staged` 和 `git diff`。假如你暂存了一段文字，后来又在编辑器中删掉了它，暂存区里可能留着这段文字唯一的副本。例如，`git show :index.html` 可以显示已暂存的网页内容。清除暂存条目之前，先把想保留的内容另外存好。

## “我希望 Git 永远不跟踪这个文件” {#ignore}

再运行一次 `git add .`，笔记又会被暂存。可以在名为 `.gitignore` 的文件中写一条[忽略（ignore）规则](https://git-scm.com/docs/gitignore)，注意文件名开头的点。在 `my-page` 中，与 `index.html` 同级的位置创建并保存这个文件。如果文件已存在，保留原有内容，把规则追加到末尾。

```file .gitignore
# My private notes
notes.txt
```

以 `#` 开头的一行是注释。模式 `notes.txt` 会匹配当前文件夹及其子文件夹里的同名条目。若只想匹配仓库根目录下的文件，可以在根目录的 `.gitignore` 中改用 `/notes.txt`。

```terminal
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	.gitignore

nothing added to commit but untracked files present (use "git add" to track)
```

`notes.txt` 仍然在磁盘上，但常规的状态列表中已看不到它。VS Code 可能会把它显示为灰色。这条规则对使用项目的其他人也有用，因此把 `.gitignore` 提交到项目里。

```terminal
$ git add .gitignore
$ git commit -m "Ignore my private notes"
[main 5841c42] Ignore my private notes
 1 file changed, 2 insertions(+)
 create mode 100644 .gitignore
```

::: tip
`*.log` 会忽略名称以 `.log` 结尾的未跟踪条目。`drafts/` 末尾的斜杠表示这条规则只匹配名为 `drafts` 的目录。要查看哪条规则匹配了示例文件，可以用 [`git check-ignore -v notes.txt`](https://git-scm.com/docs/git-check-ignore)。在输出中找一找文件名、行号和匹配的模式。
:::

::: pitfall
**忽略文件并不能保护文件的内容。**已在暂存区中登记的文件仍会受到 Git 跟踪。如果误把**新文件**加进了暂存区，先像上面那样取消暂存。如果希望把**已经提交的文件**改为仅在本地保留，先备份，再和使用它的人商量。添加忽略规则，用 [`git rm --cached FILE`](https://git-scm.com/docs/git-rm) 暂存从项目中移除该文件的操作，同时保留本地副本。把忽略规则也暂存，检查已暂存的差异，再把两项修改一起提交。同事下次拉取时，他们电脑上的这个文件可能会被删除。以前的提交里仍然有这个文件。
:::

## “我上一次提交有错，而且还没推送” {#amend}

在 `index.html` 的爱好列表里加上 `Reading`，保留你在第 10 课填入的用户名。接着在 `style.css` 中给列表项之间加一点间距。把两个文件都保存好。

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
  <p>This is my first web page, published with GitHub Pages.</p>
  <p>I like walking, photography and good coffee.</p>
  <h2>My hobbies</h2>
  <ul>
    <li>Walking</li>
    <li>Photography</li>
    <li>Cooking</li>
    <li>Reading</li>
  </ul>
  <h2>Contact</h2>
  <p>You can find me on GitHub as your-username.</p>
</body>
</html>
```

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

li {
  margin-bottom: 0.3em;
}
```

现在故意犯两个错误。只暂存网页文件，并保留提交信息中的拼写错误 `redaing`。

```terminal
$ git add index.html
$ git commit -m "Add redaing to my hobbies"
[main b0c7144] Add redaing to my hobbies
 1 file changed, 1 insertion(+)
```

查看 `git status`。对 `style.css` 的修改应该仍未暂存。因为你还没有共享这次提交，可以替换它。先暂存漏掉的文件，再用正确的提交信息修改上一次提交。

```terminal
$ git add style.css
$ git commit --amend -m "Add reading to my hobbies"
[main cab53b1] Add reading to my hobbies
 Date: Thu Nov 12 10:09:00 2026 +0000
 2 files changed, 5 insertions(+)
```

[`--amend`](https://git-scm.com/docs/git-commit) 会根据暂存区当前的快照（snapshot）创建新提交，替换分支末端的提交。本例中的新提交既有新增的爱好，也有设置间距的规则。`Date:`（日期）显示的是这次修改保留下来的原作者日期。新提交的实际创建时间可能不同。检查一下结果。

```terminal
$ git log --oneline -2
cab53b1 (HEAD -> main) Add reading to my hobbies
5841c42 Ignore my private notes
```

新提交 `cab53b1` 紧挨着添加忽略规则的提交 `5841c42`。带有拼写错误的旧提交 `b0c7144` 已经不在这条历史线上了。新提交的信息和快照都变了，哈希值也随之改变。

::: tip
如果只是漏掉了文件，先暂存它，检查 `git diff --staged`，再用 `git commit --amend --no-edit` 保留原提交信息。替换后的提交会包含全部已暂存的改动。如果**只想修正提交信息**，又不想把已经暂存的无关改动带进去，可以用 `git commit --amend --only -m "MESSAGE"`，换上自己的信息，后面不加文件名。这两种用法都只适用于尚未共享的上一次提交。
:::

## “我想撤销上一次提交，但保留改动” {#reset}

假设你想重新组织上一次本地提交。先用 `git log --oneline -2` 和 `git status` 检查。按本练习的进度，最后一次提交应该是还没共享的新增阅读爱好的改动，工作区应该干净。如果已经推送了这次改动，请跳过重置，直接看[还原一节](#revert)。

`HEAD~1` 表示 `HEAD` 的第一个父提交，这里正是添加 `.gitignore` 的那个提交。[`git reset --soft`](https://git-scm.com/docs/git-reset) 把当前分支移到指定的提交上，暂存区和工作文件保持原样。在有些键盘上，按下 `~` 后再按 <kbd>Space</kbd> 才能输入波浪号。

```terminal
$ git reset --soft HEAD~1
$ git status
On branch main
Your branch is ahead of 'origin/main' by 1 commit.
  (use "git push" to publish your local commits)

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	modified:   index.html
	modified:   style.css
```

重置前，暂存区和最后一次提交里都有新增阅读爱好的改动。现在 `main` 退回到了添加忽略规则的提交，暂存区里仍然是两个文件修改后的版本。相对于新的 `HEAD`，这些修改就显示为已暂存的改动。“Your branch is ahead of 'origin/main' by 1 commit”（领先 'origin/main' 1 个提交）指的是添加忽略规则的提交，它还没有推送。

查看 `git diff --staged`，应该能看到阅读爱好那一行和设置间距的规则。把它们再一起提交一次，确认之前的工作都保留下来了。

```terminal
$ git commit -m "Add reading to my hobbies"
[main dc4f482] Add reading to my hobbies
 2 files changed, 5 insertions(+)
```

示例中的哈希值又变了。一次提交还包含时间戳等元数据。检查这次提交是否只包含打算提交的文件，然后推送本地的两个提交，即添加忽略规则和新增爱好这两次提交。

```terminal
$ git push
Enumerating objects: 10, done.
Counting objects: 100% (10/10), done.
Delta compression using up to 8 threads
Compressing objects: 100% (6/6), done.
Writing objects: 100% (7/7), 856 bytes | 856.00 KiB/s, done.
Total 7 (delta 2), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (2/2), completed with 2 local objects.
To https://github.com/your-username/my-page.git
   32cd9ea..dc4f482  main -> main
```

::: pitfall
**本练习中不要使用 `git reset --hard`。**它会用目标快照替换暂存区和已跟踪的文件。它可能破坏尚未提交的修改，甚至可能覆盖挡住目标路径的未跟踪文件。即使找到了旧提交，也无法靠它还原那些只在工作文件夹里改过、从未保存进该提交的内容。
:::

## “我想撤销一个已经在 GitHub 上的提交” {#revert}

新增阅读爱好的改动已经在 GitHub 上了。假设现在要撤销**整个**提交的影响。先用 `git status` 确认工作区干净，再看 `git show HEAD`。本例中的最新提交同时添加了 `Reading` 和设置间距的规则。如果只想去掉这项爱好，可以直接编辑网页，正常创建一次新提交。

本练习要用 [`git revert HEAD`](https://git-scm.com/docs/git-revert) 同时还原两处改动。如果 VS Code 打开了一个标签页，里面写着 `Revert "Add reading to my hobbies"`（还原“把阅读加入爱好列表”），关闭标签页接受这条信息，再回到终端。

```terminal
$ git revert HEAD
[main 3189807] Revert "Add reading to my hobbies"
 2 files changed, 5 deletions(-)
```

检查两处改动是否都已撤销，并确认 `.gitignore` 仍然存在。下面日志中的第一条是抵消改动的新提交。第二条是原来的提交，它仍在 GitHub 上。先看完日志，再执行下方的推送命令。

```terminal
$ git log --oneline -3
3189807 (HEAD -> main) Revert "Add reading to my hobbies"
dc4f482 (origin/main, origin/HEAD) Add reading to my hobbies
5841c42 Ignore my private notes
$ git push
Enumerating objects: 7, done.
Counting objects: 100% (7/7), done.
Delta compression using up to 8 threads
Compressing objects: 100% (4/4), done.
Writing objects: 100% (4/4), 471 bytes | 471.00 KiB/s, done.
Total 4 (delta 2), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (2/2), completed with 2 local objects.
To https://github.com/your-username/my-page.git
   dc4f482..3189807  main -> main
```

要还原较早的普通提交，先检查它的内容，再把它的哈希值代入 `git revert HASH`。后续的修改可能导致冲突。若要还原合并提交（merge commit），还需要决定以哪个父提交为比较基准。先阅读[还原合并提交的说明](troubleshooting_ZH.html#merge-parent)，再到单独的分支上尝试。

::: pitfall
**还原后，原来的历史依然可读。**如果推送了密码、令牌或密钥，立即到签发它的服务上撤销或更换凭据（credential）。若涉及其他私密材料，请通知相关负责人。按[敏感数据处理步骤](troubleshooting_ZH.html#sensitive)继续处理。事后删除文件无法收回别人已经取得的副本。
:::

## “我好像弄丢了一个提交” {#reflog}

你修改过一次提交，又重置过另一次提交。在这个本地仓库中，Git 通常会用 **reflog**（引用日志）记录 `HEAD` 最近的位置变化，既包括提交，也包括切换分支。请在当时操作的那个副本中查找。

```terminal
$ git reflog -7
3189807 (HEAD -> main, origin/main, origin/HEAD) HEAD@{0}: revert: Revert "Add reading to my hobbies"
dc4f482 HEAD@{1}: commit: Add reading to my hobbies
5841c42 HEAD@{2}: reset: moving to HEAD~1
cab53b1 HEAD@{3}: commit (amend): Add reading to my hobbies
b0c7144 HEAD@{4}: commit: Add redaing to my hobbies
5841c42 HEAD@{5}: commit: Ignore my private notes
32cd9ea HEAD@{6}: pull: Fast-forward
```

从下往上读，可以看到第 10 课的拉取（pull）、添加忽略规则、写错提交信息、修改上一次提交、重置、重新提交和还原。`HEAD@{0}` 是最新记录，`HEAD@{1}` 是上一条。随着你继续操作，这些编号会变化。

找一找 `Add redaing to my hobbies`。用 `git show HASH` 检查可能要找回的提交，把 `HASH` 换成**你自己**的哈希值。要保留某个提交，可以给它建一个新分支。下面的例子可以选做。请选择一个尚未使用的分支名，填入自己的哈希值。按本练习的步骤，提交信息有拼写错误的那个版本已经加上了阅读爱好，但还没有调整间距。凭这两点，就能核对是否找对了版本。

```terminal norun nocopy
$ git branch rescue b0c7144
```

`git branch` 会创建分支名，不会切换分支，也不会修改文件。用 `git show rescue` 检查保留下来的提交。如果分支名不同，请换成自己的分支名。找回并确认所需的全部内容之前，请保留这个分支。reflog 本身只在这个本地副本中，重新克隆仓库也不会把它带回来。

[Git 的 reflog 文档](https://git-scm.com/docs/git-reflog)列出的默认过期时间，一般记录是 90 天，从当前分支末端沿历史无法到达的记录是 30 天。配置和手动清理都可能改变实际情况。**恢复期限没有保证。**请尽快查找，趁提交还在，及时给需要的提交建一个分支。

## 我该用哪种撤销？ {#which}

::: figure id=fig-11-1
第一条路径只会丢弃已跟踪文件中**未暂存**的修改。第二条路径保留工作文件，重置对应的暂存条目。处理提交时，无论用哪种方式共享过提交，都按已经发布到 GitHub 来处理。最后一条路径用于在这个本地副本里寻找最近的提交。
:::

| 情况 | 命令 | 要检查什么 |
|---|---|---|
| 丢弃已跟踪文件中尚未暂存的修改 | `git restore FILE` | 会用暂存区中的版本覆盖工作文件 |
| 取回文件在旧提交中的版本 | `git restore --source HASH FILE` | 备份修改，确认该提交中有这个文件 |
| 取消文件的暂存 | `git restore --staged FILE` | 工作文件保持原样 |
| 让常规的暂存操作跳过某个未跟踪文件 | 在 `.gitignore` 中写入模式 | 如果新文件已经暂存，先取消暂存 |
| 修正上一次提交的信息或文件 | `git commit --amend` | 只能在共享前使用，先检查暂存内容 |
| 回退一个提交，保留文件 | `git reset --soft HEAD~1` | 只能在共享前使用，先检查第一个父提交 |
| 还原已共享的普通提交 | `git revert HASH` | 从干净的工作区开始，检查整次改动 |
| 查找最近的本地提交 | `git reflog` | 在当时操作的副本中查找 |

::: trouble
**我对一个已经发布的提交用了 `--amend` 或 `reset`，现在推送失败了。**先不要拉取或强制推送。拉取可能把想撤销的改动重新带回来。强制更新则可能让别人的工作从共享分支上消失。备份改过的文件，检查 `git status`，再用一个新的本地分支名保留当前提交。按[改写历史后的恢复步骤](troubleshooting_ZH.html#rewritten)比较两边的历史，在共享版本的基础上准备修正。

**`git revert` 因冲突停了下来。**查看 `git status`。像[第 6 课](lesson_06_ZH.html)那样解决冲突，保存并逐个暂存处理好的文件，再运行 `git revert --continue`。如果想取消正在进行的还原，使用 `git revert --abort`。

**`error: commit ... is a merge but no -m option was given.`**（这是一个合并提交，但没有指定 -m 选项。）先检查合并提交的各个父提交。只有当第 1 个父提交正是你想保留的那条历史时，`git revert -m 1 HASH` 才会按你想要的基准抵消合并带来的改动。原来的合并仍然留在历史里，所以再次合并同一分支时，之前还原掉的改动可能不会回来。继续之前，请先[确认应该选择哪个父提交](troubleshooting_ZH.html#merge-parent)。
:::

## 小结 {#summary}

- 决定撤销什么之前，先检查工作文件夹、暂存区和分支。
- `git restore FILE` 会用暂存区的版本覆盖工作文件。`git restore --staged FILE` 修改暂存区，保留工作文件。
- 忽略规则有助于避免误加文件，但无法从以前的提交中移除文件。
- 只修改或重置尚未共享的提交。要还原已经共享的改动，请创建新提交。
- 提交不见了，尽快查本地 reflog，找到后为它创建分支。

| 命令 | 作用 |
|---|---|
| `git restore --staged FILE` | 从 `HEAD` 恢复暂存区中的文件条目 |
| `git restore --source HASH FILE` | 用选定提交中的版本替换工作文件 |
| `git commit --amend -m "MESSAGE"` | 用已暂存的快照和新信息替换上一次提交 |
| `git reset --soft HEAD~1` | 把分支移到第一个父提交，暂存区和工作文件保持原样 |
| `git revert HASH` | 用一个新提交记录与原改动相反的修改 |
| `git reflog` | 显示本地 `HEAD` 最近的位置变化 |

## 自测题 {#quiz}

```quiz
? 上一次提交的信息中有拼写错误。提交尚未共享，也没有暂存其他改动。最简单的修正办法是什么？
- [x] `git commit --amend -m "the right message"`
- [ ] `git revert HEAD`
- [ ] 编辑一个文件并保存
> 修改上一次提交会替换分支末端的提交。因为没有其他已暂存的改动，项目快照保持不变。

? 想撤销 GitHub 上某个普通提交的全部影响，哪种做法能保留共享历史？
- [ ] `git reset --soft HEAD~1`，然后推送
- [x] 用 `git revert` 加上该提交的哈希值，检查结果后推送
- [ ] 用 `git commit --amend`，然后推送
> 还原会产生一个新提交。原来的改动和抵消它的改动都能在历史中看到。

? 在已有提交的仓库中，`git add .` 误把一个新建的本地笔记文件暂存了。怎样保留这个文件，同时避免常规提交把它带进去？
- [x] 对该文件用 `git restore --staged`，并在 `.gitignore` 中添加匹配的规则
- [ ] 先提交这个文件，再还原
- [ ] 不用处理，Git 能认出私人笔记
> 取消暂存能让新文件不进入本次提交。只要它仍未被跟踪，忽略规则就能让后续的常规暂存操作跳过它。

? 刚被 `--amend` 替换的本地提交，应该先到哪里找？
- [ ] 哪里都找不到，它会被立刻删除
- [ ] 从 GitHub 重新克隆的仓库里
- [x] 原来那个本地副本的 `git reflog` 中
> 在本地 `HEAD` 最近的位置记录中，往往能找到原来的哈希值。这些记录会过期，推送时也不会被共享。
```
