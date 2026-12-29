---
title: Install and set up
lead: Create or reuse a GitHub account. Install VS Code and Git, open a terminal and choose the name and email people will see on your work.
minutes: 45
needs: An internet connection and a supported Windows, macOS or Linux computer
goals:
  - Set up a free GitHub account or check an existing one
  - Install VS Code and Git
  - Open a terminal inside VS Code and type your first command
  - Tell Git your name and email, and set three useful defaults
---

## What you will install {#what}

We use three free tools. The local Git commands work offline once installed. For this series,
we also use a GitHub account to choose a public commit address before we save any history.
If you already have an account, use the same one on each computer.

| What | What it is | Why you need it |
|---|---|---|
| A **GitHub account** | Your login on the website github.com | To keep your projects online and share them |
| **VS Code** | A text editor made by Microsoft | To write your files, and to type commands in its built-in terminal |
| **Git** | A program that runs on your computer | To take the snapshots of your work |

Check the [VS Code system requirements](https://code.visualstudio.com/docs/supporting/requirements)
before downloading. At work or university, check the rules for installing software and using
personal accounts. Use a computer and a login where you can safely change your own settings.

::: note
Git also works with other editors. We use VS Code because it puts the editor and the terminal
in one window. The steps below use the desktop app.
:::

## Step 1: Create a GitHub account {#account}

If you already have an account, sign in and confirm your username. Otherwise follow these steps.

::: where browser
1. Open [GitHub](https://github.com/) and choose **Sign up**.
2. Follow the prompts to create a personal account. If you sign up by email, enter your email,
   a password and a **username**. Follow GitHub’s email verification instructions.
3. If GitHub asks you to choose a plan, choose **Free**.
:::

Your username is public. It appears in your profile address `github.com/your-username` and,
in Lesson 8, in `your-username.github.io/my-page/`. Choose a name you are happy to share.
Keep private details such as your birth date out of it.

::: keyidea
In web addresses and commands, **`your-username`** stands for your GitHub username. Replace it
with your own. In Step 5 you will copy a complete email address supplied by GitHub.
:::

::: trouble
**I did not get GitHub's email.** Look in your spam folder. If it is not there, ask GitHub to send
it again, or try another email address.

**“This email can't be used” or “We couldn't create your account”.** Check that the address is
one you can verify and that you have not already used it for an account. Try another browser
or follow [GitHub’s sign-up help](https://docs.github.com/en/get-started/start-your-journey/creating-an-account-on-github).
:::

## Step 2: Install VS Code {#vscode}

:::: tabs
::: tab Windows
1. Go to [code.visualstudio.com](https://code.visualstudio.com/) and click the download button
   for Windows.
2. Open the downloaded installer. If the **Select Additional Tasks** page appears, leave
   **Add to PATH (requires shell restart)** ticked. This lets a new terminal find the `code`
   command you will use later.
3. When the installer finishes, open VS Code.
:::
::: tab macOS
1. Go to [code.visualstudio.com](https://code.visualstudio.com/) and click the download button
   for macOS.
2. In Finder, open **Downloads** and double-click the downloaded `.dmg` file. Drag
   **Visual Studio Code** to **Applications**. If you received a `.zip` instead, unpack it first,
   then drag the app there. Open it from **Applications**.
3. Make the `code` command available to Git. Press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>
   and type `shell command`. Choose **Shell Command: Install 'code' and optionally 'copilot' commands in PATH**.
   If asked about installing Copilot CLI, choose **No** to install just `code`. Some versions
   label the command **Shell Command: Install 'code' command in PATH**. Restart any open terminals.
   See [VS Code’s macOS instructions](https://code.visualstudio.com/docs/setup/mac).
:::
::: tab Linux
1. Go to [code.visualstudio.com](https://code.visualstudio.com/) and download the `.deb` file
   (Ubuntu, Debian) or the `.rpm` file (Fedora).
2. Open the downloaded file in your software centre and install it. If that fails on Fedora,
   follow the [VS Code Linux instructions](https://code.visualstudio.com/docs/setup/linux).
   The commands below are for Ubuntu or Debian only. In your file manager, first check that
   the download folder holds exactly one file matching `code_*.deb` and that it is the package
   you just downloaded. The `*` matches any sequence of characters. If several match, use the
   exact filename instead. Open a terminal (<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd> on Ubuntu)
   and type the first command without the `$`. Press <kbd>Enter</kbd>. Run the second only if
   the first successfully opened the download folder.

   ```terminal norun
   $ cd ~/Downloads
   $ sudo apt install ./code_*.deb
   ```

   If your system uses another folder name, substitute it in the first command. For example, on
   a Chinese-language system you might use `cd ~/下载`. Enter your password when prompted, as
   described in Step 3.
3. Open VS Code from your applications menu.
:::
::::

::: where vscode
1. If the **Welcome** tab opens, close it with the × on the tab.
2. Open the **File** menu. If **Auto Save** has no tick beside it, click it once. With the
   usual settings, VS Code now saves a named file after a short pause in typing. Git sees
   the version saved on disk. Auto Save alone does not take a Git snapshot.
:::

::: tip
If a file's tab ever shows a dot (●) instead of an ×, the file is not saved. Press
<kbd>Ctrl</kbd>+<kbd>S</kbd> (<kbd>Cmd</kbd>+<kbd>S</kbd> on a Mac) to save it.
:::

## Step 3: Install Git {#install-git}

:::: tabs
::: tab Windows
1. Go to [git-scm.com/install/windows](https://git-scm.com/install/windows). Choose
   **Click here to download** for x64, or **Git for Windows/ARM64 Setup** for Windows on Arm.
2. Open the installer you just downloaded. If Windows asks for permission to install Git,
   check that you recognise the installer before choosing **Yes**. Use **Next** to accept the
   defaults, with the following choices if those pages appear.
   - On **Choosing the default editor used by Git**, open the drop-down list and choose **Use
     Visual Studio Code as Git's default editor**.
   - On **Adjusting the name of the initial branch in new repositories**, choose **Override the
     default branch name for new repositories** and check that the box says `main`.
3. Click **Install**, then **Finish**.

Git for Windows also installs **Git Bash**. It lets you use the same shell commands as the
macOS and Linux examples in this series.
:::
::: tab macOS
macOS can install Git for you, as part of Apple's "command line developer tools".

1. Open the **Terminal** app: press <kbd>Cmd</kbd>+<kbd>Space</kbd>, type `Terminal` and press
   <kbd>Return</kbd>.
2. Type this command, without the `$`, and press <kbd>Return</kbd>:

   ```terminal norun
   $ xcode-select --install
   ```

3. A window asks whether you want to install the tools. Click **Install**, agree to the licence,
   and wait until it says the software was installed. It can take 10 minutes or more.

If the message says the tools are already installed, go to Step 4 to check Git. For any other
error, see [Git’s macOS installation page](https://git-scm.com/install/mac).
:::
::: tab Linux
Open a terminal: on Ubuntu, press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>; on other systems,
open **Terminal** from your applications menu. Then use your system's package manager. Type each
command without the `$` and press <kbd>Enter</kbd>. On Ubuntu or Debian:

```terminal norun
$ sudo apt update
$ sudo apt install git
```

On Fedora:

```terminal norun
$ sudo dnf install git
```

Check the package list before confirming. Type your password if asked. It is normal for no
characters to appear, or for each one to appear as a `*`. For `Do you want to continue? [Y/n]`,
press <kbd>Enter</kbd>. For `Is this ok [y/N]`, type `y` and press <kbd>Enter</kbd>. The capital
letter shows which answer you get by pressing <kbd>Enter</kbd> alone.
:::
::::

## Step 4: Open a terminal in VS Code {#terminal}

A **terminal** is a window where you give the computer instructions by typing them. Each
instruction is a **command**. Press <kbd>Enter</kbd> (<kbd>Return</kbd> on a Mac) to run it.
Some commands print an answer. Others simply finish and let you type the next command.

::: where vscode
1. If VS Code was open during installation, quit it completely and reopen it. On a Mac, use
   <kbd>Cmd</kbd>+<kbd>Q</kbd> to quit. If VS Code reopened an unfamiliar project, choose
   **File** > **New Window** to work in an empty window.
2. Choose **Terminal** > **New Terminal**. A panel with a cursor usually opens at the bottom.
:::

:::: tabs
::: tab Windows
On Windows the default is usually PowerShell. Choose Git Bash for this series so you can use
the folder and file commands shown in later lessons.

1. Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>, type `default profile` and choose
   **Terminal: Select Default Profile**.
2. Choose **Git Bash**.
3. The new default applies to new terminals. Choose **Terminal** > **New Terminal**. Check
   that the new terminal’s profile is **Git Bash**. If it is missing, quit and restart VS Code
   after installing Git for Windows, then repeat these steps.

The new terminal shows something like this, with your own name and computer:

```terminal norun
you@LAPTOP MINGW64 ~
$
```
:::
::: tab macOS
The terminal shows something like this, with your own name and computer:

```terminal norun
you@MacBook ~ %
```

The usual macOS prompt ends in `%`. Treat it like the `$` in the examples.
:::
::: tab Linux
The terminal shows something like this, with your own name and computer:

```terminal norun
you@laptop:~$
```
:::
::::

The text before the cursor is the **prompt**. A fresh prompt usually means the terminal is ready
for a command. In the lessons we use `$` to represent the prompt.

In VS Code’s terminal, type `git --version` and press <kbd>Enter</kbd>. Leave out the `$`.

```terminal
$ git --version
git version 2.56.0
```

The example shows one Git version. For this series use [Git 2.28](https://github.blog/open-source/git/highlights-from-git-2-28/) or later so you can set the
initial branch name in Step 6. Git for Windows often adds `.windows` and a number. Apple’s
version may add `(Apple Git-...)`. If yours is older than 2.28, see the
[troubleshooting page](troubleshooting_EN.html#old-git) before continuing.

Also try `code --version`. You should see a VS Code version number and a few more lines. If
the command cannot be found, revisit Step 2 and open a fresh terminal. This check matters
because Git will use `code` to open an editor later.

::: tip
Where a **Copy** button appears, it copies the commands without the prompt. Read them before
pasting, especially if there is more than one. In VS Code’s terminal use <kbd>Ctrl</kbd>+<kbd>V</kbd>
on Windows, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd> on Linux and <kbd>Cmd</kbd>+<kbd>V</kbd>
on a Mac. Typing a command yourself can help you remember it.
:::

::: trouble
**`git: command not found`, or “The term 'git' is not recognized”.** The terminal cannot
find Git. Quit VS Code completely and reopen it. On Windows check that the new terminal
uses **Git Bash**. If the problem continues, check the installation in Step 3.

**I see a `>` prompt or `dquote>`.** The terminal may be waiting for a closing quote `"`.
For an unfinished command, press <kbd>Ctrl</kbd>+<kbd>C</kbd> (also <kbd>Ctrl</kbd> on a Mac)
to cancel the line. Type it again with both quotes.
:::

## Step 5: Tell Git who you are {#identity}

When you save a snapshot in Git, the record is called a **commit**. It includes a name and an
email address. Choose a name you are comfortable publishing. It can be a nickname and can differ
from your GitHub username. These details identify your work. They do not sign you in.

The practice project will be public. Anyone reading its history can see the name and address in
each commit. Use GitHub’s `noreply` address to keep your personal email out of new commits. You
need to set this up in **two places**, on GitHub for edits through the website and in Git for
commits from your computer. Changing either setting leaves earlier commits unchanged. See
[GitHub’s guide to commit email addresses](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address).

::: where github
1. Click your profile picture in the upper-right corner, then **Settings**.
2. In the sidebar, under **Access**, click **Emails**.
3. Tick **Keep my email addresses private**. Copy the exact `noreply` address shown there.
   For a new account it looks like `12345678+your-username@users.noreply.github.com`. Older
   accounts may have a different format. Do not guess the number or change the address.
4. For an extra check, you can also tick **Block command line pushes that expose my email**.
   Still check the address on your computer before making your first commit.
:::

**Check before changing an existing setup.** `--global` sets defaults for your own user account
on this computer. Other projects under that account may use them too. If you already use Git,
read your current values with `git config --global user.name` and `git config --global user.email`.
An unset value usually produces no output. To keep your current identity defaults, skip the next
two commands here. Lesson 3 shows how to set the identity in the practice project alone.

For a new setup, type the two commands below with your own name and the exact address you
copied. There is no **Copy** button on this box. Keep the straight double quotes. For the
second command, type up to and including the opening `"`, paste the address, type the closing
`"` and press <kbd>Enter</kbd>.

```terminal nocopy
$ git config --global user.name "Your Name"
$ git config --global user.email "12345678+your-username@users.noreply.github.com"
```

These commands usually print nothing on success. You will check the values in Step 7.

Git looks for [settings](https://git-scm.com/docs/git-config) at several levels. A setting in
one repository can override your global default in that repository. For example, a project
at work may use a different author address.

::: tip
Made a typo? Before pressing <kbd>Enter</kbd>, use the <kbd>←</kbd> and <kbd>→</kbd> keys to
edit the command. If you have already run it, type the same command with the correct value,
then check the result before committing.
:::

## Step 6: Three useful defaults {#defaults}

The lessons use these three defaults. They also apply to other projects under this user account
unless overridden. If you already use Git, check the list in Step 7 first and take note of any
existing values before deciding which to change.

```terminal
$ git config --global init.defaultBranch main
$ git config --global core.editor "code --wait"
$ git config --global pull.rebase false
```

What they do:

- **`init.defaultBranch main`** asks `git init` to use `main` for the first branch in a new
  repository. Existing branches keep their names. A project on GitHub may use a different name.
- **`core.editor "code --wait"`** opens VS Code when Git needs a message. The `--wait` option
  [keeps Git waiting](https://code.visualstudio.com/docs/configure/command-line) until you close the file’s tab. You will see this in Lesson 5.
- **`pull.rebase false`** selects the merge method for `git pull`. If both sides have new work,
  this lets Git combine it without replaying your commits. Other settings, such as
  `pull.ff only`, can still prevent that merge. Lesson 9 explains the steps.

::: note
**On a Mac, one optional setting.** Finder can create hidden `.DS_Store` files. To keep new ones
out of Git’s list of files to add, you can use the default personal ignore file. If you already
have a custom ignore file, keep using it. Otherwise, run these two commands once.

```terminal norun
$ mkdir -p ~/.config/git
$ echo .DS_Store >> ~/.config/git/ignore
```

The first makes the settings folder if needed. The second appends a line to the default
[ignore file](https://git-scm.com/docs/gitignore). A custom `core.excludesFile` or
`XDG_CONFIG_HOME` can change that location. These rules do not affect tracked files or change
earlier commits.
:::

## Step 7: Check your settings {#check}

List your user account’s global Git settings. Read them on your own screen. The output can
include private information, so avoid posting it or sharing a screenshot.

```terminal
$ git config --global --list
user.name=Your Name
user.email=12345678+your-username@users.noreply.github.com
init.defaultbranch=main
core.editor=code --wait
pull.rebase=false
```

Find `user.name` and `user.email` by name. The order can vary. If you set them in Step 5,
check your chosen name and compare the full `noreply` address with the one shown on GitHub. If you see the sample
values `Your Name` or `your-username`, repeat Step 5 with your own details. If you kept your
work identity, leave it in place and use the project settings in Lesson 3.

Look for the three defaults from Step 6. Git may show `defaultbranch` in lower case. If the
list fills the terminal and you see `(END)`, press `q` to return to the prompt.

::: note
If your computer's language is not English, Git may print some of its messages in your language.
They mean the same as the English ones shown in this series.
:::

::: trouble
**I see extra lines.** Earlier setup or other programs can add settings such as `filter.lfs...`
or `credential...`. Leave unfamiliar entries in place. If the same setting appears twice with
different values, check which value your project uses before committing.

**`fatal: unable to read config file '.../.gitconfig': No such file or directory`, or a line is
missing.** You may have no global file yet. Check which settings you intended to make globally.
Repeat just those commands from Steps 5 and 6 and check the list again.
:::

## What you learned {#summary}

- **GitHub** hosts projects online. **Git** runs on your computer. **VS Code** gives you an
  editor and a terminal in the same window.
- A **terminal** takes typed **commands**. The **prompt** shows it is ready. In this series `$`
  stands for the prompt: do not type it.
- **Auto Save** saves edits to disk. A Git snapshot takes another step.
- `git config --global` sets defaults for your user account. A project can override them.
- Check your public name and `noreply` address before making a commit.

| Command | What it does |
|---|---|
| `git --version` | Shows which version of Git is installed |
| `git config --global user.name "..."` | Sets your default name for future commits |
| `git config --global user.email "..."` | Sets your default email for future commits |
| `git config --global --list` | Lists your global settings |

## Check yourself {#quiz}

```quiz
? What does the `$` at the start of a command in this series mean?
- [ ] It is part of the command and must be typed
- [x] It represents the prompt. Type only the text after it.
- [ ] It means the command needs administrator rights
> The `$` stands for your terminal's prompt. Type the text after it, then press Enter.

? After `git config --global user.email "..."`, the prompt returns with no message. What does that usually mean?
- [ ] The command failed silently
- [x] This is normal on success. Read back the setting to check it.
- [ ] Git is waiting for you to press Enter again
> Check `git config --global user.email`. A command can succeed even if you mistyped the address.

? Why use the `...@users.noreply.github.com` address instead of your own email?
- [ ] GitHub refuses other addresses
- [ ] Git only accepts GitHub addresses
- [x] Public commits show an address. Using the GitHub address keeps your personal email out of that field.
> GitHub can associate the commit with your account using its `noreply` address. A later setting change cannot remove a personal email from earlier commits.
```
