---
title: 安装与设置
lead: 注册或使用已有的 GitHub 账号。安装 VS Code 和 Git，打开终端，再选择你愿意公开的署名和邮箱地址。
minutes: 45
needs: 一台能运行这两款软件的 Windows、macOS 或 Linux 电脑，以及网络连接
goals:
  - 注册免费的 GitHub 账号，或检查已有账号
  - 安装 VS Code 和 Git
  - 在 VS Code 中打开终端，输入你的第一条命令
  - 告诉 Git 你的名字和邮箱，并设置三个有用的默认选项
---

## 你要安装什么 {#what}

本系列用到三样免费的工具。装好 Git 后，本机的 Git 命令可以离线运行。本系列还会在保存第一条历史记录之前，用 GitHub 账号选定一个可以公开的提交邮箱。如果已有账号，在不同电脑上都用这一个就行。

| 什么 | 它是什么 | 为什么需要它 |
|---|---|---|
| 一个 **GitHub 账号** | 你在 github.com 网站上的登录身份 | 用来把你的项目保存在网上，并分享出去 |
| **VS Code** | 微软出品的一个文本编辑器 | 用来编写文件，并在它内置的终端（terminal）里输入命令 |
| **Git** | 一个在你电脑上运行的程序 | 用来给你的工作拍快照（snapshot） |

下载前先查看 [VS Code 系统要求](https://code.visualstudio.com/docs/supporting/requirements)。如果用单位或学校的电脑，请先了解安装软件和使用个人账号的规定。练习时应使用允许你更改个人设置的电脑和用户账号。

::: note
Git 也能搭配其他编辑器使用。本系列选用 VS Code，是因为它把编辑器和终端放在同一个窗口里。请按下面的步骤安装桌面版。
:::

## 第 1 步：注册 GitHub 账号 {#account}

如果已经有账号，请登录并确认用户名（username）。否则按下面的步骤注册。

::: where browser
1. 打开 [GitHub](https://github.com/)，选择 **Sign up**（注册）。
2. 按提示注册个人账号。如果用邮箱注册，请输入邮箱地址、密码和**用户名**，并按 GitHub 的提示验证邮箱。
3. 如果 GitHub 让你选择套餐，选 **Free**（免费）。
:::

用户名是公开的。它会出现在个人主页地址 `github.com/your-username` 中，到第 8 课还会出现在网页地址 `your-username.github.io/my-page/` 中。选一个你愿意公开的名字，别把出生日期等私人信息写进去。

::: keyidea
本系列网址和命令中的 **`your-username`** 代表你的 GitHub 用户名。请把它换成自己的用户名。到了第 5 步，你会直接复制 GitHub 提供的完整邮箱地址。
:::

::: trouble
**没有收到 GitHub 的邮件。**看看垃圾邮件文件夹。如果那里也没有，就让 GitHub 重新发送一次，或者换一个邮箱地址试试。

**出现“This email can't be used”（此邮箱无法使用）或“We couldn't create your account”（无法创建账号）。**请确认自己能验证这个邮箱，且没有用它注册过账号。可以换个浏览器再试，或查看 [GitHub 的注册帮助](https://docs.github.com/en/get-started/start-your-journey/creating-an-account-on-github)。
:::

## 第 2 步：安装 VS Code {#vscode}

:::: tabs
::: tab Windows
1. 打开 [code.visualstudio.com](https://code.visualstudio.com/)，点击 Windows 版的下载按钮。
2. 打开下载好的安装程序。如果出现 **Select Additional Tasks**（选择附加任务）这一页，请勾选 **Add to PATH (requires shell restart)**（添加到 PATH，需重启命令行）并保持选中。这样，新打开的终端才能找到后面要用的 `code` 命令。
3. 安装完成后，打开 VS Code。
:::
::: tab macOS
1. 打开 [code.visualstudio.com](https://code.visualstudio.com/)，点击 macOS 版的下载按钮。
2. 在访达（Finder）中打开 **Downloads**（下载），双击刚下载的 `.dmg` 文件。把 **Visual Studio Code** 拖到 **Applications**（应用程序）中。如果下载的是 `.zip` 文件，先解压，再把应用拖过去。从 **Applications** 打开它。
3. 接下来要让 Git 能调用 `code` 命令。按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>，输入 `shell command`，选择 **Shell Command: Install 'code' and optionally 'copilot' commands in PATH**（在 PATH 中安装“code”命令，可选装“copilot”命令）。如果询问是否安装 Copilot CLI，选 **No**（否），只安装 `code`。有些版本里，这条命令叫 **Shell Command: Install 'code' command in PATH**（在 PATH 中安装“code”命令）。重新启动已打开的终端。参见 [VS Code 的 macOS 安装说明](https://code.visualstudio.com/docs/setup/mac)。
:::
::: tab Linux
1. 打开 [code.visualstudio.com](https://code.visualstudio.com/)，下载 `.deb` 文件（Ubuntu、Debian）或 `.rpm` 文件（Fedora）。
2. 用软件中心打开下载好的文件并安装。如果在 Fedora 上安装失败，请参阅 [VS Code 的 Linux 安装说明](https://code.visualstudio.com/docs/setup/linux)。下面的命令只适用于 Ubuntu 或 Debian。先在文件管理器中确认下载文件夹里只有一个文件符合 `code_*.deb`，而且它正是刚才下载的安装包。`*` 可以匹配任意一串字符。如果有多个匹配项，请改用安装包的完整文件名。打开终端（在 Ubuntu 上按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>），输入第一条命令，不输入 `$`，然后按 <kbd>Enter</kbd>。只有第一条命令成功进入下载文件夹后，才运行第二条。

   ```terminal norun
   $ cd ~/Downloads
   $ sudo apt install ./code_*.deb
   ```

   如果下载文件夹的名称不同，第一条命令里也要换成实际名称。例如，中文系统中可以用 `cd ~/下载`。系统提示时再输入密码，具体见第 3 步。
3. 从应用程序菜单中打开 VS Code。
:::
::::

::: where vscode
1. 如果出现 **Welcome**（欢迎）标签页，点击标签上的 × 关闭它。如果提示安装中文语言包，可以先不装，这样界面上的英文与课程里写的一致。
2. 打开 **File**（文件）菜单。如果 **Auto Save**（自动保存）旁边没有勾，就点击一次。通常，给文件取好名字后，暂停输入片刻，VS Code 就会自动保存。Git 看到的是磁盘上已保存的版本。自动保存本身不会生成 Git 快照。
:::

::: tip
如果某个文件的标签上显示的是一个圆点（●）而不是 ×，说明这个文件还没保存。按 <kbd>Ctrl</kbd>+<kbd>S</kbd>（Mac 上按 <kbd>Cmd</kbd>+<kbd>S</kbd>）保存它。
:::

## 第 3 步：安装 Git {#install-git}

:::: tabs
::: tab Windows
1. 打开 [git-scm.com/install/windows](https://git-scm.com/install/windows)。使用 x64 电脑请选择 **Click here to download**（点击这里下载）。使用基于 Arm 的 Windows 电脑请选择 **Git for Windows/ARM64 Setup**（适用于 Arm 的安装程序）。
2. 打开刚下载的安装程序。如果 Windows 询问是否允许安装 Git，先核对安装程序，再选择 **Yes**（是）。点击 **Next**（下一步）接受默认设置。若出现下面两页，就按以下说明选择。
   - 在 **Choosing the default editor used by Git**（选择 Git 使用的默认编辑器）这一页，打开下拉列表，选择 **Use Visual Studio Code as Git's default editor**（使用 Visual Studio Code 作为 Git 的默认编辑器）。
   - 在 **Adjusting the name of the initial branch in new repositories**（调整新仓库中初始分支的名称）这一页，选择 **Override the default branch name for new repositories**（为新仓库指定默认分支名），确认下面的输入框中填的是 `main`。
3. 点击 **Install**（安装），然后点击 **Finish**（完成）。

Git for Windows 还会安装 **Git Bash**，用它就能运行本系列 macOS 和 Linux 示例中的命令。
:::
::: tab macOS
macOS 可以替你安装 Git，它包含在苹果的“命令行开发者工具”（command line developer tools）里。

1. 打开 **Terminal**（终端）应用：按 <kbd>Cmd</kbd>+<kbd>Space</kbd>，输入 `Terminal`，然后按 <kbd>Return</kbd>。
2. 输入下面这条命令（不要输入 `$`），然后按 <kbd>Return</kbd>：

   ```terminal norun
   $ xcode-select --install
   ```

3. 会弹出一个窗口，问你是否要安装这些工具。点击 **Install**（安装），同意许可协议，然后等到它提示软件已经安装好。这可能需要 10 分钟或更久。

如果消息说命令行工具已经安装，请到第 4 步检查 Git。如果是其他错误，请查看 [Git 的 macOS 安装说明](https://git-scm.com/install/mac)。
:::
::: tab Linux
打开一个终端：在 Ubuntu 上按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>；在其他系统上，从应用程序菜单中打开 **Terminal**（终端）。然后用系统的包管理器安装 Git。每条命令都不要输入 `$`，输入后按 <kbd>Enter</kbd>。在 Ubuntu 或 Debian 上：

```terminal norun
$ sudo apt update
$ sudo apt install git
```

在 Fedora 上：

```terminal norun
$ sudo dnf install git
```

确认安装前先核对软件包列表。系统提示时再输入密码。输入时屏幕上可能什么都不显示，也可能每输入一个字符就显示一个 `*`，这都正常。看到 `Do you want to continue? [Y/n]`（是否继续？），按 <kbd>Enter</kbd>。看到 `Is this ok [y/N]`（这样可以吗？），输入 `y` 再按 <kbd>Enter</kbd>。大写字母表示只按 <kbd>Enter</kbd> 时采用的默认答案。
:::
::::

## 第 4 步：在 VS Code 中打开终端 {#terminal}

你可以在**终端**窗口中输入文字，向电脑下达指令。每条指令叫作一条**命令**（command）。按 <kbd>Enter</kbd>（Mac 上按 <kbd>Return</kbd>）运行命令。有的命令会显示结果，有的执行完就让你继续输入下一条。

::: where vscode
1. 如果安装期间 VS Code 一直开着，请彻底退出后重新打开。在 Mac 上按 <kbd>Cmd</kbd>+<kbd>Q</kbd> 退出。如果 VS Code 重新打开了陌生项目，请选择 **File** > **New Window**（新建窗口），在空窗口里操作。
2. 选择 **Terminal**（终端）> **New Terminal**（新建终端）。带光标的面板通常会出现在窗口底部。
:::

:::: tabs
::: tab Windows
Windows 上的默认终端通常是 PowerShell。本系列选用 Git Bash，这样你就能运行后面课程中的文件夹和文件操作命令。

1. 按 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>，输入 `default profile`，选择 **Terminal: Select Default Profile**（终端：选择默认配置文件）。
2. 选择 **Git Bash**。
3. 新的默认设置对新建的终端生效。选择 **Terminal** > **New Terminal**，确认新终端用的是 **Git Bash**。若找不到这个选项，请确认已安装 Git for Windows，然后退出并重启 VS Code，再试一次。

新终端会显示类似下面的内容，只是换成了你自己的用户名和电脑名：

```terminal norun
you@LAPTOP MINGW64 ~
$
```
:::
::: tab macOS
终端会显示类似下面的内容，只是换成了你自己的用户名和电脑名：

```terminal norun
you@MacBook ~ %
```

macOS 上常见的提示符以 `%` 结尾，它和示例中的 `$` 作用相同。
:::
::: tab Linux
终端会显示类似下面的内容，只是换成了你自己的用户名和电脑名：

```terminal norun
you@laptop:~$
```
:::
::::

光标前面的文字叫作**提示符**（prompt）。提示符重新出现时，通常表示终端已经准备好接收命令了。本系列用 `$` 代表提示符。

在 VS Code 的终端中输入 `git --version`，然后按 <kbd>Enter</kbd>。记得省去 `$`。

```terminal
$ git --version
git version 2.56.0
```

示例中显示的是一个具体版本。本系列请使用 [Git 2.28](https://github.blog/open-source/git/highlights-from-git-2-28/) 或更高版本，以便在第 6 步设置初始分支名。Git for Windows 通常在版本号后面加上 `.windows` 和一个数字。苹果提供的版本可能带有 `(Apple Git-...)`。如果版本低于 2.28，请先查看[问题排查页](troubleshooting_ZH.html#old-git)。

再试一下 `code --version`，应该能看到 VS Code 的版本号和另外几行信息。如果找不到命令，请回到第 2 步检查设置，再新建一个终端。后面 Git 会用 `code` 打开编辑器，所以现在就要确认这条命令能用。

::: tip
如果框上有**复制**按钮，它会复制命令，省去提示符。粘贴之前先读一遍，尤其是有多条命令时。在 VS Code 的终端中，Windows 用 <kbd>Ctrl</kbd>+<kbd>V</kbd> 粘贴，Linux 用 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>，Mac 用 <kbd>Cmd</kbd>+<kbd>V</kbd>。自己输入命令有助于记住它。
:::

::: trouble
**出现 `git: command not found`（找不到命令）或“The term 'git' is not recognized”（无法识别“git”）。**终端找不到 Git。请彻底退出 VS Code，再重新打开。Windows 用户还要确认新终端用的是 **Git Bash**。如果问题仍然存在，按第 3 步检查安装情况。

**出现 `>` 或 `dquote>` 提示符。**终端可能在等你输入结尾的引号 `"`。如果命令还没输完，按 <kbd>Ctrl</kbd>+<kbd>C</kbd>（Mac 上也用 <kbd>Ctrl</kbd>）取消这一行，再重新输入，记得把两边的引号都打出来。
:::

## 第 5 步：告诉 Git 你是谁 {#identity}

用 Git 保存一张快照，得到的记录叫作**提交**（commit）。记录中有署名和邮箱地址。选一个你愿意公开的名字，可以用昵称，也可以和 GitHub 用户名不同。这些信息用于给作品署名，不能用来登录。

本系列的练习项目会公开。任何查看历史的人都能看到每次提交的署名和邮箱地址。使用 GitHub 提供的 `noreply` 私密地址，可以避免把个人邮箱写进新提交。有**两处**需要设置。GitHub 网站上的设置用于网页端的修改，本机 Git 的设置用于从电脑提交的修改。两处设置都不会改写以前的提交。参见 [GitHub 的提交邮箱说明](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)。

::: where github
1. 点击右上角你的头像，然后点击 **Settings**（设置）。
2. 在侧边栏的 **Access**（访问）下点击 **Emails**（电子邮件）。
3. 勾选 **Keep my email addresses private**（不公开我的电子邮件地址）。原样复制这里显示的 `noreply` 地址。新账号的地址形如 `12345678+your-username@users.noreply.github.com`，老账号的格式可能不同。不要猜测数字或改动地址。
4. 还可以勾选 **Block command line pushes that expose my email**（阻止会泄露我邮箱地址的命令行推送），多做一道检查。首次提交前，仍要核对本机使用的地址。
:::

**更改已有设置前先检查。**`--global` 设置的是你在这台电脑上当前用户账号的默认值，同一账号下的其他项目也可能用到这些值。如果以前用过 Git，先用 `git config --global user.name` 和 `git config --global user.email` 查看原有设置。某项未设置时，通常没有输出。如果需要保留原有的默认署名和邮箱，请先跳过下面两条命令。第 3 课会教你如何只为练习项目设置这些信息。

如果是首次设置，请用你自己的署名和刚才复制的完整地址输入下面两条命令。这个框没有**复制**按钮。请保留英文直双引号。输入第二条命令时，先输入到开头的 `"`，粘贴地址，再输入结尾的 `"`，按 <kbd>Enter</kbd>。

```terminal nocopy
$ git config --global user.name "Your Name"
$ git config --global user.email "12345678+your-username@users.noreply.github.com"
```

这两条命令成功后通常没有输出。第 7 步会检查设置的值。

Git 会从多个地方读取[设置](https://git-scm.com/docs/git-config)。某个仓库（repository）自己的设置可以覆盖你为当前用户设置的默认值，而且只影响该仓库。例如，工作项目可能会使用另一个署名邮箱。

::: tip
打错了？按 <kbd>Enter</kbd> 之前，可以用 <kbd>←</kbd> 和 <kbd>→</kbd> 键移动光标，修改命令。如果已经运行了命令，就用正确的值再运行一次，提交前核对结果。
:::

## 第 6 步：三个有用的默认设置 {#defaults}

后面的课程会用到下面三项默认设置。当前用户账号下的其他项目如果没有自己的设置，也会受影响。如果以前用过 Git，请先按第 7 步查看设置列表，记下已有的值，再决定要改哪些。

```terminal
$ git config --global init.defaultBranch main
$ git config --global core.editor "code --wait"
$ git config --global pull.rebase false
```

它们的作用：

- **`init.defaultBranch main`** 让 `git init` 给新仓库的第一个分支（branch）取名 `main`。已有分支不会改名。GitHub 上的项目也可能使用别的名字。
- **`core.editor "code --wait"`** 让 Git 在需要你填写说明时打开 VS Code。`--wait` 会[让 Git 等待](https://code.visualstudio.com/docs/configure/command-line)，直到你关闭该文件的标签页。第 5 课会用到它。
- **`pull.rebase false`** 让 `git pull` 采用合并（merge）的方式整合改动。若两边都有新工作，Git 可以直接合并，无需逐个重新应用你的提交。其他设置仍可能阻止合并，例如 `pull.ff only`。具体步骤见第 9 课。

::: note
**Mac 用户可以再做一项设置。**访达可能会创建名为 `.DS_Store` 的隐藏文件。要让 Git 不再提示你添加这类新文件，可以使用默认的个人忽略文件。如果你已自定义忽略文件，继续使用原来的即可。否则，下面两条命令各运行一次就够了。

```terminal norun
$ mkdir -p ~/.config/git
$ echo .DS_Store >> ~/.config/git/ignore
```

第一条命令在需要时创建设置文件夹。第二条向默认的[忽略文件](https://git-scm.com/docs/gitignore)追加一行。自定义的 `core.excludesFile` 或 `XDG_CONFIG_HOME` 可能会改变这个文件的位置。忽略规则不会删除历史记录，也不会让 Git 停止跟踪已经纳入管理的文件。
:::

## 第 7 步：检查你的设置 {#check}

列出当前用户账号的 Git 全局设置。输出可能包含私人信息，请在自己的屏幕上查看，不要公开粘贴或分享截图。

```terminal
$ git config --global --list
user.name=Your Name
user.email=12345678+your-username@users.noreply.github.com
init.defaultbranch=main
core.editor=code --wait
pull.rebase=false
```

按名称找出 `user.name` 和 `user.email`，它们的顺序可能不同。如果在第 5 步设置了这两项，请检查署名，再对照 GitHub 核对完整的 `noreply` 地址。若仍有示例中的 `Your Name` 或 `your-username`，请用自己的信息重做第 5 步。如果特意保留了工作用的署名和邮箱，就让它们保持原样，在第 3 课中单独设置练习项目。

再找出第 6 步中的三项默认设置。Git 可能会把 `defaultbranch` 显示成小写。如果列表占满了终端，出现 `(END)`，按 `q` 就能回到提示符。

::: note
如果你电脑的系统语言不是英语，比如是中文，Git 可能会用这种语言显示它的部分消息。它们和本系列中显示的英文消息意思相同。
:::

::: trouble
**我看到了额外的行。**以前的设置或其他程序可能会添加 `filter.lfs...` 或 `credential...` 等条目。先别动不熟悉的条目。如果同一项有两个不同的值，提交前要检查项目实际采用的值。

**出现 `fatal: unable to read config file '.../.gitconfig': No such file or directory`（无法读取配置文件：没有那个文件或目录），或者少了某一行。**可能还没有全局配置文件。先弄清哪些设置需要全局生效，再从第 5 步和第 6 步中找出对应的命令，重新运行后检查列表。
:::

## 小结 {#summary}

- **GitHub** 在线托管项目，**Git** 在本机运行，**VS Code** 把编辑器和终端放在同一个窗口里。
- **终端**接收你输入的**命令**。**提示符**表示它已经准备好了。在本系列中，`$` 代表提示符：不要输入它。
- **Auto Save** 把修改保存到磁盘上。用 Git 拍快照还需要另一步。
- `git config --global` 设置当前用户账号的默认值，单个项目可以覆盖这些值。
- 提交前请核对你愿意公开的署名和 `noreply` 地址。

| 命令 | 作用 |
|---|---|
| `git --version` | 显示安装的是哪个版本的 Git |
| `git config --global user.name "..."` | 设置今后提交时的默认署名 |
| `git config --global user.email "..."` | 设置今后提交时的默认邮箱 |
| `git config --global --list` | 列出你的全局设置 |

## 自测题 {#quiz}

```quiz
? 在本系列中，命令开头的 `$` 是什么意思？
- [ ] 它是命令的一部分，必须输入
- [x] 它代表提示符，只需要输入后面的文字。
- [ ] 它表示这条命令需要管理员权限
> `$` 代表终端的提示符。输入它后面的文字，然后按 Enter。

? 运行 `git config --global user.email "..."` 后，提示符重新出现，没有其他消息。这通常说明什么？
- [ ] 命令悄悄地失败了
- [x] 成功时通常没有输出。再读出设置值核对即可。
- [ ] Git 在等你再按一次 Enter
> 用 `git config --global user.email` 核对。即使邮箱地址打错了，命令也可能成功执行。

? 为什么要用 `...@users.noreply.github.com` 这个地址，而不用你自己的邮箱？
- [ ] GitHub 不接受其他地址
- [ ] Git 只接受 GitHub 的地址
- [x] 公开的提交会显示邮箱地址。使用 GitHub 提供的地址，就不会在这个字段里留下个人邮箱。
> GitHub 可以通过 `noreply` 地址把提交与你的账号关联起来。以后更改设置，也不会从已有提交里移除个人邮箱。
```
