---
title: 拉取请求
lead: 在分支上提出改动，在 GitHub 上审查并合并，再把结果取回本地。然后看看怎样用同一套流程与他人协作。
minutes: 40
needs: 第 9 课（`my-page` 已在 GitHub 上，熟悉拉取和推送的日常流程）
goals:
  - 解释拉取请求的用途
  - 把分支推送到 GitHub 并创建拉取请求
  - 在 GitHub 上审查改动并合并拉取请求
  - 把合并结果取回本地，删除已完成任务的分支
  - 了解何时邀请协作者，以及如何通过复刻提出改动
---

## 什么是拉取请求？ {#what}

在第 5 课中，你在自己的电脑上合并（merge）了分支（branch）。假设现在有人想修改你已经发布的网页。你会不会希望在改动进入 `main` 之前，先看看对方打算加哪几行，有疑问就提出来？

GitHub 上的**拉取请求**（pull request，简称 PR）是把一个分支合并到另一个分支的提议。它有自己的页面，你可以在那里阅读、讨论改动，跟进后续修改。满足仓库（repository）的各项要求后，有相应权限的人就可以合并它。

两个名称很相似，作用却不同。在 GitHub 上创建拉取请求，是为了**提出改动**。在电脑上运行 `git pull` 拉取（pull），是为了**更新本地的当前分支**。这两件事，你都会在自己的练习仓库中试一遍。

::: figure id=fig-10-1
创建并推送（push）分支，创建拉取请求并审查（review）改动。在 GitHub 上合并后，更新本地的 `main`，确认其中已经包含这些改动，再删除本地分支。
:::

## 在新分支上做一处改动 {#branch}

在 VS Code 中打开原来的 `my-page` 文件夹（folder）。检查终端（terminal）所在的位置，尤其是当你还保留着第 9 课的 `my-page-laptop` 时。

```terminal
$ pwd
/Users/you/my-page
```

用 `git status` 确认你在 `main` 上，工作区干净。创建分支前先拉取，这样就能在大家共享的最新版本上开始工作。

```terminal
$ git pull
Already up to date.
```

新建一个分支并切换过去，准备在网页中增加联系方式。

```terminal
$ git switch -c add-contact
Switched to a new branch 'add-contact'
```

在 `index.html` 中找到 `</body>`，在它的正前方加上高亮的两行。把 `your-username` 换成你的 GitHub 用户名，然后保存。仓库和网站都是公开的，请只填写愿意公开的信息。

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
  <h2>Contact</h2>
  <p>You can find me on GitHub as your-username.</p>
</body>
</html>
```

在浏览器中打开刚保存的文件，确认爱好列表下面出现了 **Contact**（联系方式）。用 `git diff` 核对新增的两行，然后提交（commit）。

```terminal
$ git add index.html
$ git commit -m "Add a contact section"
[add-contact 904037b] Add a contact section
 1 file changed, 2 insertions(+)
```

## 推送分支 {#push}

新的本地分支还没有上游分支（upstream）。按本系列的设置，只运行 `git push`，Git 可能会停下来提示你指定推送目标。用 `git push -u origin add-contact` 在 GitHub 上创建分支，并把 `origin/add-contact` 设为本地分支的上游。此时 `main` 保持不变。

```terminal
$ git push -u origin add-contact
Enumerating objects: 5, done.
Counting objects: 100% (5/5), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 450 bytes | 450.00 KiB/s, done.
Total 3 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
remote:
remote: Create a pull request for 'add-contact' on GitHub by visiting:
remote:      https://github.com/your-username/my-page/pull/new/add-contact
remote:
To https://github.com/your-username/my-page.git
 * [new branch]      add-contact -> add-contact
branch 'add-contact' set up to track 'origin/add-contact'.
```

找一找 `[new branch]`（新分支）和确认跟踪关系的那一行。以 `remote:` 开头的内容来自 GitHub。如果看到创建拉取请求的链接，可以按住 <kbd>Ctrl</kbd> 再点击链接（Mac 上按住 <kbd>Cmd</kbd> 再点击），打开比较页面。也可以从仓库页面开始。

::: trouble
**`fatal: The current branch add-contact has no upstream branch`**（当前分支 add-contact 没有上游分支）。用 `git status` 检查。若你正在新建的 `add-contact` 分支上，就运行 `git push -u origin add-contact`。Git 提示中的 `--set-upstream` 与 `-u` 含义相同。
:::

## 创建拉取请求 {#open}

::: where github
1. 在仓库页面上找一找提示 `add-contact` 最近有推送的横幅，点击 **Compare & pull request**（比较并创建拉取请求）。如果没有横幅，点击 **Pull requests**（拉取请求）> **New pull request**（新建拉取请求）。
2. 核对合并方向。**base**（基准分支）应该是接收改动的 `main`，**compare**（比较分支）应该是包含改动的 `add-contact`。预览里应该能看到 `index.html` 新增了联系方式。如果显示的是删除联系方式，或者还出现了意料之外的改动，先停下来检查这两个分支是否选对。如果目前只能看到比较结果，点击 **Create pull request**（创建拉取请求）[打开表单](https://docs.github.com/en/pull-requests/get-started/pull-request-quickstart)。
3. 标题用 `Add a contact section`（添加联系方式）。在描述中说明改了什么、如何检查的。例如，“在爱好列表下方加上了我的 GitHub 用户名。我在本地打开网页，检查了新增的部分。”
4. 点击 **Create pull request**，让这项改动进入待审查状态。
:::

GitHub 会给拉取请求分配编号。示例中是 **#1**，你的编号可能不同。在[拉取请求页面](https://docs.github.com/en/pull-requests/get-started/about-pull-requests)上找一找下面几个标签页。

- **Conversation**（对话）显示描述、评论、活动记录和合并控件。
- **Commits**（提交）列出这项提议包含的提交。
- **Checks**（检查）显示已经运行的自动检查。本项目没有为 PR 配置自动测试。
- **Files changed**（更改的文件）显示提议的具体改动。找一找带 `+` 标记的新增行。

## 审查改动 {#review}

::: where github
打开 **Files changed**。确认只有 `index.html` 发生了变化，标题和段落都在网页正文内，用户名也写对了。再看看有没有不该公开的信息。

如果想[发表评论](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/commenting-on-a-pull-request)，把鼠标悬停在改动过的一行上，点击蓝色评论图标。写好评论，点击 **Comment**（评论）。要把多条评论汇总起来，可以点击 **Start a review**（开始审查），准备好后再一次性提交审查意见。这一步是可选的。
:::

你可以检查自己的改动，但[作者不能批准自己创建的拉取请求](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request)。只要仓库规则允许，你可以自己合并这个练习用的 PR。如果需要别人批准，就请其他人审查，等获得批准后再合并。

::: tip
发现拼写错误了？留在 `add-contact` 上，修改并保存文件，暂存、提交，然后运行 `git push`。已打开的拉取请求会随这个分支更新。推送后再检查一遍 **Files changed**，无需另开一个请求。
:::

## 在 GitHub 上合并 {#merge}

::: where github
1. 回到 **Conversation**，向下滚动到合并控件处。确认目标仍是 `main`，而且 PR 已经满足合并条件。
2. 找到 **Merge pull request**（合并拉取请求）。如果当前选的是其他合并方式，先打开下拉菜单，选择 **Create a merge commit**（创建合并提交）。如果没有这个选项，先阅读下文对其他合并方式的介绍，再决定如何继续。本练习中，点击 **Merge pull request**，核对提交信息。如果显示了[作者邮箱](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request)，确认用的是 GitHub 给你的私密地址（noreply address）。点击 **Confirm merge**（确认合并），等待状态变为 **Merged**（已合并）。
3. 合并完成后，如果有 **Delete branch**（删除分支）按钮，就用它删除 `add-contact`。如果 GitHub 已经自动删除了这个分支，跳过这一步。这只会删除 GitHub 上的分支，本地分支仍然存在。
:::

<!-- replay:
gh-merge-pr your-username/my-page 1 add-contact "Add a contact section"
gh-delete-branch your-username/my-page add-contact
-->

采用这种[合并方式](https://docs.github.com/en/pull-requests/reference/pull-request-merges)，GitHub 会创建一个有两个父提交的合并提交（merge commit），即使本例在本地用 `git merge` 本可以直接快进（fast-forward）。一个父提交是合并前的 `main` 所指的提交，另一个是 `add-contact` 的最新提交。

其他仓库可能还提供 **Squash and merge**（压缩并合并），把改动合成一次提交，或者 **Rebase and merge**（变基并合并），把提交逐个重新应用到目标分支上。如果无法选择创建合并提交，请遵循仓库规则。你的历史和后续清理分支的步骤可能有所不同。无法确认合并结果时，请保留本地分支。

[第 8 课](lesson_08_ZH.html)把 `main` 设为了 GitHub Pages 的发布来源，因此这次合并会触发新一轮部署。[发布可能需要长达 10 分钟](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)。到已发布的网页上看看新增的联系方式。

## 把合并取回本地，整理分支 {#tidy}

合并发生在 GitHub 上。确认 `add-contact` 上的工作都已提交并推送。切换到接收改动的分支，再拉取。

```terminal
$ git switch main
Switched to branch 'main'
Your branch is up to date with 'origin/main'.
$ git pull
remote: Enumerating objects: 1, done.
remote: Counting objects: 100% (1/1), done.
remote: Total 1 (delta 0), reused 1 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (1/1), 264 bytes | 264.00 KiB/s, done.
From https://github.com/your-username/my-page
   22893c9..32cd9ea  main       -> origin/main
Updating 22893c9..32cd9ea
Fast-forward
 index.html | 2 ++
 1 file changed, 2 insertions(+)
```

和第 9 课一样，“up to date with 'origin/main'”（与 'origin/main' 一致）可能依据的是旧的本地记录。如果 VS Code 已经获取（fetch）了合并提交，你看到的则可能是 `main` 落后了。本地的 `main` 可以直接向前移到新的合并提交。因此，这里显示 `Fast-forward`（快进），和 GitHub 上创建了合并提交并不矛盾。

删除本地分支之前，先在本地的 `index.html` 中核对联系方式。运行 `git branch --merged main`，看看列表中有没有 `add-contact`。如果有，就说明这个分支的最新提交已在 `main` 的历史中。如果没有，先保留分支，检查使用了哪种合并方式，以及后来是否有新提交。**拿不准就跳过删除步骤。**

为什么还要单独检查？当上游分支仍可用时，[`git branch -d`](https://git-scm.com/docs/git-branch) 通常会检查待删除的分支是否已经合并进它的上游。这里的上游可能是 `origin/add-contact`。因此，仅凭删除成功，不能证明这些改动已经进入 `main`。如果 Git 拒绝删除，请保留本地分支并[查明原因](troubleshooting_ZH.html#unmerged)。

```terminal
$ git branch -d add-contact
Deleted branch add-contact (was 904037b).
```

在 GitHub 上删除分支后，你的电脑上可能还留有 `origin/add-contact` 这份本地记录。按照这里的配置，`git fetch --prune` 会更新远程跟踪分支（remote-tracking branch），并清除 `origin` 上已经不存在的分支所对应的记录。工作文件和本地分支保持原样。如果相应记录已经删掉，这条命令也可能没有输出。

```terminal
$ git fetch --prune
From https://github.com/your-username/my-page
 - [deleted]         (none)     -> origin/add-contact
```

在历史图里找一找添加联系方式的提交。经过这次合并，即使 `add-contact` 和 `origin/add-contact` 这两个名字都已删除，那个提交仍保留在 `main` 的历史中。

```terminal
$ git log --oneline --graph -3
*   32cd9ea (HEAD -> main, origin/main, origin/HEAD) Merge pull request #1 from your-username/add-contact
|\
| * 904037b Add a contact section
|/
*   22893c9 Merge branch 'main' of https://github.com/your-username/my-page
|\
```

找到示例中的合并提交 `32cd9ea`。它下面的两条线分别通向 `904037b`（添加联系方式）和 `22893c9`（合并前 `main` 的最新提交）。你的哈希值（hash）和拉取请求编号可能不同，可以对照提交信息来找。

::: trouble
**没有出现横幅。**点击 **Pull requests** > **New pull request**，把 `main` 选为 **base**，把 `add-contact` 选为 **compare**。若没有显示改动，检查提交是否推送到了正确的仓库和分支。

**GitHub 提示有冲突。**先用 `git status` 检查，处理好手头没完成的工作。处理[本练习的 PR 冲突](troubleshooting_ZH.html#pr-conflict)时，确认工作区干净后，先用 `git fetch origin` 更新本地记录的远程分支位置。运行 `git switch add-contact`，再用 `git merge origin/main` 把目标分支上的最新改动合进来。若 Git 因冲突停下，就按[第 6 课](lesson_06_ZH.html)的方法逐一解决，暂存处理好的文件，用 `git commit` 完成合并。在 `add-contact` 上检查结果，推送并审查更新后的 PR。若 GitHub 还在等待检查通过或他人批准，还需分别满足这些要求。
:::

## 与他人协作 {#others}

下面这两种情况都是选学内容。即使不邀请任何人，也不向其他项目提交改动建议，你仍然可以完成本课。

### 邀请协作者加入你的仓库

个人仓库的**协作者**（collaborator）拥有写权限，具体操作受仓库规则约束。只邀请你愿意信任并授予这种权限的人。

::: where github
1. 在个人仓库的页面上点击 **Settings**（设置）。
2. 在侧边栏的 **Access**（访问）下点击 **Collaborators**（协作者），再点击 **Add people**（添加人员）。GitHub 可能会要求你确认身份。
3. 搜索对方的 GitHub 用户名。仔细核对账户，再点击 **Add NAME to REPOSITORY**（将用户添加到仓库）。按钮中显示的是实际的用户名和仓库名。
:::

对方接受[邮件邀请](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)后，你们可以各自在不同的分支上工作，互相审查拉取请求。每次创建新分支时，都从已经更新的 `main` 开始。

### 为别人的项目提出改动

如果你可以读取原项目，却无权直接推送，先看看项目的贡献指南。如果项目接受来自**复刻**（fork）的改动，你可以从自己账户下与原项目关联的仓库提出改动建议。

1. 在项目页面右上方点击 **Fork**（复刻），选择自己的账户作为所有者，再点击 **Create fork**（创建复刻）。
2. 打开你复刻的仓库页面，核对所有者，再通过 **Code**（代码）> **HTTPS** 复制地址。在 `my-page` 以外的文件夹中，按第 9 课的方法克隆（clone）自己的复刻。打开新文件夹，创建分支，修改文件并提交，再把分支推送到自己的复刻。
3. 进入**原项目**的页面，点击 **Compare & pull request** 或 **Pull requests** > **New pull request**。必要时选择 **compare across forks**（跨复刻比较）。核对[来源和目标](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork)。**base repository**（基准仓库）和 **base** 分支都属于原项目。**head fork**（来源复刻）是你的复刻，**compare** 是你在其中工作的分支。
4. 审查差异，说明改动，准备好后再提交 PR。维护者可能要求修改、合并请求或关闭请求。后续修改仍应推送到自己复刻中的同一分支。

想了解一个专门用来练习的项目，可以阅读 [github.com/firstcontributions/first-contributions](https://github.com/firstcontributions/first-contributions) 上的说明。开始第 11 课之前，请回到原来的 `my-page` 文件夹和 `main` 分支。

::: trouble
**`Permission to OWNER/PROJECT.git denied to your-username`**（your-username 没有向 OWNER/PROJECT.git 推送的权限）或 **`The requested URL returned error: 403`**（请求的网址返回了 403 错误）。检查 `git remote -v` 显示的推送地址，以及当前登录的账户。在复刻练习中，目标应该是**你的复刻**。请保留含有你所做提交的文件夹。如果误克隆了原项目，先核对自己复刻的 HTTPS 地址，在克隆得到的仓库里用 `git remote set-url origin URL` 更正 `origin`，再用 `git remote -v` 核对一次。如果地址正确，请检查[权限和登录状态](troubleshooting_ZH.html#denied)。
:::

## 小结 {#summary}

- **拉取请求**是一项把来源分支合并到目标分支的提议。
- 核对方向，阅读改动，并满足项目的审查要求。
- 在拉取请求仍然打开时，推送到同一个来源分支的新提交会自动加入该请求。
- 合并后，先更新本地的 `main` 并核对结果，再删除分支名。
- **协作者**可以在权限范围内推送。通过**复刻**，你可以从自己的仓库提出改动。

| 命令 | 作用 |
|---|---|
| `git push -u origin BRANCH` | 推送分支并设置它的上游 |
| `git switch main`，然后 `git pull` | 把 GitHub 上已合并的改动取回本地的 `main` |
| `git branch --merged main` | 列出最新提交已在 `main` 历史中的本地分支 |
| `git branch -d BRANCH` | 通过 Git 的合并检查后删除本地分支 |
| `git fetch --prune` | 更新远程跟踪分支，清除过时的记录 |

## 自测题 {#quiz}

```quiz
? 如果基准分支是 `main`，比较分支是 `add-contact`，这个拉取请求提议做什么？
- [ ] 下载仓库
- [x] 把 `add-contact` 合并到 `main`
- [ ] 把 `main` 合并到 `add-contact`
> 基准分支接收改动，比较分支提供改动。创建拉取请求后，可以在合并之前先审查这些改动。

? 审查者在尚未合并的拉取请求中发现了一个拼写错误。你该怎么做？
- [ ] 关闭这个请求，重新创建一个
- [x] 在同一个来源分支上修正、提交并推送
- [ ] 改动一个无关的分支
> 拉取请求会跟随来源分支更新，所以审查者能在原来的位置看到新提交。

? 在 GitHub 上合并后，为什么还要在本地的 `main` 上运行 `git pull`？
- [x] 把 GitHub 上 `main` 的改动合并到本地的 `main`
- [ ] 删除 GitHub 上的分支
- [ ] 撤销合并
> 即使获取操作已经更新了 `origin/main`，本地的 `main` 仍然需要把改动合并进来。

? 某项目接受来自复刻的贡献，你却无权直接向原项目推送。你应该在哪里发布自己的分支？
- [ ] 在原项目的仓库中
- [x] 在你自己于 GitHub 上复刻的仓库中
- [ ] 在项目页面的评论中
> 先向自己的复刻推送，再通过拉取请求提议把该分支合并到原项目中。
```
