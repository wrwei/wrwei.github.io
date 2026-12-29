---
title: 速查表
lead: 按任务查找命令，回顾日常流程，或到术语表里查词。这里的示例沿用课程中的练习仓库和设置。
---

遇到错误消息了？请看[问题排查页](troubleshooting_ZH.html)。

把 `FILE`、`FOLDER`、`URL`、`HASH`、`NAME`、`BRANCH`、`EMAIL` 和 `MESSAGE` 换成你自己的值。
`HEAD` 要原样保留。路径里有空格时，请用引号把路径括起来，如 `git add "my notes.txt"`。
每次只运行一条命令，看过结果再继续。

## 日常流程 {#routine}

以下流程适用于已经和 GitHub 上的分支配对的本地分支。先确认所在的文件夹和分支。
如果有还没做完的工作，请先保存并检查改动，再拉取。

| 什么时候 | 命令 | 课 |
|---|---|---|
| 动手修改之前 | 用 `pwd` 和 `git status` 检查，确认工作区和暂存区都干净，再运行 `git pull` | 9 |
| 每做完一小部分改动 | 用 `git status` 和 `git diff` 检查，再运行 `git add FILE` | 3, 4 |
| 提交之前 | 用 `git diff --staged` 检查，再运行 `git commit -m "MESSAGE"` | 3, 4 |
| 准备好分享时 | 运行 `git push`，再确认推送是否成功 | 7 |

如果推送被拒绝，请先[查明原因](troubleshooting_ZH.html#sync)再重试。

## 设置电脑（只需一次） {#setup}

`--global` 设置当前用户账号的默认值，单个仓库可以覆盖这些设置。
如果你还在这台电脑上做其他项目，请先检查已有设置再修改。

| 命令 | 作用 | 课 |
|---|---|---|
| `git --version` | 显示已安装的 Git 版本 | 2 |
| `git config --global user.name "NAME"` | 设置以后提交时记录的名字 | 2 |
| `git config --global user.email "EMAIL"` | 设置以后提交时记录的邮箱地址。请使用 GitHub 给你的 noreply 私密地址 | 2 |
| `git config --global init.defaultBranch main` | 把用 `git init` 新建的仓库的初始分支命名为 `main` | 2 |
| `git config --global core.editor "code --wait"` | 让 Git 用 VS Code 打开提交信息，等你关闭标签页后再继续 | 2 |
| `git config --global pull.rebase false` | 让拉取采用合并方式。能快进时仍可快进 | 2 |
| `git config --global --list` | 列出全局设置。注意保护个人信息 | 2 |

## 开始一个项目 {#start}

| 命令 | 作用 | 课 |
|---|---|---|
| `git init` | 在当前项目文件夹里建立仓库。先用 `pwd` 确认位置 | 3 |
| `git clone URL` | 创建本地仓库，取回已发布的历史，并设置 `origin` | 9 |
| `git clone URL FOLDER` | 指定目标文件夹。请用一个新名字，或选一个空文件夹 | 9 |

## 保存你的工作 {#save}

| 命令 | 作用 | 课 |
|---|---|---|
| `git status` | 显示当前分支、已暂存和未暂存的改动，通常也列出未跟踪的文件 | 3 |
| `git diff` | 比较工作区里已跟踪的文件与暂存区里的版本 | 4 |
| `git diff --staged` | 显示暂存区与上一次提交的差异。首次提交之前会显示全部已暂存的内容 | 4 |
| `git add FILE` | 按文件当前的状态暂存改动，包括删除。之后再修改，需要重新暂存 | 3 |
| `git add .` | 暂存当前文件夹及其子文件夹内的新增、修改和删除，跳过已被忽略的未跟踪文件 | 4 |
| `git commit -m "MESSAGE"` | 把暂存区里的快照和提交信息一起记录下来 | 3 |
| `git commit` | 打开提交信息编辑器。合并时，解决并暂存所有冲突后，用它完成合并 | 6 |

## 查看历史 {#history}

| 命令 | 作用 | 课 |
|---|---|---|
| `git log` | 列出从 `HEAD` 能追溯到的提交。按 <kbd>q</kbd> 退出分页器 | 3 |
| `git log --oneline` | 每个提交只显示短哈希值和提交信息的标题 | 4 |
| `git log --oneline --graph --all` | 从所有本地引用（包括远程跟踪分支）出发，画出提交历史 | 5 |
| `git log --oneline --graph -4` | 图中只显示四个提交 | 6 |
| `git show HASH` | 查看一个提交及其改动。合并提交的差异可能采用特殊格式，也可能为空 | 4 |
| `git show HASH:FILE` | 预览提交里的文件。路径从仓库根目录算起 | 11 |
| `git show :FILE` | 取消暂存前预览已暂存的文件。路径从仓库根目录算起 | 11 |
| `git reflog` | 查看 `HEAD` 在本地最近的移动记录。记录可能过期 | 11 |

## 分支 {#branches}

| 命令 | 作用 | 课 |
|---|---|---|
| `git branch` | 列出本地分支。`*` 标出当前分支 | 5 |
| `git switch -c NAME` | 从当前提交新建分支并切换过去 | 5 |
| `git switch NAME` | 切换到一个分支。先妥善保存未完成的改动 | 5 |
| `git merge NAME` | 把分支 `NAME` 并入当前分支 | 5 |
| `git merge --abort` | 尝试回到这次合并开始前的状态。合并前请先确保工作区干净 | 6 |
| `git branch --merged main` | 列出最新提交已在 `main` 历史中的本地分支 | 10 |
| `git branch -d NAME` | 检查分支是否已并入上游分支，通过后删除本地分支。没有上游时对照 `HEAD` 检查 | 5, 10 |
| `git branch -D NAME` | 跳过合并检查。如果可能只有这个分支指向你需要的工作，请勿使用 | 5 |
| `git branch NAME HASH` | 给一个提交加上分支名，但不切换过去。例如，给刚找回的提交取个名字，方便以后查找 | 11 |

## 使用 GitHub {#github}

| 命令 | 作用 | 课 |
|---|---|---|
| `git remote add origin URL` | 把地址记在 `origin` 这个名字下，还没有上传任何内容 | 7 |
| `git remote -v` | 显示各个远程仓库的名字以及获取和推送时用的地址 | 7 |
| `git remote set-url origin URL` | 修改 `origin` 的地址。改完用 `git remote -v` 核对 | 7 |
| `git push -u origin BRANCH` | 推送一个分支并设置它的上游分支 | 7, 10 |
| `git push` | 按本课程的设置，发送当前已配对分支上的提交 | 7 |
| `git fetch` | 更新本地记录的远程仓库状态，保持当前分支和工作文件不变 | 9 |
| `git pull` | 先获取，再按本课程的设置通过快进或合并把改动整合进来 | 9 |
| `git fetch --prune` | 按本课程的设置，获取时也清理远程已删除分支对应的本地跟踪记录 | 10 |
| `gh auth login` | 登录 GitHub CLI。选择 HTTPS 并同意为 Git 提供身份验证，Git 操作就可以使用这次登录 | 7 |

在 GitHub 网站上，按要做的事找到相应的按钮或菜单。

| 要做的事 | 在 GitHub 上 | 课 |
|---|---|---|
| 创建仓库 | **+** > **New repository**（新建仓库）。要上传已有项目，先建一个空的远程仓库 | 7 |
| 复制已有内容的仓库的地址 | **Code**（代码）> **HTTPS**，再点复制图标 | 9 |
| 编辑文件 | 确认分支，打开文件，再点铅笔图标 | 9 |
| 发布练习网页 | **Settings**（设置）> **Pages** > **Deploy from a branch**（从分支部署）。选择 `main` 和 `/ (root)`，再点 **Save**（保存） | 8 |
| 创建拉取请求 | **Compare & pull request**（比较并创建拉取请求），或 **Pull requests**（拉取请求）> **New pull request**（新建拉取请求）。核对 **base**（目标分支）和 **compare**（来源分支） | 10 |
| 按第 10 课的方式合并 | 必要时选 **Create a merge commit**（创建合并提交），再点 **Merge pull request**（合并拉取请求）和 **Confirm merge**（确认合并） | 10 |
| 邀请信任的人协作开发个人仓库 | **Settings**（设置）> **Collaborators**（协作者）> **Add people**（添加人员） | 10 |
| 复刻仓库 | 点 **Fork**（复刻），选择所有者，再点 **Create fork**（创建复刻） | 10 |

## 撤销 {#undo}

先用 `git status`、`git diff` 和 `git diff --staged` 检查当前状态，备份要保留的改动。
[第 11 课](lesson_11_ZH.html)会带你逐一比较这些命令。

| 情况 | 命令 | 注意事项 | 课 |
|---|---|---|---|
| 丢弃已跟踪文件里未暂存的改动 | `git restore FILE` | 用暂存区里的版本覆盖工作文件 | 4, 11 |
| 取回旧版本 | `git restore --source HASH FILE` | 覆盖工作文件。如果源提交中没有这个路径，文件可能会被删除 | 11 |
| 首次提交后取消暂存 | `git restore --staged FILE` | 保留工作文件。`git restore --staged .` 作用于当前文件夹及其子文件夹 | 11 |
| 忽略未跟踪的文件 | 在 `.gitignore` 里写入规则 | 用 `git check-ignore -v FILE` 检查规则 | 11 |
| 停止跟踪已提交的文件 | 添加忽略规则，并运行 `git rm --cached FILE` | 也要暂存忽略规则。提交删除后，你的本地副本还在，其他人拉取时他们的副本可能会被删除 | 11 |
| 只修正上一次提交的信息 | `git commit --amend --only -m "MESSAGE"` | 只在分享之前用。其他已暂存的改动不会被写进这次提交 | 11 |
| 补上忘记加入的文件 | 先 `git add FILE`，再 `git commit --amend --no-edit` | 只在分享之前用。检查全部已暂存的改动 | 11 |
| 回退一个提交 | `git reset --soft HEAD~1` | 只在分享之前用。暂存区和工作文件保持不变 | 11 |
| 撤销已分享的普通提交 | `git revert HASH` | 先确保工作区和暂存区干净，再检查要撤销的提交。如果是合并提交，先[核对父提交](troubleshooting_ZH.html#merge-parent) | 11 |
| 解决还原冲突后继续 | 逐个用 `git add FILE` 暂存解决结果，再运行 `git revert --continue` | 继续前先检查暂存的解决结果 | 11 |
| 取消尚未完成的合并或还原 | `git merge --abort` 或 `git revert --abort` | 根据正在进行的操作选择命令。先保存解决冲突时做的、想保留的改动 | 6, 11 |
| 找回本地近期的提交 | 用 `git reflog` 查找，再运行 `git show HASH` 和 `git branch NAME HASH` | 回到原来那份仓库操作。分支名要用尚未用过的名字 | 11 |

如果你已经[改写了分享过的提交](troubleshooting_ZH.html#rewritten)，先别推送。
如果[泄露了密钥](troubleshooting_ZH.html#sensitive)，立即吊销或更换。还原提交后，历史中的内容依然可见。

## 终端基础 {#terminal}

| 命令或按键 | 作用 |
|---|---|
| `pwd` | 显示终端当前所在的文件夹 |
| `ls`、`ls -a` | 列出文件夹里的内容。`-a` 也列出隐藏项 |
| `cd FOLDER`、`cd ..` | 进入一个文件夹，或者返回上一级 |
| <kbd>Ctrl</kbd>+<kbd>V</kbd>（Linux 上是 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>，Mac 上是 <kbd>Cmd</kbd>+<kbd>V</kbd>） | 粘贴到 VS Code 的终端里 |
| <kbd>Tab</kbd> | 尝试补全文件名或文件夹名 |
| <kbd>←</kbd>、<kbd>→</kbd> | 在当前命令里移动光标 |
| <kbd>↑</kbd> | 调出之前的命令 |
| <kbd>q</kbd> | 在底部看到 `:` 或 `(END)` 时，退出分页器 |
| <kbd>Ctrl</kbd>+<kbd>C</kbd>（Mac 上也一样） | 通常可以中断当前命令。之后请用 `git status` 检查状态 |

## 术语表 {#glossary}

| 术语 | 含义 |
|---|---|
| **ahead, behind**（领先、落后） | 领先数是只有你的分支有的提交数，落后数是只有本地记录的上游分支有的提交数。两个数可以同时大于零 |
| **amend**（修改上一次提交） | 用 `git commit --amend` 把上一次提交替换成修正过的提交 |
| **branch**（分支） | 一条工作线的名字。每当你在这个分支上提交，这个名字就移到新提交上 |
| **clone**（克隆） | 从另一个仓库复制出来的独立本地仓库，也指创建这份副本的命令 |
| **collaborator**（协作者） | 获准参与仓库工作的人。在个人仓库里，协作者有写入权限 |
| **commit**（提交） | 记录下来的快照，带有提交信息、作者、日期和哈希值。通过父提交可以追溯更早的历史 |
| **conflict**（冲突） | Git 无法自动合并的改动，例如两边对同几行做了不同的修改 |
| **fast-forward**（快进） | 把分支名向前移动到同一条历史线上较新的提交，无须创建合并提交 |
| **fetch**（获取） | 下载 Git 对象并更新本地记录的远程分支位置。这是拉取的第一步 |
| **fork**（复刻） | 在 GitHub 上由原仓库派生出来的仓库。你可以从这里向原仓库提议改动 |
| **GitHub Pages** | 从仓库发布静态网站的服务。练习网站使用 GitHub Free 账号下的公开仓库 |
| **`.gitignore`** | 用来列出忽略规则的文件，告诉 Git 应该忽略哪些未跟踪的路径 |
| **hash**（哈希值） | 提交的标识符。像 `c50e3a0` 这样的缩写，在当前仓库中必须能唯一确定一个对象 |
| **`HEAD`** | 通常指向当前分支。在 [HEAD 分离状态](troubleshooting_ZH.html#detached)下直接指向一个提交 |
| **`HEAD~1`** | `HEAD` 的第一个父提交（如果有的话） |
| **`main`** | 本课程使用的主分支名 |
| **Markdown** | 用标记表示格式的纯文本。例如，在 `.md` 文件里写 `# Title` 就能得到一个标题 |
| **merge**（合并） | 把不同工作线上的改动合到一起。**merge commit**（合并提交）有多个父提交 |
| **`origin`** | 在本地给克隆来源或后来连接的远程仓库起的常用名字 |
| **`origin/main`** | 远程跟踪分支，记录 Git 上次看到的 `origin` 上 `main` 的位置 |
| **`origin/HEAD`** | 本地记录的远程默认分支指针。它可能不存在，也可能已经过时 |
| **pull**（拉取） | 先获取，再把改动整合到当前分支 |
| **pull request**（拉取请求） | 在 GitHub 上把来源分支并入目标分支的提议，有专门的页面供人审查和讨论 |
| **push**（推送） | 发送提交，并请求更新远程仓库上的分支 |
| **README** | 介绍项目的文件。GitHub 可以把它显示在仓库页面上 |
| **reflog**（引用日志） | 本地记录的某个引用近期的变动。`git reflog` 默认显示 `HEAD` 的记录 |
| **remote**（远程仓库） | 本地给另一个仓库配置的带名字的连接，通常指向 GitHub 上的仓库 |
| **repository**（仓库） | 项目的历史记录和 Git 数据，通常存放在项目文件夹内的 `.git` 目录中 |
| **revert**（还原） | 用 `git revert` 创建一个新提交，抵消较早一次提交的效果 |
| **staging area**（暂存区） | 为下一次提交准备的快照，用 `git add` 更新 |
| **untracked**（未跟踪） | 工作文件夹里有、暂存区里没有记录的文件 |
| **upstream**（上游） | 本地分支跟踪的分支，用于比较和拉取。可以用 `git push -u` 设置 |
| **working folder**（工作文件夹） | 你看到并编辑的文件所在的地方。Git 称之为 **working tree**（工作区） |
