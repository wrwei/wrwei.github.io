---
title: 问题排查
lead: 查找 Git 的报错或症状。先确认当前状态，再选择保留工作成果的处理办法。
---

<!-- replay:
git config --global user.name "Your Name"
git config --global user.email "12345678+your-username@users.noreply.github.com"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"
git config --global pull.rebase false
-->

## 先做这几件事 {#first}

1. **读完整条消息。**以 `hint:` 开头的行常会提示下一步该做什么。
2. **运行 `git status`。**查看当前分支、已暂存的文件和未完成的操作。
3. **用 `pwd` 检查所在的文件夹。**修改文件前先确认路径。
4. **备份需要保留的成果。**[第 11 课](lesson_11_ZH.html)介绍如何在本机记录还在时找回提交。Git 可能没有保存你尚未存盘的编辑或未跟踪的文件。遇到不熟悉的 `--force` 或 `--hard` 选项，先停下来。

终端框展示的是**不同问题的示例**。只看与你情况相符的那一条，按顺序执行所有命令可能会改动你的项目。消息以英文显示，尽量采用 Git 2.56 的措辞。名称、哈希值和细节可能不同。在 Git Bash、macOS 或 Linux 的终端里，`LC_ALL=C git status` 可以让这一次的状态报告用英文显示。不要为了看英文提示而重复运行会修改文件的命令。

## 在终端中 {#terminal}

### `git: command not found`，或 "'git' is not recognized" {#git-not-found}

完全退出 VS Code 后重新打开，启动新终端。原来的终端可能还在使用安装 Git 之前的搜索路径。在 Windows 上，从终端菜单选择 **Git Bash**（第 2 课第 4 步）。在 VS Code 内外的终端分别运行 `git --version`。如果只有外面的终端能找到 Git，检查终端配置和 PATH。如果都找不到，回到[第 2 课](lesson_02_ZH.html)检查安装。中文版 Windows 的提示可能是“无法将 ‘git’ 项识别为 cmdlet、函数、脚本文件或可运行程序的名称”。

### 你的 Git 版本低于 2.28 {#old-git}

运行 `git --version`。本系列用到的 `init.defaultBranch` 设置需要 Git 2.28 或更高版本。较旧的版本可能会把新仓库的初始分支命名为 `master`。请按操作系统选择更新方式。

- **Windows** 按第 2 课第 3 步的方法更新 Git for Windows。
- **macOS** 在 **System Settings**（系统设置）> **General**（通用）> **Software Update**（软件更新）中检查命令行工具（Command Line Tools）的更新。其他安装方法见 [Git 的 macOS 安装指南](https://git-scm.com/install/mac)。
- **Linux** 先用发行版自带的软件包管理器。[Git 的 Linux 安装指南](https://git-scm.com/install/linux)按发行版列出了可选方法。

新开一个终端核对版本。更新 Git 后，已有分支的名字不会改变。在新建且还没分享过的 `my-page` 项目里，如果 `git status` 显示你正处于 `master` 分支，用 `git branch -m main` 将它改名。如果 `main` 已存在，先停下来用 `git branch -v` 查看。强制改名可能会覆盖另一个分支。

### 最下面一行显示 `:` 或 `(END)`，终端不理会你输入的命令 {#pager}

输出比屏幕还长，所以 Git 一屏一屏地显示它。按 <kbd>Space</kbd> 查看更多，或者按 <kbd>q</kbd> 退出。

### 一个奇怪的界面，左边一列都是 `~` {#vim}

Git 打开了 Vim。若说明正合你意，按 <kbd>Esc</kbd>，输入 `:wq`，再按 <kbd>Enter</kbd> 保存并继续。新提交要先按 <kbd>i</kbd> 输入说明。空说明通常会让这次提交取消。

如需让 Vim 以报错状态退出，按 <kbd>Esc</kbd>，输入 `:cq`，再按 <kbd>Enter</kbd>。检查 `git status`，[合并](#switch-merge)可能仍在进行。`:q!` 会丢弃你在 Vim 里对说明的修改，但 Git 仍可能采用预填的说明。以后想用 VS Code 编辑说明，请看第 2 课第 6 步。

### 顶部显示 `GNU nano` 的界面 {#nano}

Git 打开了 nano。核对预填的说明，或在注释上方的空行输入说明。按 <kbd>Ctrl</kbd>+<kbd>X</kbd>。若 nano 询问是否保存修改，按 <kbd>Y</kbd>，再按 <kbd>Enter</kbd> 保留原文件名。检查 `git status`。第 2 课第 6 步介绍了如何选用 VS Code。

### "hint: Waiting for your editor to close the file..." {#waiting}

如果按本教程设置了编辑器，请在 VS Code 中找到 `COMMIT_EDITMSG` 或 `MERGE_MSG` 标签页。检查说明，需要时补上，保存并关闭这个标签页。Git 会等你关闭它。

### `error: there was a problem with the editor 'code --wait'`，或 `code: command not found` {#code-path}

在新终端里试一下 `code --version`。在 macOS 上，打开 VS Code，按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>，搜索 **Shell Command**（Shell 命令），选择将 `code` 安装到 PATH 的命令。这里只需要 `code`。重启终端。在 Windows 上检查安装程序的 **Add to PATH**（添加到 PATH）选项。在 Linux 上检查当前安装方式提供的启动命令。[VS Code 命令行指南](https://code.visualstudio.com/docs/configure/command-line)涵盖各个平台。如果编辑器在合并期间启动失败，修复后运行 `git status`。只有在合并仍未结束、所有冲突都已解决并暂存时，才提交。

### 终端卡住了，或显示 `>` 提示符（Mac 上是 `dquote>`） {#prompt}

出现续行提示符通常是因为命令还没写完，例如少了右引号。按 <kbd>Ctrl</kbd>+<kbd>C</kbd> 取消这行未完成的输入，然后重新输入。如果命令已经在运行，先查看输出和 `git status`，再决定是否重试。

## 开始一个项目 {#starting}

### `fatal: not a git repository` {#outside}

<!-- replay:
@cd ~
-->

```terminal
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

Git 在此文件夹及其上级目录中没有找到仓库。用 `pwd` 查看路径，再通过 VS Code 的 **File**（文件）> **Open Folder...**（打开文件夹）打开项目并新建终端，或用 `cd` 切换目录。只有确实要在目标文件夹里开始新项目时才运行 `git init`。

### 在错误的文件夹里运行了 `git init` {#wrong-folder}

**先别动 `.git`。**如果 `Initialized empty Git repository in ...`（已在……中初始化空的 Git 仓库）后面的路径不对，先别运行 `git add` 或 `git commit`。如果看到 `Reinitialized existing Git repository`（重新初始化了已有的 Git 仓库），说明 [Git 找到了已有的仓库](https://git-scm.com/docs/git-init)。删除 `.git` 可能会抹掉以前的工作成果。

运行 `pwd` 查看当前文件夹，再运行 `git rev-parse --show-toplevel` 查看 [Git 正在管理的顶层文件夹](https://git-scm.com/docs/git-rev-parse)。比较两条完整路径。在 Windows 上，`/c/Users/you` 和 `C:/Users/you` 可能指同一个文件夹。即使你在项目文件夹里，Git 也可能在使用上级文件夹里的仓库，比如主文件夹里的仓库。

在 VS Code 中打开原本要用的项目文件夹，新建一个终端，再检查一次。如果 Git 显示的正是项目文件夹，而且你确认这就是要用的仓库，先用 `git status` 查看状态再继续。如果 Git 提示 `not a git repository`（不是 Git 仓库），只有在这里新建项目时才初始化。如果 Git 显示的是别的文件夹，或者你拿不准，就保持 `.git` 原样，请熟悉 Git 的人和你一起核对路径。清理前，先把仓库和自己的文件一起备份。

### `Author identity unknown` {#identity}

<!-- replay:
mkdir -p ~/identity-demo
@cd ~/identity-demo
git init -q
git config user.useConfigOnly true
printf 'hello\n' > notes.txt
git add notes.txt
git config --global --unset user.name
git config --global --unset user.email
-->

```terminal
$ git commit -m "Add notes"
Author identity unknown

*** Please tell me who you are.

Run

  git config --global user.email "you@example.com"
  git config --global user.name "Your Name"

to set your account's default identity.
Omit --global to set the identity only in this repository.

fatal: no email was given and auto-detection is disabled
```

<!-- replay:
git config --global user.name "Your Name"
git config --global user.email "12345678+your-username@users.noreply.github.com"
-->

Git 无法确定作者信息。这个例子设置了 `user.useConfigOnly`，不允许 Git 猜测。使用默认设置时，你也可能看到 `unable to auto-detect email address`（无法自动检测邮箱地址）。这两种情况都表示提交失败。按第 2 课第 5 步设置姓名和 GitHub 的 noreply 地址。运行 `git status` 检查暂存内容，再重新提交。

有些计算机上 Git 能猜出一个地址，**提交会成功**。推送前，在本机用 `git log -1` 检查一下。如果最新一次提交是你本人刚才做的，作者信息有误，而且从未推送或分享过这次提交，先设置好个人信息。用 `git status` 确认没有正在进行的合并，然后运行 `git commit --amend --only --reset-author --no-edit`。这会用一次新提交替换原来的提交，采用更正后的个人信息，并更新作者时间。提交说明和文件内容保持不变。`--only` 让已经暂存的改动留在暂存区，不带入新提交。最后再用 `git log -1` 和 `git status` 核对。

### `fatal: pathspec '...' did not match any files` {#pathspec}

```terminal
$ git add indx.html
fatal: pathspec 'indx.html' did not match any files
```

传给 `git add` 的路径在这里没有匹配项。用 `pwd` 和 `ls -a` 核对所在位置、拼写、大小写、隐藏文件和扩展名。在 VS Code 里保存文件。路径含空格时要加引号，例如 `git add "my notes.txt"`。

### "nothing added to commit but untracked files present" {#untracked}

<!-- replay:
git commit -q -m "Add notes"
printf 'More notes\n' > ideas.txt
-->

```terminal
$ git commit -m "Add ideas"
On branch main
Untracked files:
  (use "git add <file>..." to include in what will be committed)
	ideas.txt

nothing added to commit but untracked files present (use "git add" to track)
```

暂存区没有改动，所以提交失败了。先用 `git status` 检查，只添加想提交的文件，例如 `git add ideas.txt`。提交前用 `git diff --staged` 核对内容。

### "nothing to commit, working tree clean" {#clean}

Git 没有发现待提交的改动。如果你以为有，请检查文件是否已保存在这个仓库中。对于新文件，`git check-ignore -v FILE` 可以显示生效的忽略规则。即使工作区干净，也可能还有提交没有推送。

### `warning: in the working copy of '...', LF will be replaced by CRLF` {#crlf}

<!-- replay:
git config --global core.autocrlf true
printf 'Line one\nLine two\n' > list.txt
-->

```terminal
$ git add list.txt
warning: in the working copy of 'list.txt', LF will be replaced by CRLF the next time Git touches it
```

<!-- replay:
git config --global --unset core.autocrlf
git reset -q list.txt
-->

本例将 `core.autocrlf` 设为 `true`。Git 预计下次把这个文本文件写入工作文件夹时会使用 CRLF 行尾。对于示例清单，运行 `git diff --staged` 核对文本，无误即可继续。团队项目要查看 `.gitattributes` 中的[行尾规则](https://git-scm.com/docs/gitattributes)，尤其是每一行都显示有改动时。

### "Aborting commit due to empty commit message." {#empty-message}

<!-- replay:
git add ideas.txt
-->

```terminal
$ git commit
Aborting commit due to empty commit message.
```

你输入了不带 `-m` 的 `git commit`，又没写提交信息就关闭了 `COMMIT_EDITMSG` 标签页，所以 Git 没有进行这次提交。什么都没有丢：你的改动仍然是已暂存的。带上提交信息再提交一次：`git commit -m "MESSAGE"`。

### "You are in 'detached HEAD' state" {#detached}

<!-- replay:
git add ideas.txt
git commit -q -m "Add ideas"
-->

```terminal
$ git log --oneline
c7d8c31 (HEAD -> main) Add ideas
dc1dabf Add notes
$ git checkout dc1dabf
Note: switching to 'dc1dabf'.

You are in 'detached HEAD' state. You can look around, make experimental
changes and commit them, and you can discard any commits you make in this
state without impacting any branches by switching back to a branch.

If you want to create a new branch to retain commits you create, you may
do so (now or later) by using -c with the switch command. Example:

  git switch -c <new-branch-name>

Or undo this operation with:

  git switch -

Turn off this advice by setting config variable advice.detachedHead to false

HEAD is now at dc1dabf Add notes
```

这里 `HEAD` 直接指向一次提交。如果想保留在这里做的新工作，先用一个没用过的分支名运行 `git switch -c rescue`。检查 `git status`，把要保留的修改提交到这个新分支。如果只是查看、没有新工作，就直接切回原分支。本例中的原分支是 `main`。

```terminal
$ git switch main
Previous HEAD position was dc1dabf Add notes
Switched to branch 'main'
```

### `.DS_Store` 出现在 `git status` 中（Mac） {#finder}

Finder（访达）会创建这些隐藏文件。下面的命令在常用的个人[忽略文件](https://git-scm.com/docs/gitignore)中添加一条规则。如果设置过 `core.excludesFile` 或 `XDG_CONFIG_HOME`，请把规则加到实际使用的忽略文件中。

```terminal norun
$ mkdir -p ~/.config/git
$ echo .DS_Store >> ~/.config/git/ignore
```

忽略规则对未跟踪的文件生效。若 `git ls-files -- .DS_Store` 列出了当前目录中的这个文件，执行 `git rm --cached .DS_Store` 可暂存从仓库移除该文件的改动，同时保留本地文件。提交前检查暂存的改动。

## 分支与合并 {#branches}

<!-- replay:
mkdir -p ~/branch-demo
@cd ~/branch-demo
git init -q
printf 'Version 1\n' > page.txt
git add page.txt
git commit -q -m "Add the page"
git switch -q -c idea
printf 'Version 2\n' > page.txt
git commit -q -am "Try version 2"
git switch -q main
printf 'Version 1, edited\n' > page.txt
-->

### `Your local changes to the following files would be overwritten by checkout` {#overwrite}

```terminal
$ git switch idea
error: Your local changes to the following files would be overwritten by checkout:
	page.txt
Please commit your changes or stash them before you switch branches.
Aborting
```

切换会覆盖你做的改动。用 `git status`、`git diff` 和 `git diff --staged` 检查。先在当前分支上提交，或新建分支保存这些工作，再切换。只有确定要丢弃 `page.txt` 中**未暂存**的修改时，才用 `git restore page.txt` 把文件恢复为暂存区的版本。Git 可能没有保留被丢弃的内容。

<!-- replay:
git restore page.txt
-->

### `fatal: a branch named '...' already exists` {#exists}

```terminal
$ git switch -c idea
fatal: a branch named 'idea' already exists
```

这个分支已经存在了。去掉 `-c` 切换过去就行：`git switch idea`。

### `error: the branch '...' is not fully merged` {#unmerged}

```terminal
$ git branch -d idea
error: the branch 'idea' is not fully merged
hint: If you are sure you want to delete it, run 'git branch -D idea'
hint: Disable this message with "git config set advice.forceDeleteBranch false"
```

先保留分支。[Git 会检查](https://git-scm.com/docs/git-branch)该分支的最新提交是否已包含在它的上游分支中。没有上游分支时，检查的是 `HEAD`。本例中 `idea` 没有上游分支，你在 `main` 上。用 `git log --oneline main..idea` 查看从 `idea` 能找到而 `main` 中没有的提交，读完再决定是否合并。`git branch -D` 会跳过这项检查。

### `git switch` 在 "Switched to branch" 前面输出了 `M` 和一个文件名 {#modified}

Git 在切换分支时保留了尚未提交的改动。用 `git status` 检查当前分支和暂存区。想好改动应该提交到哪个分支，必要时切换过去，提交前再核对暂存内容。

### `CONFLICT (content): Merge conflict in ...` {#conflict}

双方对有重叠的文本做了修改。跟着[第 6 课](lesson_06_ZH.html)操作。读完两个版本，写好最终内容，去掉全部标记（`<<<<<<<`、`=======`、`>>>>>>>`，以及可能出现的标明共同基础版本的 `|||||||` 行）。保存并测试结果，逐个暂存已解决的文件。检查 `git status`，最后用 `git commit` 完成这次合并。

### `fatal: cannot switch branch while merging` {#switch-merge}

<!-- replay:
printf 'Version 1, edited on main\n' > page.txt
git commit -q -am "Edit the page on main"
git merge -q idea >/dev/null 2>&1 || true
-->

```terminal
$ git switch idea
fatal: cannot switch branch while merging
Consider "git merge --quit" or "git worktree add".
```

运行 `git status`。切换分支前先处理已开始的[合并](#conflict)。所有冲突都解决并暂存后，用 `git commit` 完成合并。如果开始合并前工作区干净，现在想取消，可以用 `git merge --abort`。先备份还没提交的工作，[取消合并](https://git-scm.com/docs/git-merge)未必能恢复先前的编辑。`git merge --quit` 会把暂存区和工作文件留在当前状态。

<!-- replay:
git merge --abort
-->

### 浏览器里的页面显示 `<<<<<<< HEAD` {#markers}

文件中还有冲突标记。按步骤[解决冲突](#conflict)，在浏览器中检查页面后再暂存修正。如果已经提交过合并，就另做一次修正提交，例如 `git commit -m "Remove conflict markers"`。

## 使用 GitHub {#github}

<!-- replay:
gh-new-repo your-username/my-page
mkdir -p ~/my-page
@cd ~/my-page
git init -q
-->

### `error: src refspec main does not match any` {#src-refspec}

<!-- replay:
git remote add origin https://github.com/your-username/my-page.git
-->

```terminal
$ git push -u origin main
error: src refspec main does not match any
error: failed to push some refs to 'https://github.com/your-username/my-page.git'
```

Git 在本地找不到能从 `main` 推送的提交。用 `git status` 检查是否还没有首次提交，再用 `git branch` 查看分支名。如果刚刚在 `master` 上建好练习仓库，请先按[分支改名步骤](#old-git)操作，再推送。

### `error: remote origin already exists` {#origin-exists}

```terminal
$ git remote add origin https://github.com/your-username/my-page.git
error: remote origin already exists.
```

`origin` 这个名字已被占用。在本机运行 `git remote -v` 查看获取和推送地址。如果两个地址都对，就跳过添加步骤。如果这个练习仓库的地址填错了，用 `git remote set-url origin https://github.com/your-username/my-page.git` 修改，记得换成你自己的网址。推送前再核对两行地址。不要分享含有凭据的输出。

### `remote: Repository not found` {#not-found}

```terminal norun
$ git push -u origin main
remote: Repository not found.
fatal: repository 'https://github.com/your-username/my-pgae.git/' not found
```

GitHub 上那个地址没有仓库，或者你登录的账号看不到它。把 `git remote -v` 显示的地址和仓库 GitHub 页面上的地址比较一下（注意拼写错误，比如这里的 `my-pgae`；或者本该是你自己用户名的地方写成了 `your-username`），然后用 `git remote set-url origin` 修正（见上一条）。

### 有个框要你输入 `Username for 'https://github.com'`，或提示 "Support for password authentication was removed" {#password}

通过 HTTPS 使用 Git 时，GitHub 已不接受账号密码。先取消提示，用 `git remote -v` 核对地址，再按[第 7 课](lesson_07_ZH.html)操作。根据配置，Git Credential Manager、VS Code 或 GitHub CLI 都可能打开浏览器让你登录。使用 `gh auth login` 时，选择 HTTPS，并允许 GitHub CLI 为 Git 完成身份验证。[GitHub 的登录指南](https://docs.github.com/zh/get-started/git-basics/caching-your-github-credentials-in-git)介绍了几种可选方式。

如果 Git 使用了错误的账号，先弄清登录信息由哪个工具保存。用 GitHub CLI 时，在本机运行 `gh auth status`，必要时用 `gh auth switch` 切换账号。如果用的是凭据管理器，只更新相关 GitHub 账号的条目。其他项目可能也在使用同一份登录信息。

### `fatal: Authentication failed for 'https://github.com/...'` {#auth-failed}

检查远程仓库地址、网络连接和[当前登录的账号](#password)。完成由你发起的浏览器授权或双重身份验证。如果已成功登录但推送仍被拒绝，请检查[写入权限](#denied)。

### `Permission to ... denied to ...`，或 `The requested URL returned error: 403` {#denied}

核对所有者、项目、分支和账号。“denied to”后面的名字是一条有用的线索。没有写入权限时，请联系所有者，或在允许的情况下使用复刻（第 10 课）。即使有写入权限，组织或分支规则也可能要求额外授权或通过拉取请求提交改动。重试前读清服务器给出的具体提示。

### "warning: You appear to have cloned an empty repository" {#empty-clone}

<!-- replay:
gh-new-repo your-username/empty-project
@cd ~
-->

```terminal
$ git clone https://github.com/your-username/empty-project.git
Cloning into 'empty-project'...
warning: You appear to have cloned an empty repository.
```

这不是问题：GitHub 上的仓库还没有任何提交。你可以在新文件夹里开始工作，你的第一次推送会让它有内容。

### `fatal: destination path '...' already exists` {#destination}

```terminal
$ git clone https://github.com/your-username/empty-project.git
fatal: destination path 'empty-project' already exists and is not an empty directory.
```

已经存在同名文件或非空文件夹。新建副本前，先检查那里是否已有可用的克隆。如果确实需要另一份副本，在第一个项目以外选一个未被占用的名字（`git clone ADDRESS another-name`）。

### `! [rejected] main -> main (fetch first)` {#sync}

<!-- replay:
@cd ~/my-page
printf '<h1>Hello</h1>\n' > index.html
git add index.html
git commit -q -m "Add a page"
git push -q -u origin main 2>/dev/null
printf '# My page\n' | gh-web-edit your-username/my-page main README.md "Create README.md"
printf '<h1>Hello!</h1>\n' > index.html
git commit -q -am "Make the greeting friendlier"
-->

```terminal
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

远程仓库中有本地还不知道的工作。先检查 `git status` 和 `git remote -v`。确认当前分支是要操作的 `main`，保存本地改动，运行 `git fetch origin`。用 `git log --oneline --graph --all -10` 查看历史。获取会更新本地对远程仓库的记录，不会把远程内容合并到工作文件中。

如果两边只是在共同的历史上各自增加了普通提交，可按[第 9 课](lesson_09_ZH.html)的思路，用 `git pull --no-rebase origin main` 合并。核对结果，如有[冲突](#conflict)先解决，再推送。这个分支第一次成功推送时用 `git push -u origin main`。如果遇到[无关历史](#unrelated)或[改写过已推送的提交](#rewritten)，先看相应条目。

### `! [rejected] main -> main (non-fast-forward)` {#non-fast-forward}

```terminal
$ git fetch
remote: Enumerating objects: 4, done.
remote: Counting objects: 100% (4/4), done.
remote: Compressing objects: 100% (2/2), done.
remote: Total 3 (delta 0), reused 3 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 308 bytes | 308.00 KiB/s, done.
From https://github.com/your-username/my-page
   cd033aa..e63e0ac  main       -> origin/main
$ git push
To https://github.com/your-username/my-page.git
 ! [rejected]        main -> main (non-fast-forward)
error: failed to push some refs to 'https://github.com/your-username/my-page.git'
hint: Updates were rejected because the tip of your current branch is behind
hint: its remote counterpart. If you want to integrate the remote changes,
hint: use 'git pull' before pushing again.
hint: See the 'Note about fast-forwards' in 'git push --help' for details.
```

按你提出的推送方式，远程分支当前的最新提交将不再属于新历史。本例中 `git fetch` 已经下载了那次提交。先检查[两边的历史](#sync)。如果修改或重置过已推送的提交，请在合并前先看[恢复步骤](#rewritten)。不要强制推送。

### "Your branch and 'origin/main' have diverged" {#diverged}

```terminal
$ git status
On branch main
Your branch and 'origin/main' have diverged,
and have 1 and 1 different commits each, respectively.
  (use "git pull" if you want to integrate the remote branch with yours)

nothing to commit, working tree clean
```

两边各有至少一次对方没有的提交。数量是根据本地最后记录的 `origin/main` 得出的。先[获取并检查双方的历史](#sync)，再决定怎样合并。

### `fatal: Need to specify how to reconcile divergent branches` {#reconcile}

<!-- replay:
git config --global --unset pull.rebase
-->

```terminal
$ git pull
hint: You have divergent branches and need to specify how to reconcile them.
hint: You can do so by running one of the following commands sometime before
hint: your next pull:
hint:
hint:   git config pull.rebase false  # merge
hint:   git config pull.rebase true   # rebase
hint:   git config pull.ff only       # fast-forward only
hint:
hint: You can replace "git config" with "git config --global" to set a default
hint: preference for all repositories. You can also pass --rebase, --no-rebase,
hint: or --ff-only on the command line to override the configured default per
hint: invocation.
fatal: Need to specify how to reconcile divergent branches.
```

<!-- replay:
git config --global pull.rebase false
-->

示例所用的 Git 版本会要求你选择策略。较新的版本在[只允许快进更新](https://git-scm.com/docs/git-pull)时可能提示 `Not possible to fast-forward`（无法快进）。两条分支各有新提交时，单靠快进无法把它们合起来。

如果是普通的历史分叉，上游分支正确，工作区也干净，可以用 `git pull --no-rebase` 只为这一次指定合并。下面演示的是第 2 课的默认设置。`--global` 还会影响你的其他仓库。如果已经有自己的工作习惯或团队规范，请跳过这项设置。

```terminal
$ git config --global pull.rebase false
$ git pull
Merge made by the 'ort' strategy.
 README.md | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 README.md
```

### "Your branch is behind 'origin/main'" {#behind}

<!-- replay:
git push -q 2>/dev/null
printf '# My page\n\nA small web page.\n' | gh-web-edit your-username/my-page main README.md "Update README.md"
git fetch -q
-->

```terminal
$ git status
On branch main
Your branch is behind 'origin/main' by 1 commit, and can be fast-forwarded.
  (use "git pull" to update your local branch)

nothing to commit, working tree clean
```

本地最后记录的 `origin/main` 包含 `main` 中没有的提交。如果你正处于跟踪 `origin/main` 的 `main` 分支，工作区也干净，`git pull --ff-only` 可以快进更新。如果双方后来已经分叉，这条命令会停下来。

### `error: Your local changes to the following files would be overwritten by merge` {#overwrite-merge}

<!-- replay:
printf '# My page, edited here\n' > README.md
-->

```terminal
$ git pull
Updating fbaafdb..78b093e
error: Your local changes to the following files would be overwritten by merge:
	README.md
Please commit your changes or stash them before you merge.
Aborting
```

拉取的改动与本地编辑有重叠。用 `git status`、`git diff` 和 `git diff --staged` 检查。重试前，把要保留的工作提交或另行备份。关于 `git restore` 的作用，参见[切换分支时遇到的同类问题](#overwrite)。

<!-- replay:
git restore README.md
git pull -q
-->

### `Everything up-to-date` {#up-to-date}

```terminal
$ git push
Everything up-to-date
```

这次推送选中的引用无须更新。其他分支仍可能有只在本地的提交。用 `git remote -v`、`git branch -vv` 和 `git status` 检查。推送发送的是提交，只保存或暂存文件并不会发布文件内容。

### `fatal: The current branch ... has no upstream branch` {#upstream}

<!-- replay:
git switch -q -c new-idea
-->

```terminal
$ git push
fatal: The current branch new-idea has no upstream branch.
To push the current branch and set the remote as upstream, use

    git push --set-upstream origin new-idea

To have this happen automatically for branches without a tracking
upstream, see 'push.autoSetupRemote' in 'git help config'.
```

当前分支没有配置上游分支。GitHub 上可能已经有同名分支。运行 `git fetch origin`，再用 `git branch -avv` 检查。要首次发布新分支，用 `git push -u origin new-idea`，把示例分支名换成自己的（第 10 课）。`-u` 是 `--set-upstream` 的缩写。

### "There is no tracking information for the current branch" {#tracking}

```terminal
$ git pull
There is no tracking information for the current branch.
Please specify which branch you want to merge with.
See git-pull(1) for details.

    git pull <remote> <branch>

If you wish to set tracking information for this branch you can do so with:

    git branch --set-upstream-to=origin/<branch> new-idea
```

直接运行 `git pull` 时，Git 需要知道该合入哪个分支。如果两边的分支都已存在，先获取并核对它们。例如，当前在 `main` 上时，`git branch --set-upstream-to=origin/main` 会建立跟踪关系，不会改动工作文件。拉取前用 `git branch -vv` 核对。要发布新分支，参见[上游分支示例](#upstream)。

<!-- replay:
git switch -q main
git branch -q -d new-idea
-->

### `warning: adding embedded git repository` {#embedded}

<!-- replay:
git clone -q https://github.com/your-username/my-page.git my-page-laptop
-->

```terminal
$ git add .
warning: adding embedded git repository: my-page-laptop
hint: You've added another git repository inside your current repository.
hint: Clones of the outer repository will not contain the contents of
hint: the embedded repository and will not know how to obtain it.
hint: If you meant to add a submodule, use:
hint:
hint: 	git submodule add <url> my-page-laptop
hint:
hint: If you added this path by mistake, you can remove it from the
hint: index with:
hint:
hint: 	git rm --cached my-page-laptop
hint:
hint: See "git help submodule" for more information.
hint: Disable this message with "git config set advice.addEmbeddedRepo false"
```

你可能不小心把仓库克隆到第一个项目里了（第 9 课）。在外层仓库运行 `pwd` 和 `git status` 检查一下。本例中，外层仓库已有提交，内层仓库 `my-page-laptop` 是刚刚暂存的新条目。要取消暂存这个条目并保留所有文件，请运行下面的命令。

```terminal
$ git restore --staged my-page-laptop
```

将整个 `my-page-laptop` 文件夹连同隐藏的 `.git` 目录一起移到项目以外、没有同名文件或文件夹的位置。例如，可以让两个项目文件夹并排放在同一目录下。再分别运行 `git status` 检查。内层仓库中可能还有从未推送过的成果。

<!-- replay:
mv my-page-laptop ../my-page-laptop
-->

### `fatal: refusing to merge unrelated histories` {#unrelated}

<!-- replay:
gh-new-repo your-username/new-site readme
mkdir -p ~/new-site
@cd ~/new-site
git init -q
printf '<h1>New site</h1>\n' > index.html
git add index.html
git commit -q -m "Add the first page"
git remote add origin https://github.com/your-username/new-site.git
-->

常见原因之一是在连接本地已有的仓库之前，先在 GitHub 上创建了 README。本例中首次推送被拒绝，接着拉取时发现两边的历史各有独立的起点。

```terminal
$ git pull origin main
remote: Enumerating objects: 3, done.
remote: Counting objects: 100% (3/3), done.
remote: Total 3 (delta 0), reused 3 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 235 bytes | 235.00 KiB/s, done.
From https://github.com/your-username/new-site
 * branch            main       -> FETCH_HEAD
 * [new branch]      main       -> origin/main
fatal: refusing to merge unrelated histories
```

先检查 `git remote -v`、`git status` 和 `git log --oneline --graph --all`。地址不对时，[改正地址](#origin-exists)，保留两段独立的历史。下面的例子假定你认识这两段历史，确实需要把它们放到同一个项目里，当前在工作区干净的 `main` 上，且已按第 2 课配置合并。先在本地备份。逐条运行命令，检查合并结果，解决可能出现的[冲突](#conflict)，推送前核对哪些内容将会公开。

```terminal
$ git pull origin main --allow-unrelated-histories
From https://github.com/your-username/new-site
 * branch            main       -> FETCH_HEAD
Merge made by the 'ort' strategy.
 README.md | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 README.md
$ git push -u origin main
Enumerating objects: 6, done.
Counting objects: 100% (6/6), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (5/5), 539 bytes | 539.00 KiB/s, done.
Total 5 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), done.
To https://github.com/your-username/new-site.git
   5d7f481..4531b4c  main -> main
branch 'main' set up to track 'origin/main'.
```

如果打开了 `MERGE_MSG` 标签页，检查说明，保存并关闭。下次本地已有提交历史时，请在远程创建空仓库。

### `GH007: Your push would publish a private email address` {#email-private}

请保留[推送保护](https://docs.github.com/zh/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address)。GitHub 检查的是最新提交的作者邮箱。即使推送通过，旧提交中的地址或提交者邮箱仍可能公开。

1. 按[第 2 课](lesson_02_ZH.html#identity)设置 GitHub 的 noreply 地址。这只影响以后的提交。
2. 在本机用 `git log --format="%h %ae %ce"` 核对两种地址。每行依次给出提交的短哈希值、作者邮箱和提交者邮箱。检查准备推送的历史，不要公开这份输出。
3. 如果**只有你本人最新且尚未分享的提交**需要更正，请按[更正作者信息的步骤](#identity)操作。推送前再次检查日志。
4. 如果还有其他提交需要处理，先暂停推送。只改最新提交会让其他记录原样保留。请人帮你核对历史，考虑改写历史前先做好私下备份。

### 我推送了密码或私密文件 {#sensitive}

立即在对应的服务上撤销或更换泄露的密码、令牌或密钥。如果涉及私密数据，请通知相关负责人。另做一次提交删除文件或还原改动，历史中依然会保留早期副本。复刻和克隆中也可能有副本。请参阅 [GitHub 的敏感数据处理指南](https://docs.github.com/zh/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)，并与协作者协调后续清理。

## 拉取请求 {#pull-requests}

### 没有出现带 **Compare & pull request**（比较并创建拉取请求）按钮的黄色横幅 {#no-banner}

确认已经推送新分支。打开 **Pull requests**（拉取请求）> **New pull request**（新建拉取请求）。将目标分支（这里是 `main`）选为 **base**（基准分支），将自己的分支选为 **compare**（对比分支）。查看差异并核对目标仓库，使用复刻时尤其要注意。

### 合并按钮是灰色的，并提示有冲突 {#pr-conflict}

本例假定拉取请求是你在同一个练习仓库里发起的。先确保工作区干净，运行 `git fetch origin`，切换到**自己的工作分支**，再运行 `git merge origin/main`。如有冲突，按步骤[解决冲突](#conflict)。检查并测试结果。推送工作分支即可更新拉取请求。合并前可能还需通过检查或审查。如果用了复刻，先确认哪个远程仓库包含目标分支，它未必是 `origin`。

## GitHub Pages {#pages}

### "404: There isn't a GitHub Pages site here" {#site-404}

打开 **Settings**（设置）> **Pages** 中显示的网址。本项目的路径通常包含 `/my-page/`。确认已选 **Deploy from a branch**（从分支部署）、`main` 和 `/ (root)`。该位置应有已提交的 `index.html`，拼写和大小写都要一致。到 **Actions**（操作）检查部署是否成功。[发布可能需要最多十分钟](https://docs.github.com/zh/pages/getting-started-with-github-pages/creating-a-github-pages-site)。

### Settings 里没有 Pages 选项，或者 Pages 设置要求你升级 {#site-settings}

先核对[权限和套餐](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。配置发布来源需要管理员或维护者权限，组织策略也可能限制 Pages。GitHub Free 要求仓库公开。把私有仓库改为公开可能暴露全部历史。请保留私密项目的原有权限。练习时另建公开仓库，只放示例文件和你愿意分享的信息。即使套餐支持私有仓库，也应按网页会公开来准备内容。

### 页面出来了，但没有颜色或图片 {#assets}

对照 GitHub 上的文件核对路径和大小写。在本项目网站中，如果样式文件与 `index.html` 在同一目录，`href="style.css"` 会指向 `/my-page/` 下的文件。写成 `href="/style.css"` 时，开头的斜杠会让路径从域名根目录算起。本地文件系统可能把 `Style.css` 和 `style.css` 当作同一个文件，发布后网站会区分它们。

### 我的修改没有出现在网站上 {#stale}

在发布分支上查看 `git status` 和 `git log -1`。确认 GitHub 上也有同一次提交。如果找不到，先检查分支和准备公开的内容，再推送。在 **Actions** 中找到该提交对应的部署记录。部署成功后，从 **Pages** 打开已发布的网站，在新的浏览器标签页中重新加载。

## 撤销 {#undo}

### 我修改或重置了一个已经推送的提交，现在推送被拒绝了 {#rewritten}

重置后，本地分支可能**落后于** GitHub 上的分支。修改上一次提交后，两边则可能有**不同的历史**。直接拉取可能带回你本想撤销的内容，强制推送则可能让其他人的工作从共享分支上消失。

1. 备份文件，包括未提交的改动。运行 `git status`，再用 `git branch rescue-local` 给当前提交留一个本地分支名，要选没用过的名字。这只标记提交。
2. 检查 `git remote -v`，运行 `git fetch origin`，再用 `git log --oneline --graph --all` 查看历史。本例还可以用 `git diff origin/main HEAD` 比较两边的内容。重置也可能把改动留在工作区或暂存区，请用 `git diff` 和 `git diff --staged` 检查。
3. 若要修正已发布的文件，先确保工作区干净。用新分支名运行 `git switch -c correction origin/main`，从共享分支的最新提交开始。只重新应用需要的改动，测试并提交，再发起[拉取请求](lesson_10_ZH.html)。若原提交暴露了敏感数据，请[先处理泄露](#sensitive)。

### `git revert` 因冲突停了下来 {#revert-conflict}

Git 没能自动应用反向改动。按[第 6 课](lesson_06_ZH.html)的方法解决相关文件的冲突，保存后逐个暂存已解决的文件，再运行 `git revert --continue`。如果要取消这次还原，运行 `git revert --abort`。

### `error: commit ... is a merge but no -m option was given.` {#merge-parent}

合并提交有多个父提交。把 `HASH` 换成合并提交的哈希值，用 `git show --no-patch --pretty=raw HASH` 查看。从 1 开始数 `parent` 行。如果要保留的是第一个父提交所代表的历史，`git revert -m 1 HASH` 会创建一次新提交，撤销合并相对于该父提交引入的改动。请在工作区干净的独立分支上测试。原来的合并仍在历史中，以后再次合并同一分支时，被还原的改动可能不会重新引入。操作前请与团队[确认影响](https://git-scm.com/docs/git-revert)。
