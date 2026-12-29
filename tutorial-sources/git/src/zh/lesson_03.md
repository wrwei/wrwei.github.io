---
title: 你的第一个仓库
lead: 为你的项目建一个文件夹，把它变成 Git 仓库，写一个小网页，再为它保存第一个快照。
minutes: 40
needs: 第 2 课（已安装 Git 和 VS Code，备好公开署名和 GitHub 的 noreply 地址）
goals:
  - 在 VS Code 中打开项目文件夹，并在终端里弄清自己在哪儿
  - 用 `git init` 把文件夹变成 Git 仓库
  - 用 `git status` 查看 Git 注意到了什么
  - 用 `git add` 和 `git commit` 保存快照
  - 用 `git log` 查看你的历史记录
---

## 为项目建一个文件夹 {#folder}

你的项目是一个小小的个人网页。为它新建一个叫 `my-page` 的文件夹。如果已经有同名文件夹，先确认里面有什么。若里面是别的项目，就别动它。你可以在其他位置新建一个空的 `my-page` 文件夹，在后面的课程里一直使用那个路径（path）。

::: where vscode
1. 打开 **File**（文件）菜单，点击 **Open Folder...**（打开文件夹）。
2. 在弹出的窗口中，进入你的主文件夹（home folder），也就是电脑通常存放你个人文件的地方。
   - Windows：点击窗口顶部的地址栏，输入 `%USERPROFILE%`，然后按 <kbd>Enter</kbd>。
   - macOS：按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>。
   - Linux：点击左侧列表中的 **Home**（主文件夹）。
3. 点击 **New folder**（新建文件夹，Mac 上写作 **New Folder**），输入 `my-page`，然后确认。Linux 上可以找带加号的文件夹图标。也可以先用文件管理器建好文件夹。
4. 选中 `my-page`，点击 **Open**（打开），Windows 上的按钮叫 **Select Folder**（选择文件夹）。
5. VS Code 可能会问“Do you trust the authors of the files in this folder?”（你信任此文件夹中文件的作者吗？）如果打开的是自己刚建的空文件夹，请点击 **Yes, I trust the authors**（是的，我信任这些作者）。若有信任整个上级文件夹的选项，别勾选。如果看到了陌生文件，请先确认打开的位置，再决定是否[信任该文件夹](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)。
6. 打开终端：**Terminal**（终端）> **New Terminal**（新建终端）。
:::

<!-- replay:
mkdir -p ~/my-page
@cd ~/my-page
-->

新建的终端通常会在项目文件夹中打开。用 `pwd` 确认位置。它是“print working directory”的缩写，意思是显示当前所在的文件夹。

```terminal
$ pwd
/Users/you/my-page
```

输出的是文件夹的路径。在 Windows 的 Git Bash 中，可能显示为 `/c/Users/you/my-page`，在 Linux 上可能是 `/home/you/my-page`。如果显示的是别的地方，请检查打开的文件夹，再次选择 **Terminal** > **New Terminal**。

现在输入 `ls`（“list”，列出）看看文件夹里有什么：

```terminal
$ ls
```

这个例子里没有输出。默认情况下，`ls` 会跳过以点开头的名称，所以文件夹里仍可能有隐藏文件。

::: tip
创建文件前，用 `pwd` 核对路径，再用 `ls` 看看里面有什么。如果原本想打开空文件夹，却看到了别人的文件，请先停下，打开正确的文件夹。
:::

## 把文件夹变成仓库 {#init}

到目前为止，`my-page` 只是一个普通的文件夹。问问 Git 它怎么看这个文件夹：

```terminal
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

对于这个新文件夹，看到这条消息是正常的。Git 在这里和上面各级文件夹中都没有找到仓库。如果 `git status` 显示了分支名或列出了文件，先停下来。你可能已经在某个仓库里了。请先[确认 Git 正在管理哪个文件夹](troubleshooting_ZH.html#starting)。

如果看到了上面那条消息，就用 `pwd` 确认自己在刚建好的 `my-page` 文件夹里，然后再输入：

```terminal
$ git init
Initialized empty Git repository in /Users/you/my-page/.git/
```

Git for Windows 可能会把同一位置显示为 `C:/Users/you/my-page/.git/`。末尾的 `.git` 就在你选定的文件夹里。

`git init`（“initialise”，初始化）会把文件夹变成一个**仓库**（repository），也就是 Git 会为它保存历史记录的文件夹。每个项目只需要这样做一次。

Git 把这些历史记录保存在项目里一个叫 `.git` 的隐藏文件夹中。`ls -a` 会连隐藏文件也一起列出来：

```terminal
$ ls -a
.  ..  .git
```

`.` 表示当前文件夹，`..` 表示上一级文件夹。有些终端会在文件夹名后加上 `/`，显示为 `./  ../  .git/`。VS Code 的资源管理器通常会隐藏 `.git`，里面的内容交给 Git 管理就好。

::: pitfall
即使是在错误的文件夹里初始化的，也请保留 `.git`，里面可能有本地历史的唯一副本。如果只复制看得见的文件，就带不走这些快照（snapshot）。
:::

再问一次 Git：

```terminal
$ git status
On branch main

No commits yet

nothing to commit (create/copy files and use "git add" to track)
```

“On branch main”（在 main 分支上）说明当前工作线名为 `main`。第 5 课会讲分支（branch）。“No commits yet”（还没有提交）表示这个仓库的当前分支还没有保存快照。Git 把快照的记录叫作**提交**（commit）。

如果新建的练习仓库显示的是 `master`，请参阅[分支改名说明](troubleshooting_ZH.html#old-git)。第 2 课里的设置对新建的仓库生效，以后改动这项设置也不会给已有分支改名。

::: trouble
**`git init` 显示“Reinitialized existing Git repository”（重新初始化了已有的 Git 仓库）。**这里原本就有仓库。如果你只是在新建的 `my-page` 文件夹里重复运行了 `git init`，可以继续。如果你没想到这里会有仓库，先停下来，按下面的方法核对路径。别动 `.git`，里面可能保存着以前的工作成果。

**`git init` 消息里的路径指向 `my-page` 以外的位置。**先别运行 `git add` 或 `git commit`，也不要删除或移动 `.git`。运行 `pwd` 查看自己在哪里，再用 `git rev-parse --show-toplevel` 查看 Git 正在管理哪个文件夹。如果显示的是主文件夹或其他意料之外的位置，请先按[问题排查步骤](troubleshooting_ZH.html#starting)核实情况，再继续。
:::

## 编写你的网页 {#page}

本课的网页是一个名叫 `index.html` 的纯文本文件。浏览器读入其中的 HTML，显示一个标题和一段文字。现在先在自己的电脑上查看。

::: where vscode
1. 左侧的文件列表叫作 **Explorer**（资源管理器）。把鼠标移到 `MY-PAGE` 标题上，点击 **New File...**（新建文件）图标（一张带加号的纸）。如果看不到文件列表，请按 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>（Mac 上按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>）。
2. 用小写字母输入 `index.html`，按 <kbd>Enter</kbd>。文件会在编辑器中打开。
3. 点击下方文件框上的**复制**按钮，在空文件里点一下，按 <kbd>Ctrl</kbd>+<kbd>V</kbd> 粘贴（Mac 上按 <kbd>Cmd</kbd>+<kbd>V</kbd>）。再按 <kbd>Ctrl</kbd>+<kbd>S</kbd> 立即保存（Mac 上按 <kbd>Cmd</kbd>+<kbd>S</kbd>）。
:::

::: tip
粘贴完整示例有助于让文件内容与后面的课程保持一致。如果自己输入 HTML，VS Code 可能会自动补上 `</p>` 这样的结束标签。记得检查有没有重复的标签。
:::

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
</body>
</html>
```

学本系列不需要懂 HTML。`<h1>` 这一行生成标题，`<p>` 这一行生成段落。以后可以把网页改成中文，现在先保留示例中的英文，方便与后面几课的输出对照。

想预览网页，在 Explorer 中右键点击 `index.html`。Windows 上选择 **Reveal in File Explorer**（在文件资源管理器中显示），macOS 上选择 **Reveal in Finder**（在访达中显示），Linux 上选择 **Open Containing Folder**（打开所在的文件夹）。双击 `index.html`。如果打开的是编辑器，就改从浏览器里打开这个文件。页面上应该有“Hello, I'm learning Git!”（你好，我正在学 Git！）这个标题和一段文字，网页此时还只在本机上。

## 问问 Git 看到了什么 {#status}

点一下底部的终端面板，这样你输入的内容才会进到终端里，而不是进到你的文件里。然后输入：

```terminal
$ git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	index.html

nothing added to commit but untracked files present (use "git add" to track)
```

Git 在“Untracked files”（未跟踪的文件）下面列出了 `index.html`。**未跟踪**（untracked）的文件在文件夹里，但 Git 还没有为下一张快照准备这个文件的版本。注意括号里的提示。拿不准时，运行 `git status`，既看各组的标题，也看文件名。

::: trouble
**在 Mac 上，`git status` 还列出了 `.DS_Store`。**这是访达（Finder）可能创建的隐藏文件。这次快照不用包含它。可以参考[第 2 课第 6 步](lesson_02_ZH.html#defaults)中的可选设置来忽略它，再用 `git status` 检查。如果只是让它保持未跟踪状态，提交后它仍可能出现在列表里。下一条命令只会添加 `index.html`。
:::

## 选好要放进快照的内容：git add {#add}

保存快照分两步。第一步，选好要放进快照的内容：

```terminal
$ git add index.html
```

`git add` 成功时通常没有输出。现在检查一下它做了什么。

```terminal
$ git status
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
	new file:   index.html
```

现在，`index.html` 出现在“Changes to be committed”（要提交的改动）下面。Git 准备好的是你运行 `git add` 时磁盘上保存的那个版本。**暂存区**（staging area，也叫索引）描述了下一张快照的内容。之后即使再编辑文件，已暂存的版本也保持不变，直到再次添加该文件。参见 [Git 如何添加文件内容](https://git-scm.com/docs/git-add)。

::: analogy
可以把准备快照想成整理相册。`git add` 把一张洗好的照片放进相册。之后再修改原图，不会改变已经放进去的照片。`git commit` 保存的是整理好的整本相册。
:::

假设你在一个文件里改好了标题，又在另一个文件里写了一半草稿。你可以只添加改好标题的那个文件。对于其他已跟踪（tracked）的文件，只要没有暂存新的改动，下次提交就会沿用之前提交的版本。新草稿可以留到以后再提交。

::: trouble
**`fatal: pathspec 'index.html' did not match any files`（没有找到与指定路径匹配的文件）。**用 `pwd` 核对文件夹，用 `ls` 核对拼写。对照 Explorer 中的名称，检查大小写和有没有多出来的扩展名，例如 `.txt`。把文件保存到正确的位置，再试一次。

**警告提到了 `LF` 和 `CRLF`。**这是表示行尾的两种方式。用 `git status` 检查文件是否已经暂存，再查看[这条警告的说明](troubleshooting_ZH.html#crlf)。
:::

## 拍下快照：git commit {#commit}

首次提交前，请确认“Changes to be committed”下面只有 `index.html`。再核对 Git 将记录的署名和邮箱。

- 如果第 2 课里保留了另一套全局署名和邮箱，就在这里单独设置练习项目。在 `my-page` 中输入 `git config user.name "Your Name"`，把示例名字换成你愿意公开的署名。再输入 `git config user.email "YOUR_NOREPLY_ADDRESS"`，把占位符换成从[第 2 课第 5 步](lesson_02_ZH.html#identity)复制的完整地址。省略 `--global`，这些设置就只对当前仓库生效。
- 在这个文件夹中分别运行 `git var GIT_AUTHOR_IDENT` 和 `git var GIT_COMMITTER_IDENT`。第一条显示作品作者，第二条显示记录这次提交的人。本例中，两条都应显示你选定的署名和 `noreply` 地址，后面是时间信息。任何一项不对，都先停下来，改好再提交。参见 [Git 的身份检查说明](https://git-scm.com/docs/git-var)。

暂存的文件和两项身份信息都核对无误后，就可以保存快照了。

```terminal
$ git commit -m "Add my first web page"
[main (root-commit) c50e3a0] Add my first web page
 1 file changed, 11 insertions(+)
 create mode 100644 index.html
```

`git commit` 在本机保存快照，`-m` 选项用来提供提交信息。可以把它写成简短的指令，例如“Add my first web page”（添加我的第一个网页），让翻阅历史的人一眼看出这次修改的目的。此时还没有任何内容传到 GitHub。

输出的意思是：

- `main` 是当前分支。`root-commit`（根提交）表示这次提交没有更早的提交作为父提交，是这段历史的起点。
- `c50e3a0` 是提交**哈希值**（hash）的缩写。Git 根据提交记录算出这个标识符。记录包括指向快照的标识、提交信息、作者与提交者信息、时间以及父提交的标识（如果有的话）。你得到的哈希值通常会不同。
- `1 file changed, 11 insertions(+)` 在这里表示新增了一个文件，共十一行。
- `create mode 100644 index.html` 表示 Git 记录了一个没有设置可执行位的新普通文件。

再查看一次状态：

```terminal
$ git status
On branch main
nothing to commit, working tree clean
```

你编辑文件的地方叫作**工作文件夹**（working folder），Git 称之为“working tree”（工作区）。在这里，“working tree clean”（工作区干净）表示 `git status` 没有报告已暂存的改动、已跟踪文件中未暂存的改动，也没有列出未跟踪的文件。被忽略的文件可能仍然存在，编辑器中未保存的改动也不会被 Git 看到。工作区干净不能说明提交是否已经发到 GitHub。

::: trouble
**`Author identity unknown`（作者身份未知）和“Please tell me who you are”（请告诉我你是谁）。**Git 无法确定所需的身份信息。按上面的方法检查名字和邮箱，再运行 `git status`。如果正确的文件仍在暂存区，重新运行上面那条 `git commit` 命令。如果提交已经成功，但地址不对，请先别上传，查阅[如何更正作者信息](troubleshooting_ZH.html#identity)。

**我运行 `git commit` 时没有加 `-m`，VS Code 打开了 `COMMIT_EDITMSG`。**在第一行写下提交信息，保存并关闭这个标签页，然后查看终端里的结果。用本课的默认设置时，提交信息留空并关闭标签页就会取消提交。

**`nothing added to commit`（没有添加要提交的内容）。**Git 找不到已暂存的改动。用 `git status` 检查。如果 `index.html` 就是你准备提交的新文件，运行 `git add index.html`，再核对一次状态，然后提交。
:::

## 查看历史记录：git log {#log}

```terminal
$ git log
commit c50e3a0c6ce098bd6f6ca0fa80fcc20a3965c2d8 (HEAD -> main)
Author: Your Name <12345678+your-username@users.noreply.github.com>
Date:   Wed Nov 4 10:11:00 2026 +0000

    Add my first web page
```

默认情况下，`git log` 从当前提交开始，列出通向这次提交的历史。这里还只有一条记录。

- `commit` 后面是完整的哈希值。前面看到的 `c50e3a0` 是它的开头几位。如果两个标识符的开头相同，Git 可以多显示几位来区分它们。
- `(HEAD -> main)` 标出了当前分支 `main` 的末端。第 5 课会解释这些标记。
- `Author`（作者）和 `Date`（日期）显示记录的作者和作者日期。请在自己的屏幕上核对这些信息，尤其是邮箱地址。
- 缩进的那一行是你的提交信息。

::: tip
如果 `git log` 打开了分页器，按 <kbd>Space</kbd> 查看更多，按 <kbd>q</kbd> 退出。若终端提示符（prompt）已经出现，就不用再退出了。
:::

## 你的工作所在的三个地方 {#areas}

现在你已经认识了 Git 关心的三个地方：

::: figure id=fig-03-1
你在**工作文件夹**中编辑并保存文件。`git add` 更新**暂存区**中该文件的版本。`git commit` 把准备好的快照记入**仓库**。工作文件始终留在原处。
:::

| 地方 | 存放什么 | 怎样放进去 |
|---|---|---|
| 工作文件夹 | 磁盘上保存的文件 | 编辑并保存 |
| 暂存区 | 为下次提交准备好的项目版本 | 用 `git add` 更新 |
| 仓库 | 已记录的快照及其历史 | 用 `git commit` 保存 |

提交后，暂存区通常仍然描述刚刚提交的快照。变空的是等待提交的**改动清单**。[Git 状态命令](https://git-scm.com/docs/git-status)会比较准备好的快照和上一次提交，还会检查磁盘上有没有进一步的修改。下面的模型只在中间一栏显示等待提交的改动。

::: widget name=three-areas
演示里只有一个文件，不会改动你的实际项目。先直接点击 **git commit**，看看还没添加文件时会发生什么。再依次点击 **git add index.html**、**编辑 index.html** 和 **git commit**。提交的是哪个版本？第一次提交记录的是第 1 版，第 2 版还在工作文件夹中。看看状态里有没有 `Changes not staged for commit`（尚未暂存的改动）。
:::

## 小结 {#summary}

- `git init` 把一个文件夹变成仓库，每个项目只需一次。历史记录就保存在 `.git` 里。
- `git add` 准备你选定的版本，`git commit -m "..."` 保存准备好的快照。
- `git status` 显示 Git 看到了什么，还会提示你下一步该做什么。要经常运行它。
- `git log` 从当前提交开始回溯历史。

| 命令 | 作用 |
|---|---|
| `pwd` | 显示终端当前所在的文件夹 |
| `ls`、`ls -a` | 列出文件夹里的文件（`-a`：连隐藏文件也列出） |
| `git init` | 把当前文件夹变成仓库 |
| `git status` | 显示哪些内容有改动、哪些已暂存 |
| `git add FILE` | 暂存文件当前保存在磁盘上的版本 |
| `git commit -m "MESSAGE"` | 记录准备好的快照，附带提交信息 |
| `git log` | 查看当前历史（按 <kbd>q</kbd> 退出分页器） |

## 自测题 {#quiz}

```quiz
? 在新文件夹里首次运行 `git init` 之前，为什么 `git status` 会显示 `fatal: not a git repository`（不是 Git 仓库）？
- [ ] 没有安装 Git
- [x] Git 在当前文件夹及所检查的上级文件夹中都没找到仓库
- [ ] 仓库坏了
> 在已有仓库之外新建项目时，这是正常的。若本来想操作已有项目，先用 `pwd` 确认打开的文件夹是否正确。

? 从工作区干净的状态开始，你只新建了 `about.html`，随即尝试 `git commit -m "Add about page"`。为什么 Git 显示“nothing added to commit”（没有添加要提交的内容）？
- [ ] 提交信息太短了
- [x] 没有已暂存的改动，你还没运行 `git add about.html`
- [ ] 新文件必须用 `git init` 来提交
> 新文件还未跟踪。先暂存它，核对改动清单，然后再提交。

? 首次提交后显示“working tree clean”（工作区干净），是什么意思？
- [ ] `.git` 文件夹是空的
- [ ] 所有文件都被删除了
- [x] Git 没有报告项目中有待处理的改动
> 没有已暂存的改动，已跟踪文件也没有变化，也没有列出任何未跟踪文件。被忽略的文件仍可能存在。

? 为什么你的提交哈希值和本课里的不一样？
- [ ] 你的 Git 版本不同
- [x] 作者信息和时间都属于提交记录，你的这些信息通常和示例不同
- [ ] 你做错了什么
> 哈希值取决于整条提交记录。即使文件内容完全相同，只要记录的时间不同，哈希值就可能不同。
```
