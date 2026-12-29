---
title: 把项目放到 GitHub 上
lead: 在 GitHub 上创建一个空仓库，连接本地项目，登录后推送主分支的提交历史。
minutes: 40
needs: 第 2 至 6 课（一个 GitHub 账号，以及 `my-page` 仓库）
goals:
  - 理解什么是远程仓库，以及 `origin` 是什么意思
  - 在 GitHub 上创建一个空仓库
  - 把你的仓库连接上去，并用 `git push` 推送你的提交
  - 看懂 `git status` 中的“ahead of”和“up to date with”
---

## 你的电脑和 GitHub {#idea}

到目前为止，你的仓库（repository）只保存在本机。如果电脑丢了，提交（commit）历史也可能跟着丢失。这一课，你要把 `main` 的提交历史放到 GitHub 上。

能和本地仓库交换提交的另一个仓库叫作**远程仓库**（remote）。这里我们用的是 GitHub 上新建的空仓库。你会用两个命令（command）让两边的内容保持同步。

- **`git push`** 把提交推送（push）到 GitHub，并请求更新一个分支（branch）。
- **`git pull`** 从 GitHub 拉取（pull）改动，并将它们并入当前分支（第 9 课）。

::: figure id=fig-07-1
`origin` 是你为远程仓库取的简称。`main` 是本地分支。`origin/main` 是保存在本机的一条记录，表示上次更新时 GitHub 上的 `main` 指向哪个提交。
:::

## 在 GitHub 上创建一个空仓库 {#create}

先在 VS Code 中打开 `my-page`，在终端（terminal）运行 `git status`，确认当前分支是 `main`，工作文件夹（working folder）干净。如果用的是 Git 2.29 或更新的版本，可以用 `git rev-parse --show-object-format` 查看这个仓库的提交编号格式。按第 3 课的默认设置，应该看到 `sha1`。[创建仓库](https://docs.github.com/zh/repositories/creating-and-managing-repositories/creating-a-new-repository)时要用到这个信息。

::: where github
1. 打开 [github.com](https://github.com/) 并登录（sign in）。在右上角点击 **+**，然后点击 **New repository**（新建仓库）。
2. 确认 **Owner**（所有者）是你的个人账号。在 **Repository name**（仓库名称）中输入 `my-page`。
3. 描述可以留空，也可以写一句，例如“我的第一个网页”。
4. 这个练习项目选择 **Public**（公开）。使用 GitHub Free 时，第 8 课需要公开仓库。任何人都能看到你推送的内容。
5. 不使用模板，也不让 GitHub 生成文件。把 **Add README**（添加 README）设为 **Off**（关闭），不添加 `.gitignore` 或许可证。添加其中任何一个文件都会另起一段历史。
6. 如果页面让你选择哈希算法，选择与本地仓库相同的格式。这里默认是 **SHA-1**。两边的格式必须一致，创建后无法更改。
7. 点击 **Create repository**（创建仓库）。
:::

::: figure id=fig-07-2
这张“Create a new repository”（创建新仓库）页面的简图标出了创建 `my-page` 时的几个选项。核对所有者，选择公开，保持仓库为空。实际页面上可能还有其他选项。
:::

<!-- replay:
gh-new-repo your-username/my-page
-->

在新仓库页面找到“Quick setup”（快速设置），选中 **HTTPS**。显示的地址应该类似 `https://github.com/your-username/my-page.git`，其中的用户名是你自己的。先不要关闭这个页面。你在本机已经有一个仓库了，跳过 GitHub 在地址下方建议的命令。

::: pitfall
**第一次公开推送前，先检查历史。**任何人都能看到旧版文件、提交信息、姓名和邮箱地址。即使后来删除了文件，历史里仍有早先的副本。在本机运行 `git log -m -p main` 查看改动，包括合并时所做的修改。同一个合并提交可能出现两次，分别与两个父提交对照。如果日志占满屏幕，按 <kbd>Space</kbd>（空格键）翻页，按 <kbd>q</kbd> 退出。若有任何一次提交中含有密码、私钥或私人文件，先不要推送。如果已经分享过这些内容，请参阅[敏感数据处理方法](troubleshooting_ZH.html#sensitive)。

还要在本机运行 `git log --format="%h %ae %ce" main`。输出只供你自己查看。每行依次列出简短的哈希值（hash）、作者邮箱和提交者邮箱。对于练习中你自己做的提交，两列邮箱都应该是第 2 课设置的 GitHub 私密地址（noreply 地址）。只要有一列出现不想公开的地址，就要[先更正历史再推送](troubleshooting_ZH.html#email-private)。
:::

## 把你的仓库连接到 GitHub {#remote}

在 Quick setup 页面上，点击 HTTPS 地址旁边的复制图标。回到 `my-page` 的终端。如果你已经关闭了项目，用 **File**（文件）> **Open Recent**（打开最近的文件）重新打开它，再打开新终端。输入 `git remote add origin`，加一个空格，粘贴刚才复制的地址，然后按 <kbd>Enter</kbd>。粘贴时，Windows 上按 <kbd>Ctrl</kbd>+<kbd>V</kbd>，Linux 上按 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>，Mac 上按 <kbd>Cmd</kbd>+<kbd>V</kbd>。下面的框没有**复制**按钮，因为地址里必须是你自己的用户名。

```terminal nocopy
$ git remote add origin https://github.com/your-username/my-page.git
```

`git remote add` 把地址保存在本机，给它起了个惯用的名字 `origin`。这时还没有发送任何内容。检查一下保存的地址。

```terminal
$ git remote -v
origin	https://github.com/your-username/my-page.git (fetch)
origin	https://github.com/your-username/my-page.git (push)
```

这里，获取（`fetch`）和推送（`push`）提交用的是同一个地址。继续操作前，确认两行里都是你自己的用户名和 `my-page`。

::: trouble
**`error: remote origin already exists`**（名为 origin 的远程仓库已经存在）。先运行 `git remote -v`。如果两行地址都对，继续即可。如果是这次练习的地址输错了，就用 `git remote set-url origin https://github.com/your-username/my-page.git` 改正，其中的地址要换成你自己的，然后再核对一次。如果看到陌生的项目，先停下来确认打开的文件夹是否正确，暂时不要改设置。
:::

## 发送你的提交：git push {#push}

第 2 课设置的姓名和邮箱用来标明提交者的身份。推送时，GitHub 还要单独确认是哪个账号在操作、这个账号能否写入该仓库。如果 Git 已经有[有效的登录凭据](https://docs.github.com/zh/get-started/git-basics/caching-your-github-credentials-in-git)（credential），推送可能直接完成。否则终端会等你登录。

运行命令前先读你所用系统的标签页。提示文字可能略有不同。只批准自己发起的登录请求。确认登录页面位于 `github.com`，核对 GitHub 账号、应用名称和申请的权限。如果需要双重身份验证，请按提示完成。

:::: tabs
::: tab Windows
使用 **Git Credential Manager** 时，可能会看到“Connect to GitHub”（连接到 GitHub）窗口。点击 **Sign in with your browser**（使用浏览器登录）。如果 GitHub 要求登录，就按提示登录，核对后再授权（authorise）Git Credential Manager。浏览器确认登录成功后，回到 VS Code。Git Credential Manager 通常会记住这次登录。

如果窗口被挡住了，在任务栏上找一找。如果 VS Code 提示“The extension 'GitHub' wants to sign in using GitHub.”（扩展“GitHub”想要使用 GitHub 登录。），点击 **Allow**（允许），再按 macOS 标签页的说明继续。
:::
::: tab macOS
VS Code 可能会提示“The extension 'GitHub' wants to sign in using GitHub.”（扩展“GitHub”想要使用 GitHub 登录。）点击 **Allow**（允许）。如果浏览器里的 GitHub 要求登录，就按提示登录，核对后再授权（authorise）Visual Studio Code。如果浏览器询问是否返回 VS Code，选择允许。

如果你已经在使用单独的 Git 凭据管理工具，也可能看到那个工具的登录窗口。
:::
::: tab Linux
VS Code 可能会提示“The extension 'GitHub' wants to sign in using GitHub.”（扩展“GitHub”想要使用 GitHub 登录。）点击 **Allow**（允许）。如果浏览器里的 GitHub 要求登录，就按提示登录，核对后再授权（authorise）Visual Studio Code。如果浏览器询问是否返回 VS Code，选择允许。

如果出现“An OS keyring couldn't be identified”（无法识别操作系统的密钥环），先别保存凭据。请勿选择 **Use weaker encryption**（使用较弱的加密）。解锁桌面环境的密钥环，或按 [VS Code 密钥环设置说明](https://code.visualstudio.com/docs/configure/settings-sync)进行配置。重新启动 VS Code 后再试。
:::
::::

现在把 `main` 推送到 `origin`。这会包括已并入 `main` 的旧提交，连第 6 课解决冲突时没选用的版本也在历史里。未提交的改动和其他分支独有的提交仍留在本机。

```terminal
$ git push -u origin main
Enumerating objects: 29, done.
Counting objects: 100% (29/29), done.
Delta compression using up to 8 threads
Compressing objects: 100% (27/27), done.
Writing objects: 100% (29/29), 2.96 KiB | 1.48 MiB/s, done.
Total 29 (delta 11), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (11/11), done.
To https://github.com/your-username/my-page.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

推送成功后，重点看输出的最后几行。

- Git 清点、打包并发送**对象**（objects）。示例中有 10 次提交、10 个不同的文件版本（8 个 HTML 版本和 2 个 CSS 版本），还有 9 份不同的文件夹快照（snapshot），合计 29 个对象。为什么只有 9 份文件夹快照？因为第 6 课最后一次合并得到的文件与 `new-heading` 中的完全相同，所以直接沿用了那份快照。你看到的数字可能不同。
- `To https://github.com/...` 表示发送的目的地。
- `* [new branch] main -> main` 表示这次推送在 GitHub 上创建了名为 `main` 的分支。
- `branch 'main' set up to track 'origin/main'`（分支 main 已设置为跟踪 origin/main）说明 `-u` 设置好了**上游分支**（upstream）。它把你的 `main` 和 `origin/main` 配成一对。按本课的设置，在 `main` 上直接运行 `git push` 或 `git pull` 就可以了，无须再输入远程仓库名和分支名。

像这样推送成功后，Git 会更新本机的 `origin/main` 记录。从 `origin` 获取或拉取 `main` 上的改动时，也会更新这条记录。单独运行 `git status` **不会**联系 GitHub。

::: trouble
**VS Code 顶部的输入框或终端要求输入用户名或密码。**不要在 Git 的提示符（prompt）下输入 GitHub 账号密码。通过 HTTPS 使用 Git 时，GitHub 已不再接受账号密码。在 VS Code 的输入框中按 <kbd>Esc</kbd>，或在终端按 <kbd>Ctrl</kbd>+<kbd>C</kbd>，取消输入。用 **Terminal**（终端）> **New Terminal**（新建终端）打开新终端，再试一次 `git push -u origin main`。如果浏览器仍然没有打开，请看下文的“从其他终端登录”。

**`Repository not found`**（找不到仓库）。先确认你登录的账号能在浏览器里打开这个仓库，再把 `git remote -v` 的输出和仓库的 HTTPS 地址对照。如果里面还写着 `your-username`，按上文用 `git remote set-url` 改正。账号无权访问仓库时，也可能出现这条消息。

**`Permission to your-username/my-page.git denied to ...`**（拒绝该账号访问仓库）或 **`The requested URL returned error: 403`**（请求的 URL 返回错误 403）。检查仓库地址和[写入权限](troubleshooting_ZH.html#denied)。如果有“denied to”，核对后面列出的账号。仅凭 403 无法断定原因。若账号不对，先[确认是哪个工具处理了登录](troubleshooting_ZH.html#password)，再做修改。如果是 VS Code，点击 **Accounts**（账户）退出那个账号。如果是 Windows 上保存的 Git 登录凭据，打开 **Credential Manager**（凭据管理器）> **Windows Credentials**（Windows 凭据），只删除账号错误的那条 GitHub 记录。其他项目可能共用这条记录。然后用拥有这个项目的账号重试。

**`error: src refspec main does not match any`**（找不到匹配的源引用 main）。Git 没找到可推送的本地 `main` 分支。在 `my-page` 里运行 `git status` 和 `git branch`。如果没有提交，检查打开的项目是否正确，第 3 课是否已经完成。如果当前分支叫 `master`，历史记录也符合预期，并且没有 `main`，就用 `git branch -m main` 改名后重试。

**`! [rejected] main -> main (fetch first)`**（推送被拒绝，请先获取）。检查仓库地址，在 GitHub 上查看 `main`。如果上面只有这次练习时误加的 README，两个仓库的历史就各有一个起点。请按[合并无关历史的示例](troubleshooting_ZH.html#unrelated)先核对再合并。到下文添加 README 时，直接编辑已有的文件，输出会和示例有所不同。如果 GitHub 上还有别的内容，请先停下来，[查明推送被拒绝的原因](troubleshooting_ZH.html#sync)。不要强制推送。

**`GH007: Your push would publish a private email address`**（推送会公开已设为私密的邮箱地址）。请保留这项保护。[GitHub 的检查](https://docs.github.com/zh/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address)只看最新一次提交的作者邮箱。更早的提交和提交者邮箱仍可能暴露你的地址。按第 2 课第 5 步更正设置，再[检查并修正受影响的提交](troubleshooting_ZH.html#email-private)。只改设置不会改变已有的提交。
:::

## 在 GitHub 上查看你的项目 {#look}

::: where github
刷新仓库页面 `https://github.com/your-username/my-page`，其中的用户名换成你自己的。确认文件列表上方选中的是 `main`。

- 文件列表中应该有 `index.html` 和 `style.css`。
- 在列表上方找到最近的提交和查看提交历史的链接。点开链接，像查看 `git log` 一样找出第 6 课分别修改标题的那两次提交。
- 回到文件列表，点击 `index.html` 阅读 HTML 代码。第 8 课再把它发布成网站。

GitHub 可能还会建议你 **Add a README**（添加 README）。不要点它：下一步你会从自己的电脑上添加一个。
:::

网页上的标题采用了其中一个版本。你刚刚推送的历史则包含这两个版本。

## 添加 README {#readme}

**README** 用来介绍项目。GitHub 会把它显示在仓库首页的文件列表下方。文件名通常是 `README.md`。扩展名 `.md` 表示 **Markdown**，一种用简单符号设置格式的纯文本。例如，在行首写一个 `#`，后面加一个空格，就能把这一行设为标题。

在 VS Code 中创建 `README.md`，和 `index.html` 放在同一个文件夹里。保存文件，暂存后提交。

```file README.md
# My page

My first project with Git and GitHub: a small personal web page.
```

```terminal
$ git add README.md
$ git commit -m "Add a README"
[main 315e479] Add a README
 1 file changed, 3 insertions(+)
 create mode 100644 README.md
```

推送之前，先看看 `git status` 现在怎么说：

```terminal
$ git status
On branch main
Your branch is ahead of 'origin/main' by 1 commit.
  (use "git push" to publish your local commits)

nothing to commit, working tree clean
```

为什么工作区干净，同时又显示“ahead of 'origin/main' by 1 commit”（比 origin/main 领先 1 个提交）？因为改动都已经提交了。示例中，`main` 移到了 `315e479`，而 `origin/main` 仍指向 `10984c7`。无论改了多少个文件，两者相差的都是**一次提交**。上游分支已经设置好，直接运行 `git push` 就能推送这次提交。

```terminal
$ git push
Enumerating objects: 4, done.
Counting objects: 100% (4/4), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 408 bytes | 408.00 KiB/s, done.
Total 3 (delta 0), reused 0 (delta 0), pack-reused 0 (from 0)
To https://github.com/your-username/my-page.git
   10984c7..315e479  main -> main
$ git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

`10984c7..315e479 main -> main` 表示 GitHub 上的 `main` 移到了添加 README 的那次提交。“up to date with 'origin/main'”（与 origin/main 一致）表示本地 `main` 和 `origin/main` 现在指向同一个提交。再看 `Writing objects`（正在写入对象）。这次只发送了 3 个新对象，分别是 README 的内容、更新后的文件夹快照和这次提交。刷新仓库页面，检查文件列表下方是否出现了 README。

VS Code 的状态栏也可以显示待拉取和待推送的提交数。本系列请用终端操作。VS Code 的 [**Sync Changes**](https://code.visualstudio.com/docs/sourcecontrol/repos-remotes)（同步更改）按钮会先拉取，成功后再推送。这里我们只想推送。

::: keyidea
**先在本机提交，再推送要分享的内容。**在 GitHub 上找到那次提交，就能确认它已送达。还没提交的文件和改动需要另外备份。
:::

## 从其他终端登录 {#gh}

如果你一直用 VS Code 的终端，而且推送成功了，可以跳过这一节。在 VS Code 之外的终端中，Git 可能使用不同的登录方式。

- 如果两个终端用的是同一套 Git，都配置了 Git Credential Manager，通常就能在两个终端里用它登录。
- 即使在 Mac 上，单独登录了 VS Code，也不能保证其他终端里的 Git 能用上这份凭据。

想在其他终端中通过浏览器登录，可以按 [github.com/cli/cli](https://github.com/cli/cli#installation) 中适用于你系统的说明安装 **GitHub CLI**。在 Mac 上，安装了 Homebrew 才能运行 `brew install gh`。如果看到 `command not found: brew`（找不到命令 brew），就在这个页面选另一种 macOS 安装方式。

请使用自己掌控的电脑和账号，登录前确认系统能正常安全地保存凭据。如果系统的凭据存储服务不可用，[GitHub CLI](https://cli.github.com/manual/gh_auth_login) 可能把访问令牌（token）保存为明文文件。确认后运行下面的命令。

```terminal norun
$ gh auth login
? Where do you use GitHub? GitHub.com
? What is your preferred protocol for Git operations on this host? HTTPS
? Authenticate Git with your GitHub credentials? Yes
? How would you like to authenticate GitHub CLI? Login with a web browser

! First copy your one-time code: 1A2B-3C4D
Press Enter to open https://github.com/login/device in your browser...
✓ Authentication complete.
✓ Logged in as your-username
```

用方向键和 <kbd>Enter</kbd> 选择示例中的选项。选择 **HTTPS**，为 Git 配置身份验证时选 **Yes**（是）。在 `https://github.com/login/device` 输入**你自己刚刚运行的命令**显示的一次性代码，不要输入示例中的代码或别人发给你的代码，也不要把代码发给别人。点击 **Continue**（继续），核对账号和权限后，授权 GitHub CLI。

回到终端。不同版本的提示可能略有差异，请找一下 `✓ Logged in as your-username`（已登录为 your-username），确认显示的是你自己的用户名。如果你是因为推送失败才来到这里，回到 `my-page` 重试推送。单独登录不会发送任何提交。

## 小结 {#summary}

- **远程仓库**是和本地仓库交换提交的另一个仓库。本例中你给它取名为 `origin`。
- 这个项目要从一个**空的** GitHub 仓库开始。公开前先检查文件和历史。
- `git remote add origin URL` 把地址保存在本机。第一次用 `git push -u origin main`。设置好跟踪关系后，在这个项目的 `main` 上运行 `git push` 即可。
- `git status` 比较的是 `main` 和本机的 `origin/main` 记录。可能的结果有**领先**、**落后**、**一致**，或双方各有新的提交。
- 需要登录时，按提示通过浏览器登录。不要在 Git 的提示符下输入 GitHub 账号密码。

| 命令 | 作用 |
|---|---|
| `git log -m -p main` | 查看 `main` 的改动，包括合并时的修改 |
| `git log --format="%h %ae %ce" main` | 在本机列出简短的哈希值和两列邮箱地址 |
| `git remote add origin URL` | 把你的仓库连接到一个名为 `origin` 的远程仓库 |
| `git remote -v` | 显示你的远程仓库及其地址 |
| `git push -u origin main` | 把 `main` 发送到 GitHub，并记住它要发往哪里 |
| `git push` | 在本例中，把当前分支上的新提交推送到 GitHub |

## 自测题 {#quiz}

```quiz
? `origin` 是什么？
- [ ] 一个特殊的分支
- [x] 你为 GitHub 上的远程仓库取的简称
- [ ] 仓库里的第一个提交
> `origin` 只是一个地址的昵称，由 `git remote add` 设置。它只是惯用的名字，不是规定。

? 在这里，为什么新的 GitHub 仓库要在不带 README 的情况下创建？
- [ ] 公开仓库里不允许有 README
- [x] 在那里添加 README 会在 `main` 上另起一段历史，导致第一次推送被拒绝
- [ ] README 会让仓库变成私有的
> 正常推送时，Git 不会用本地历史覆盖 GitHub 的 `main` 上与它无关的提交。第一次推送完成后就可以添加 README。

? `git status` 显示“Your branch is ahead of 'origin/main' by 2 commits”（当前分支比 origin/main 领先 2 个提交）。这是什么意思？
- [ ] GitHub 上有两个你没有的提交
- [x] 你的本地分支比 `origin/main` 记录的历史多两个提交
- [ ] 你有两个文件没有保存
> `git status` 比较的是本机的两条记录。上次更新记录后，队友也许又推送了改动。第 9 课会介绍怎样取回这些改动。

? 你提交了一个修改，但没有推送。它在 GitHub 上吗？
- [ ] 在，提交会自动发送到 GitHub
- [x] 不在，在你推送之前，它只在你的电脑上
- [ ] 只有仓库是公开的时候才在
> 提交是把修改保存在你的电脑上。推送才会把提交复制到 GitHub。
```
