---
title: "在两个地方工作：拉取、推送、克隆"
lead: 在 GitHub 上编辑 README，把改动取回本地，再处理一次被拒绝的推送。最后，试着用另一份项目副本工作。
minutes: 40
needs: 第 7 课和第 8 课（`my-page` 已经放在 GitHub 上）
goals:
  - 用 `git pull` 把 GitHub 上的提交整合到当前分支
  - 解释推送为什么会被拒绝，并把两边的改动合到一起
  - 用 `git clone` 在本地创建一份独立的仓库副本
  - 掌握与他人共享改动的日常流程
---

## 为什么要拉取？ {#why}

在第 7 课中，你用 `git push` 把提交（commit）推送（push）到了 GitHub。即使你没有动过这台电脑上的文件，GitHub 上的分支（branch）也可能发生变化。你可能在网站上编辑了文件，从另一台电脑推送了提交，或者和别人共用一个分支，对方推送了自己的工作成果。

只用一台电脑也能试一试。在 VS Code 中打开 `my-page`，先运行 `git status` 检查。你应该在 `main` 上，工作区干净，也没有等待推送的提交。如果还有没做完的工作，请先保存并检查，再继续本课。

第 7 课中的 `git push -u origin main` 把本地的 `main` 和远程仓库（remote）`origin` 上的 `main` 配成了一对。本地分支跟踪的那个分支叫做**上游分支**（upstream）。这样，在本地 `main` 上用 `git pull` 拉取（pull）时，Git 就知道该到哪里查找改动了。

## 在 GitHub 上做的修改 {#web-edit}

用 [GitHub 的文件编辑器](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)给 README 添加一个链接。

::: where github
1. 在 `my-page` 的仓库（repository）页面上，确认选中的分支是 `main`。点击文件列表中的 `README.md`。
2. 在文件视图的右上角，点击铅笔图标。
3. 在文件末尾加一个空行，再加上 `See it live: https://your-username.github.io/my-page/`。把 `your-username` 换成你的 GitHub 用户名。
4. 点击 **Commit changes...**（提交更改）。用 `Update README.md`（更新 README.md）作为提交信息。在这个练习仓库里，选择直接提交到 `main`，再点击 **Commit changes**（提交更改）。确认 GitHub 上已经显示了新加的那一行。
:::

<!-- replay:
gh-web-edit your-username/my-page main README.md "Update README.md" <<'EOF'
# My page

My first project with Git and GitHub: a small personal web page.

See it live: https://your-username.github.io/my-page/
EOF
-->

回到 VS Code，看看 `README.md`。本地文件里还没有新加的那一行。Git 知道这次修改吗？

```terminal
$ git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

“Your branch is up to date with 'origin/main'”（你的分支与 'origin/main' 一致）表示你的 `main` 和 `origin/main` 一致。后者叫作**远程跟踪分支**（remote-tracking branch），是 Git 在本地记下的 `origin` 上 `main` 的位置。你在网页上修改文件后，这份记录还没有刷新，所以两者依然一致。`git status` 只比较本地的记录，不会去询问 GitHub。

如果已经看到“Your branch is behind 'origin/main' by 1 commit”（你的分支落后于 'origin/main' 1 个提交），可能是 VS Code 已在后台**获取**（fetch）了这个提交。获取操作会更新 `origin/main`，本地的 `main` 和正在编辑的文件则保持原样。无论是哪种情况，接下来都运行 `git pull`。

```terminal
$ git pull
remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Compressing objects: 100% (3/3), done.
remote: Total 3 (delta 0), reused 3 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 441 bytes | 441.00 KiB/s, done.
From https://github.com/your-username/my-page
   a478f84..0399de7  main       -> origin/main
Updating a478f84..0399de7
Fast-forward
 README.md | 2 ++
 1 file changed, 2 insertions(+)
```

这次拉取分两步完成。

1. **获取。**Git 下载所需的新数据。含有 `main -> origin/main` 的一行表示本地记录从 `a478f84` 移到了 `0399de7`。如果之前已获取过这个提交，你可能只看到第二步的输出。你的哈希值（hash）和传输细节会有所不同。
2. **整合改动。**自从两个分支上一次指向同一个提交以来，本地的 `main` 没有新增提交。Git 只需把 `main` 向前移到那个新提交，这就是第 5 课讲过的 `Fast-forward`（快进）。再到 VS Code 里看看 `README.md`。新增的空行和链接正好对应输出中插入的 2 行。

::: keyidea
**`git status` 检查的是本地信息。**要刷新远程仓库在本地的记录，可以用 `git fetch`。如果还想把上游分支的改动整合到当前分支，就用 `git pull`。
:::

## 两边都有修改时 {#diverged}

现在，在 GitHub 上再做一处修改，在自己的电脑上做另一处修改。这次刻意在两次修改之间**跳过拉取**这一步。

::: where github
在 GitHub 上再次编辑 `README.md`。在末尾加一个空行，再加上 `Made while learning Git.`。仍然用 `Update README.md` 作为提交信息，直接提交到 `main`。
:::

<!-- replay:
gh-web-edit your-username/my-page main README.md "Update README.md" <<'EOF'
# My page

My first project with Git and GitHub: a small personal web page.

See it live: https://your-username.github.io/my-page/

Made while learning Git.
EOF
-->

在自己的电脑上，把 `Cooking` 加到 `index.html` 的爱好列表中，保存文件。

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
  </ul>
</body>
</html>
```

先暂存网页文件，提交，再尝试推送。这次推送按预期会失败。

```terminal
$ git add index.html
$ git commit -m "Add cooking to my hobbies"
[main 2a80ae8] Add cooking to my hobbies
 1 file changed, 1 insertion(+)
$ git push
To https://github.com/your-username/my-page.git
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'https://github.com/your-username/my-page.git'
hint: Updates were rejected because the remote contains work that you do not
hint: have locally. This is usually caused by another repository pushing to
hint: the same ref. If you want to integrate the remote changes, use
hint: 'git pull' before pushing again.
hint: See the 'Note about fast-forwards' in 'git push --help' for details.
```

重点看 `[rejected]`（已拒绝）。两次提交都还在。GitHub 的 `main` 上有对 README 的修改，本地的 `main` 上有新增爱好的修改。这两个提交中，任何一个都不是在另一个的基础上做的，这就叫分支出现了**分叉**（diverged）。

普通推送要把远程分支向前移动，前提是要推送的历史里已经包含该远程分支当前指向的提交。如果直接把远程分支移到新增爱好的提交，README 的改动就会从该分支的历史里消失。为了保护这次改动，Git 阻止了推送。若后台已经获取了修改 README 的提交，提示可能是 `(non-fast-forward)`（无法快进），而不是 `(fetch first)`（请先获取）。在本练习中，这两种提示的原因相同。

::: figure id=fig-09-2
网页上的改动 W 和本地改动 L 有共同的起点。拉取产生合并提交（merge commit）M 后，M 的历史中既有 W，也有 L。接下来推送时，GitHub 上的分支就能从 W 前进到 M。
:::

运行 `git pull`。按第 2 课的合并（merge）设置，Git 可以自动合并这两处改动。VS Code 可能会打开 `MERGE_MSG` 标签页，里面的提交信息类似“Merge branch 'main' of https://github.com/your-username/my-page”（合并 https://github.com/your-username/my-page 的 'main' 分支）。关闭这个标签页接受提交信息，再回到终端（terminal）。如果 Git 已自行完成，直接继续即可。

```terminal
$ git pull
remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Compressing objects: 100% (2/2), done.
remote: Total 3 (delta 1), reused 3 (delta 1), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 386 bytes | 386.00 KiB/s, done.
From https://github.com/your-username/my-page
   0399de7..1b84697  main       -> origin/main
Merge made by the 'ort' strategy.
 README.md | 2 ++
 1 file changed, 2 insertions(+)
```

网页上改的是 `README.md`，本地改的是 `index.html`。Git 能保留两处改动，无需你来取舍。摘要里只提到了 `README.md`，因为本地分支已经有了新增爱好的改动。检查这两个文件，再把合并后的历史推送上去。

```terminal
$ git push
Enumerating objects: 9, done.
Counting objects: 100% (8/8), done.
Delta compression using up to 8 threads
Compressing objects: 100% (5/5), done.
Writing objects: 100% (5/5), 745 bytes | 745.00 KiB/s, done.
Total 5 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
To https://github.com/your-username/my-page.git
   1b84697..22893c9  main -> main
```

下面这张图可以从下往上读。

```terminal
$ git log --oneline --graph -4
*   22893c9 (HEAD -> main, origin/main, origin/HEAD) Merge branch 'main' of https://github.com/your-username/my-page
|\
| * 1b84697 Update README.md
* | 2a80ae8 Add cooking to my hobbies
|/
* 0399de7 Update README.md
```

两条线都从 `0399de7` 出发。左边经过 `2a80ae8`（新增爱好），右边经过 `1b84697`（修改 README），最后在合并提交 `22893c9` 处汇合。现在 `main` 和 `origin/main` 都指向这里。如果还看到 `origin/HEAD`，它是本地对远程仓库默认分支的记录。这里它指向 `origin/main`。这条记录也可能不存在，或者还没更新。

::: tip
如果两边把同几行改成了不同的内容，Git 可能会因为合并冲突（merge conflict）而停下。按[第 6 课的步骤](lesson_06_ZH.html)操作。先看 `git status`，逐一解决冲突，用 `git add FILE` 暂存每个解决了冲突的文件，再用 `git commit` 完成合并。检查结果后再运行 `git push`。
:::

::: trouble
**`Your local changes to the following files would be overwritten by merge`**（合并会覆盖你对下列文件的本地修改）。先停下来，查看 `git status`、`git diff` 和 `git diff --staged`。拿不准的内容另外备份。只提交你确实希望保留在项目里的改动，等工作区干净了再拉取。

**`fatal: Need to specify how to reconcile divergent branches`**（需要指定如何处理分叉的分支）或 **`Not possible to fast-forward`**（无法快进）。你的[拉取设置](https://git-scm.com/docs/git-pull)可能与本课不同。仅靠快进无法合并两条分叉的历史。如果你在这个练习仓库的 `main` 上，工作区干净，且没有正在进行的合并，可以用 `git pull --no-rebase` 指定本次拉取采用合并方式。如果练习仓库设置为只允许快进，而你想明确允许本次拉取创建合并提交，可以改用 `git pull --no-rebase --ff`。检查结果后再推送。参与共享项目时要遵循团队约定。另见[如何处理分叉的分支](troubleshooting_ZH.html#reconcile)。
:::

## 第二份副本：git clone {#clone}

要在另一台电脑上开始工作，可以**克隆**（clone）一个你有权读取的仓库。普通的[克隆操作](https://git-scm.com/docs/git-clone)会下载仓库中已经发布的分支历史，设置好 `origin`，再为默认分支创建并切换到对应的本地分支。只存在于第一台电脑上的文件和提交不会被复制过来。GitHub 上的议题和拉取请求讨论也会留在网站上。

在仓库页面上点击 **Code**（代码），再点击 **HTTPS** 下方地址旁的复制图标。

用自己的项目模拟在第二台电脑上工作。先往上走一层，离开 `my-page`，让新副本和原文件夹（folder）并排放置。

```terminal
$ cd ..
$ pwd
/Users/you
```

`cd` 表示切换目录（change directory），`..` 表示上一级文件夹。现在 `pwd` 应该显示存放 `my-page` 的文件夹。按第 3 课的步骤，它就是你的主文件夹（home folder）。示例显示的是 macOS 上的路径（path）。在 Windows 的 Git Bash 中通常是 `/c/Users/you`，在 Linux 上通常是 `/home/you`。如果仍在 `my-page` 里面，先别继续。

把新副本命名为 `my-page-laptop`。下一条命令（command）要用你自己的仓库地址。这个框里有 `your-username`，所以没有**复制**按钮。

```terminal nocopy
$ git clone https://github.com/your-username/my-page.git my-page-laptop
Cloning into 'my-page-laptop'...
remote: Enumerating objects: 46, done.
remote: Counting objects: 100% (46/46), done.
remote: Compressing objects: 100% (32/32), done.
remote: Total 46 (delta 15), reused 43 (delta 12), pack-reused 0 (from 0)
Receiving objects: 100% (46/46), 5.05 KiB | 5.05 MiB/s, done.
Resolving deltas: 100% (15/15), done.
```

进入新副本。切换终端所在的文件夹后，VS Code 左边的文件列表仍然显示原来的 `my-page`。如果不确定命令会影响哪个副本，随时可以用 `pwd` 查看。

```terminal
$ cd my-page-laptop
$ ls
README.md  index.html  style.css
$ git log --oneline -3
22893c9 (HEAD -> main, origin/main, origin/HEAD) Merge branch 'main' of https://github.com/your-username/my-page
2a80ae8 Add cooking to my hobbies
1b84697 Update README.md
$ git remote -v
origin	https://github.com/your-username/my-page.git (fetch)
origin	https://github.com/your-username/my-page.git (push)
```

三个文件应该都在，列出顺序可能不同。把最上面的提交与刚才图中的提交比较一下。两个副本最初指向同一个最新提交，新副本的 `origin` 也已经指向你的 GitHub 仓库。每个副本都有自己的本地分支和暂存区（staging area）。修改其中一个副本，另一个不会自动更新。要共享改动，先在一个副本中提交并推送，再在另一个副本中拉取。

如果真的换了一台电脑，还要在那台电脑上完成[第 2 课的设置](lesson_02_ZH.html)，再用 VS Code 打开克隆得到的文件夹。读取公开仓库不需要写权限，但推送时必须使用有相应权限的账户。需要登录（sign in）时，请按[第 7 课](lesson_07_ZH.html)的步骤操作。

回到原项目，为第 10 课做准备。

```terminal
$ cd ../my-page
$ pwd
/Users/you/my-page
```

你可以保留 `my-page-laptop`。以后若想移除它，先检查有没有需要保留的文件，包括被忽略的文件，以及尚未共享的本地提交。确认它只是多余的副本后，再把这个副本移到回收站或废纸篓。

::: trouble
**`fatal: destination path 'my-page-laptop' already exists and is not an empty directory.`**（目标路径 'my-page-laptop' 已经存在，而且不是空目录。）Git 需要一个新文件夹或空文件夹。保留原有内容，另选一个没用过的名字，并在 `git clone` 和随后的 `cd` 中都使用新名字。

**副本跑到了 `my-page` 里面。**先不要在外层项目里运行 `git add .`。在外层项目中用 `pwd` 和 `git status` 检查位置和状态。如果已经暂存了内层文件夹，请先按[嵌套仓库的排查步骤](troubleshooting_ZH.html#embedded)处理。如果还没有暂存，先确认目标位置没有同名文件夹，再用文件管理器把内层文件夹连同隐藏的 `.git` 文件夹整体移到与原项目并列的位置。
:::

## 日常流程 {#routine}

以下流程适用于已经与 GitHub 上的对应分支配对的本地分支。

::: figure id=fig-09-1
先确认工作区干净，再拉取。每次完成一小步就暂存并提交，最后推送想要共享的提交。只保存在这台电脑上的内容，请另外备份。
:::

1. **开始工作。**用 `pwd` 和 `git status` 检查所在文件夹和分支。准备好后运行 `git pull`。
2. **修改文件。**编辑并保存，查看 `git diff`，用 `git add FILE` 暂存选定的文件，运行 `git commit` 前再用 `git diff --staged` 检查一次。
3. **结束工作。**运行 `git push` 并确认推送成功。推送只会带上所推分支历史中已经提交的工作。

你工作时，别人仍然可以推送。如果推送被拒绝，先[查明原因](troubleshooting_ZH.html#sync)。在本课双方各有一个新提交的例子里，拉取并检查合并结果后就可以再推送了。

## 小结 {#summary}

- `git status` 会把本地分支与本地记下的上游分支位置进行比较。
- `git pull` 先执行获取。按本系列的设置，有新内容时，它接着会快进或合并。
- 如果两边各自有了新提交，先合并并检查结果，再推送。
- `git clone URL` 会创建独立的本地仓库，并设置好 `origin`。
- `cd FOLDER` 改变终端当前所在的文件夹，`cd ..` 则返回上一级。

| 命令 | 作用 |
|---|---|
| `git fetch` | 更新本地对远程仓库各分支的记录 |
| `git pull` | 获取改动并将它们合并到当前分支 |
| `git clone URL [FOLDER]` | 克隆仓库。目标文件夹名可选，输入命令时不要带上方括号 |
| `cd FOLDER`、`cd ..` | 切换终端所在的文件夹，或返回上一级 |

## 自测题 {#quiz}

```quiz
? 你在 GitHub 的 `main` 上提交了对 README 的修改。本地运行 `git status` 时，为什么仍显示 `main` 和 `origin/main` 一致？
- [ ] 网页上的修改一定失败了
- [x] 网页上的修改完成后，本地记录 `origin/main` 还没刷新
- [ ] `git status` 询问了 GitHub，发现没有新提交
> 比较时用的是本地记录。获取操作可以刷新这份记录，而本地文件仍保持原样。

? 和本课一样，工作区干净，本地 `main` 与 GitHub 的 `main` 各有一个新提交。推送时看到 `(fetch first)`，该怎么办？
- [ ] 再暂存一次文件
- [x] 运行 `git pull`，完成合并并检查结果，再运行 `git push`
- [ ] 不断重复 `git push`
> 合并后，要推送的历史里就有了双方的提交。重复原来的推送操作无法把它们合并起来。

? 本课中普通的 `git clone` 操作会给你什么？
- [ ] 只有文件的最新版本
- [ ] 文件和历史记录，但需要自己设置 `origin`
- [x] 一个本地仓库，包含已发布的历史记录、工作文件夹和已经设置好的 `origin`
> 克隆得到的仓库可以获取更新。能够克隆项目，并不自动意味着你有权向它推送。

? 你在共享分支上，工作区干净。准备开始下一项修改时，应该先做什么？
- [x] 先拉取
- [ ] 先推送
- [ ] 重新克隆项目
> 先拉取能让你在已经共享的工作基础上继续修改。你工作期间，别人依然可能推送新提交。
```
