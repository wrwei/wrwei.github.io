---
title: 用 GitHub Pages 发布网页
lead: 用 GitHub Pages 为网页生成公开网址，再通过推送更新网页。
minutes: 15
needs: 第 7 课（`my-page` 已经放在 GitHub 上，并且是公开仓库）
goals:
  - 用 GitHub Pages 把一个仓库发布成网站
  - 找到你的网站的地址
  - 通过推送一个提交来更新网站
---

## GitHub Pages 是做什么的 {#what}

**GitHub Pages** 可以把仓库（repository）里的文件发布成静态网站。在本例中，GitHub 提供 HTML 和 CSS 文件，由访客的浏览器显示网页。你的 `my-page` 是公开仓库，使用 GitHub Free 就能发布。

在 `https://github.com/your-username/my-page` 可以看到仓库里的文件列表。**项目网站**另有一个网址。使用默认域名时，把下面的 `your-username` 换成你的 GitHub 用户名。

`https://your-username.github.io/my-page/`

开启 Pages 前，先在 GitHub 上查看 `main` 分支（branch）。顶层应该同时有 `index.html` 和 `style.css`。我们要从这个文件夹（folder）发布网站。有人访问上面的网址时，Pages 会提供 `index.html`。请确认准备发布的每个文件都适合公开。

## 开启 GitHub Pages {#enable}

::: where github
1. 打开仓库 `https://github.com/your-username/my-page`，其中的用户名换成你自己的。
2. 在仓库名称下方，点击 **Settings**（设置）。如果看不到这个标签页，打开标签栏末尾的菜单，选择 **Settings**。
3. 在侧边栏的“Code, planning, and automation”（代码、规划与自动化）下，点击 **Pages**（页面）。
4. 在“Build and deployment”（构建与部署）下找到 **Source**（来源），选择 **Deploy from a branch**（从分支部署）。
5. 在 **Branch**（分支）下，第一个菜单选择 **main**，第二个菜单选择 **/ (root)**（根目录）。点击 **Save**（保存）。
:::

::: figure id=fig-08-1
在 Pages 设置中选择 **Deploy from a branch**，再选 `main` 和 `/ (root)`。简图中标出了 **Save** 按钮的位置。
:::

这里的 `/ (root)` 表示 `main` 分支的顶层。GitHub 把选定的分支和文件夹合称为[发布源](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。如果选 `/docs`，Pages 就会去名为 `docs` 的文件夹里找网页，而这个项目的文件都放在顶层。

## 稍等片刻，然后访问你的网站 {#visit}

GitHub 现在开始构建并部署网站，让访客能够访问生成的网页。这个过程需要一些时间。按 [GitHub 的说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/creating-a-github-pages-site)，推送后可能要等 10 分钟才能看到改动。

::: where github
1. 刷新 Pages 设置页面。网站就绪后，找到网址和 **Visit site**（访问网站）按钮。
2. 点击 **Visit site**。检查网页是否有“Welcome to my page!”这个标题、深色背景和爱好列表。再看看浏览器的地址栏。使用默认设置时，网址以 `.github.io/my-page/` 结尾。
:::

即使没有 GitHub 账号，访客也能打开这个网址。以 `file:` 开头的本地地址只指向打开它的那台电脑上的文件。分享时记得用发布后的网站地址。

::: tip
打开仓库的 **Actions**（操作）标签页可以查看进度。即使从分支发布，Pages 也会自动执行一系列步骤，称为**工作流**（workflow）。找到对应这次提交（commit）的 Pages 工作流运行记录。绿色对勾表示成功。如果运行失败，点开记录，查看第一个出错的步骤。
:::

## 修改网页，再次发布 {#update}

向 `main` 推送（push）新提交后，GitHub 会自动尝试发布更新。只在其他分支上提交，网站会保持原样，等改动进入 `main` 后才会更新。

在 VS Code 里确认你在 `my-page` 的 `main` 分支上。修改 `index.html` 中高亮的那一段，保存后依次暂存、提交并推送。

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
  </ul>
</body>
</html>
```

```terminal
$ git add index.html
$ git commit -m "Mention GitHub Pages"
[main a478f84] Mention GitHub Pages
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git push
Enumerating objects: 5, done.
Counting objects: 100% (5/5), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 402 bytes | 402.00 KiB/s, done.
Total 3 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
To https://github.com/your-username/my-page.git
   315e479..a478f84  main -> main
```

示例中的 `315e479..a478f84  main -> main` 表示 GitHub 已经收到新提交。发布过程中，网站仍有可能显示旧版。等 Pages 工作流运行成功后，刷新已发布的网页，看看第一段里是否多了“published with GitHub Pages”。

::: tip
浏览器会缓存网页，也就是在本地保留一个副本。在 Chrome 或 Edge 里，可以跳过缓存重新加载。Windows 和 Linux 上按 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>，Mac 上按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>。在 Safari 里，可以按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd> 新建无痕浏览窗口，再打开网站的公开网址。
:::

::: trouble
**出现 404 页面，例如“There isn't a GitHub Pages site here.”**（这里没有 GitHub Pages 网站。）检查 **Visit site** 中的网址是否包含 `/my-page/`，在 **Actions** 中查看最近一次 Pages 运行记录。核对发布源是否为 `main` 和 `/ (root)`，再检查 GitHub 上的文件名是否正好是 `index.html`。如果一直没有开始发布，确认你用来推送的是仓库所有者的账号，而且这个 GitHub 账号已经验证过邮箱。

**网页打开了，却没有颜色。**在 GitHub 上打开 `index.html`，检查 `<link>` 那一行。写成 `href="style.css"` 时，浏览器会在网页所在目录查找 `/my-page/style.css`。如果开头多一个斜杠，写成 `href="/style.css"`，浏览器就会去项目目录之外的 `/style.css` 查找。文件名要和 GitHub 上显示的完全一致。即使你的电脑不区分大小写，Pages 也会把 `Style.css` 和 `style.css` 当成两个名字。改正链接后，保存、提交并推送。

**找不到 Pages，或页面要求升级。**检查仓库归谁所有、你有什么权限，以及仓库是否公开。设置发布源需要管理员或维护者权限。使用 GitHub Free 时，仓库必须公开。仓库一旦公开，历史和 Actions 日志也会对外可见。

只有当这是你自己的练习仓库，并且你已经确认所有内容都适合公开时，才更改可见性。打开 **Settings** > **General**（常规）。在“Danger Zone”（危险区域）下点击 **Change visibility**（更改可见性），选择 **Public**（公开）。读清楚[更改可见性的影响](https://docs.github.com/zh/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)后再确认。如果拿不准，就保持仓库私有。

**看不到我的修改。**先在 GitHub 上查看 `main` 中的 `index.html`。如果没有新句子，在本机项目中运行 `git status`，核对当前分支，看看是否还有改动需要暂存、提交或推送。如果 GitHub 上已有新句子，就查看对应提交的 Pages 运行记录，等部署成功后再刷新已发布的网页。
:::

## 小结 {#summary}

- 使用默认域名时，**GitHub Pages** 为这类项目提供的网址是 `https://your-username.github.io/REPOSITORY/`。
- 打开 **Settings** > **Pages**，选择 **Deploy from a branch**，再选 `main` 和 `/ (root)`，点击 **Save**。
- 推送改动到 `main` 会触发发布。到 **Actions** 查看结果。
- 文件名和路径要完全匹配，包括字母的大小写。

| 命令 | 作用 |
|---|---|
| `git add FILE`、`git commit -m "..."`、`git push` | 在 `main` 上提交改动，推送到 GitHub 以触发发布 |

## 自测题 {#quiz}

```quiz
? 你的仓库是 `my-page`，你的用户名是 `alex`。项目网站的默认网址是什么？
- [ ] `https://github.com/alex/my-page`
- [x] `https://alex.github.io/my-page/`
- [ ] `https://my-page.github.io/alex/`
> 第一个地址是 GitHub 上的仓库。网站的地址是你的用户名加上 `.github.io`，后面再跟仓库名称。

? 你修改了 `index.html` 并在 `main` 上提交，但在 GitHub 的 `main` 上找不到该提交。下列哪种情况可以解释这个现象？
- [ ] GitHub Pages 每天只更新一次
- [x] 你还没有推送这个提交
- [ ] 你必须先关闭 Pages，再重新开启
> 检查 `git status` 和 `git push` 的输出。Pages 用 GitHub 上的版本构建网站。即使已经成功推送，构建也需要时间。

? 这个项目的网站首页由哪个文件提供？
- [x] `index.html`
- [ ] `README.md`
- [ ] `style.css`
> `index.html` 位于本项目发布源的顶层，里面有指向 `style.css` 的链接。其他项目也可以用 `index.md` 或 `README.md` 作为入口文件。
```
