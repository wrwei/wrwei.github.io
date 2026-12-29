---
title: Your first repository
lead: Make a folder for your project, turn it into a Git repository, write a small web page and save your first snapshot of it.
minutes: 40
needs: Lesson 2 (Git and VS Code installed, your public name and GitHub noreply address ready)
goals:
  - Open a project folder in VS Code and find your way in the terminal
  - Turn the folder into a Git repository with `git init`
  - See what Git notices with `git status`
  - Save a snapshot with `git add` and `git commit`
  - Read your history with `git log`
---

## Make a folder for your project {#folder}

Your project is a small personal web page. Give it a new folder called `my-page`. If a folder
with that name already exists, check its contents. Leave an unrelated project alone. You can
create an empty `my-page` folder in a different location and use that path throughout the lessons.

::: where vscode
1. Open the **File** menu and click **Open Folder...**.
2. In the window that appears, go to your home folder. This is where your computer normally
   keeps your personal files.
   - Windows: click in the address bar at the top of the window, type `%USERPROFILE%` and press
     <kbd>Enter</kbd>.
   - macOS: press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>.
   - Linux: click **Home** in the list on the left.
3. Choose **New folder** (on a Mac, **New Folder**), type `my-page` and confirm. On Linux, look
   for a folder icon with a plus sign. You can also create the folder in your file manager.
4. Select `my-page` and click **Open** (on Windows, **Select Folder**).
5. VS Code may ask “Do you trust the authors of the files in this folder?” For the empty
   folder you created, click **Yes, I trust the authors**. Leave any option to trust the whole
   parent folder unticked. If you see unfamiliar files, check what you opened before
   [trusting the folder](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust).
6. Open a terminal: **Terminal** > **New Terminal**.
:::

<!-- replay:
mkdir -p ~/my-page
@cd ~/my-page
-->

A new terminal normally starts in the project folder. Check with `pwd`, short for “print working
directory”.

```terminal
$ pwd
/Users/you/my-page
```

The answer is the path to your folder. In Git Bash on Windows it might look like
`/c/Users/you/my-page`, and on Linux like `/home/you/my-page`. If it points elsewhere, check
the folder you opened and choose **Terminal** > **New Terminal** again.

Now type `ls` ("list") to see what is in the folder:

```terminal
$ ls
```

There is no output in this example. By default `ls` skips names starting with a dot, so hidden
files may still be present.

::: tip
Before creating files, run `pwd` to check the path and `ls` to recognise the contents. If you
expected an empty folder and see someone else’s files, stop and open the correct folder.
:::

## Turn the folder into a repository {#init}

So far `my-page` is an ordinary folder. Ask Git what it thinks of it:

```terminal
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

This is the expected message for this new folder. Git found no repository here or in the
folders above it. If `git status` shows a branch or lists files instead, pause. You may already
be inside a repository. Check [which folder Git is using](troubleshooting_EN.html#starting)
before you continue.

If you saw the message above, use `pwd` to check that you are in the `my-page` folder you
just created. Only then type:

```terminal
$ git init
Initialized empty Git repository in /Users/you/my-page/.git/
```

Git for Windows may display the same location as `C:/Users/you/my-page/.git/`. The final `.git`
is inside the folder you chose.

`git init` ("initialise") turns the folder into a **repository**: a folder whose history Git
keeps. You only do this once per project.

Git keeps that history in a hidden folder called `.git`, inside your project. `ls -a` lists
hidden files too:

```terminal
$ ls -a
.  ..  .git
```

`.` means “this folder” and `..` means “the folder above it”. Some terminals mark folder names
with `/`, giving `./  ../  .git/`. VS Code usually hides `.git` from its Explorer. Let Git look
after what is inside it.

::: pitfall
Keep `.git` in place, even if you started in the wrong folder. It can hold the only copy of
your local history. Copying just the visible files leaves those snapshots behind.
:::

Ask Git again:

```terminal
$ git status
On branch main

No commits yet

nothing to commit (create/copy files and use "git add" to track)
```

“On branch main” tells you the name of the current line of work, `main`. Lesson 5 explains
branches. “No commits yet” means this repository has no saved snapshot on that branch yet.
Git calls the record of a snapshot a **commit**.

If your new practice repository says `master` instead, see the
[branch name instructions](troubleshooting_EN.html#old-git). The setting from Lesson 2
affects newly created repositories. Changing it later leaves existing branches alone.

::: trouble
**`git init` says "Reinitialized existing Git repository".** A repository was already there.
If this is your new `my-page` folder and you simply repeated `git init`, you can continue. If
this surprises you, pause and check the paths as described below. Leave `.git` alone. It may
contain earlier work.

**The path in the `git init` message points outside `my-page`.** Stop before running `git add`
or `git commit`. Do not delete or move `.git`. Run `pwd` to see where you are, then
`git rev-parse --show-toplevel` to see which folder Git is managing. If it is your home
folder or any other unexpected folder, follow the
[troubleshooting steps](troubleshooting_EN.html#starting) before continuing.
:::

## Write your web page {#page}

Our web page is a plain text file called `index.html`. A browser reads its HTML and displays a
heading and a paragraph. For now you will view it on your own computer.

::: where vscode
1. In the file list on the left (the **Explorer**), hover over the `MY-PAGE` heading and click the
   **New File...** icon (a page with a plus sign). To show the file list, press
   <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> on a Mac).
2. Type `index.html` in lower case and press <kbd>Enter</kbd>. The file opens in the editor.
3. Click **Copy** on the file box below. Click in the empty file and paste with
   <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>Cmd</kbd>+<kbd>V</kbd> on a Mac). Press
   <kbd>Ctrl</kbd>+<kbd>S</kbd> (<kbd>Cmd</kbd>+<kbd>S</kbd> on a Mac) to save immediately.
:::

::: tip
Pasting the whole example helps keep the file in step with later lessons. If you type HTML,
VS Code may add closing tags such as `</p>` automatically. Check for duplicates.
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

You do not need to know HTML. The `<h1>` line creates the heading and the `<p>` line creates a
paragraph. Keep the sample text for now so you can compare your output with later lessons.

To preview the file, right-click `index.html` in the Explorer. Choose **Reveal in File Explorer**
(Windows), **Reveal in Finder** (macOS) or **Open Containing Folder** (Linux). Double-click
`index.html`. If it opens in an editor, open the file from your browser instead. You should
see “Hello, I'm learning Git!” and one paragraph. The page is still local.

## Ask Git what it sees {#status}

Click in the terminal panel at the bottom, so that what you type goes there and not into your
file. Then type:

```terminal
$ git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	index.html

nothing added to commit but untracked files present (use "git add" to track)
```

Git lists `index.html` under “Untracked files”. An **untracked** file exists in the folder,
but Git has no version of it prepared for the next snapshot. Notice the hint in brackets. When
in doubt, run `git status` and read both the headings and the filenames.

::: trouble
**On a Mac, `git status` also lists `.DS_Store`.** Finder can create this hidden file. Leave it
out of the snapshot. See [Lesson 2, Step 6](lesson_02_EN.html#defaults) for the optional
ignore setting. Run `git status` again to check. If you leave it untracked, it may still appear after you commit.
The next command adds only `index.html`.
:::

## Choose what goes into the snapshot: git add {#add}

Saving a snapshot takes two steps. First you choose what goes into it:

```terminal
$ git add index.html
```

A successful `git add` is usually silent. Check what it did.

```terminal
$ git status
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
	new file:   index.html
```

`index.html` now appears under “Changes to be committed”. Git has prepared the version you
saved on disk at the time you ran `git add`. The **staging area** (also called the index)
describes the next snapshot. Editing a file again leaves its staged version as it was until you
add the file again. See [how Git adds file contents](https://git-scm.com/docs/git-add).

::: analogy
Think of assembling a photo album. `git add` places a particular print on a page. Editing the
original picture later does not change the print. `git commit` saves the album as assembled.
:::

Suppose you fix a title in one file and start an unfinished draft in another. Add only the
file with the title fix. In the next commit, files Git already tracks keep their
previously committed versions unless you have staged changes to them. The new draft can wait.

::: trouble
**`fatal: pathspec 'index.html' did not match any files`.** Check the folder with `pwd` and the
spelling with `ls`. Compare with the name in the Explorer, including capitals and any extra
extension such as `.txt`. Save the file in the right folder, then try again.

**A warning mentions `LF` and `CRLF`.** Those are two ways to mark the end of a line. Check
`git status` to see whether the file was staged and read the
[explanation of the warning](troubleshooting_EN.html#crlf).
:::

## Take the snapshot: git commit {#commit}

Before your first commit, check that “Changes to be committed” contains only `index.html`.
Then check the name and address Git will record.

- If you kept a different global identity in Lesson 2, set this project’s identity here.
  Inside `my-page`, type `git config user.name "Your Name"` with your chosen public name,
  then `git config user.email "YOUR_NOREPLY_ADDRESS"` with the exact address from
  [Lesson 2, Step 5](lesson_02_EN.html#identity). Replace both placeholders. Leaving out
  `--global` makes these settings local to this repository.
- Run `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` in this folder. The first
  shows who wrote the work and the second who records the commit. Here both should show your
  chosen name and `noreply` address, followed by time information. If either looks wrong, stop
  and correct it before committing. See [Git’s identity checks](https://git-scm.com/docs/git-var).

Once the staged file and both identities look right, save the snapshot.

```terminal
$ git commit -m "Add my first web page"
[main (root-commit) c50e3a0] Add my first web page
 1 file changed, 11 insertions(+)
 create mode 100644 index.html
```

`git commit` saves the snapshot locally. The `-m` option supplies the message. Use a short
instruction such as “Add my first web page”. It helps someone scanning the history see the
purpose of this change. Nothing has been sent to GitHub.

What the answer means:

- `main` is the current branch. `root-commit` means this commit has no earlier commit as a
  parent. It starts this history.
- `c50e3a0` is a short form of this commit’s **hash**, an identifier Git calculates from the
  commit record. That record includes the snapshot it points to, the message, author and
  committer details, timestamps and any parent identifiers. Expect your own hash to differ.
- `1 file changed, 11 insertions(+)` means one new file containing eleven lines here.
- `create mode 100644 index.html` means Git recorded a new regular file without the executable bit.

Check the status once more:

```terminal
$ git status
On branch main
nothing to commit, working tree clean
```

The **working folder** is what Git calls the “working tree”. Here “working tree
clean” means `git status` reports no staged changes, no unstaged changes to tracked files and
no untracked files to show. Ignored files may still exist. An edit you have not saved in the
editor is also invisible to Git. A clean status tells you nothing about whether you have sent
your commits to GitHub.

::: trouble
**`Author identity unknown` and “Please tell me who you are”.** Git could not determine the
details it needed. Check the name and email as described above, then run `git status`. If the
correct file is still staged, retry the `git commit` command above. If the commit succeeded with the wrong address,
keep it local and see [how to correct the author](troubleshooting_EN.html#identity).

**I ran `git commit` without `-m` and VS Code opened `COMMIT_EDITMSG`.** Type your message on
the first line, save and close that tab. Check the terminal for the result. With the default
settings in this lesson, closing it with an empty message cancels the commit.

**`nothing added to commit`.** Git has no staged change to save. Check `git status`. If
`index.html` is the new file you meant to include, run `git add index.html`, check the status
again and then commit.
:::

## Read your history: git log {#log}

```terminal
$ git log
commit c50e3a0c6ce098bd6f6ca0fa80fcc20a3965c2d8 (HEAD -> main)
Author: Your Name <12345678+your-username@users.noreply.github.com>
Date:   Wed Nov 4 10:11:00 2026 +0000

    Add my first web page
```

By default `git log` starts from your current commit and shows the history leading up to it.
Here you have just one entry.

- `commit` introduces the full hash. The shorter `c50e3a0` in the earlier output is its prefix.
  Git can show more characters if two identifiers start with the same prefix.
- `(HEAD -> main)` points out the current tip of `main`. Lesson 5 explains the labels.
- `Author` and `Date` show the recorded author and author date. Check your own details here
  privately, especially the email address.
- The indented line is your message.

::: tip
If `git log` opens a page viewer, press <kbd>Space</kbd> to read more and <kbd>q</kbd> to
quit. If the terminal prompt is already back, there is no viewer to close.
:::

## The three places your work can be {#areas}

You have now met the three places Git thinks about:

::: figure id=fig-03-1
You edit and save files in the **working folder**. `git add` updates the version of a file in
the **staging area**. `git commit` records the prepared snapshot in the **repository**. The
working file stays where it is throughout.
:::

| Place | What it holds | How things get there |
|---|---|---|
| Working folder | Files as saved on disk | Edit and save |
| Staging area | The version of the project prepared for the next commit | Update it with `git add` |
| Repository | Recorded snapshots and their history | Save with `git commit` |

The staging area normally still describes the snapshot just committed. What becomes empty
is the list of **changes** waiting to be committed. [Git status](https://git-scm.com/docs/git-status)
compares the prepared snapshot with the last commit and checks for further edits on disk.
The model below shows only pending changes in its middle column.

::: widget name=three-areas
This demo uses one file and leaves your real project alone. First try **git commit** before
adding anything. Then click **git add index.html**, **Edit index.html** and **git commit** in
that order. Which version was committed? The first commit records version 1. Version 2 is
still in the working folder. Look for `Changes not staged for commit` in the status.
:::

## What you learned {#summary}

- `git init` turns a folder into a repository, once per project. The history lives in `.git`.
- `git add` prepares the version you chose. `git commit -m "..."` saves the prepared snapshot.
- `git status` shows what Git sees and hints at what to do next. Run it often.
- `git log` follows the history from your current commit.

| Command | What it does |
|---|---|
| `pwd` | Shows which folder the terminal is in |
| `ls`, `ls -a` | Lists the files in the folder (`-a`: hidden ones too) |
| `git init` | Turns the current folder into a repository |
| `git status` | Shows what has changed and what is staged |
| `git add FILE` | Stages the version saved on disk now |
| `git commit -m "MESSAGE"` | Records the prepared snapshot with a message |
| `git log` | Shows the current history (press <kbd>q</kbd> to exit a page viewer) |

## Check yourself {#quiz}

```quiz
? Before the first `git init` in your new folder, why does `git status` say `fatal: not a git repository`?
- [ ] Git is not installed
- [x] Git found no repository here or in the parent folders it checked
- [ ] The repository is broken
> This is expected for a new project outside any repository. For an existing project, first use `pwd` to make sure you opened the right folder.

? Starting from a clean state, you create only `about.html` and immediately try `git commit -m "Add about page"`. Why does Git say “nothing added to commit”?
- [ ] The message was too short
- [x] You had no staged changes and had not run `git add about.html`
- [ ] New files must be committed with `git init`
> The new file is untracked. Stage it, check the list and then commit.

? What does “working tree clean” mean after this first commit?
- [ ] The `.git` folder is empty
- [ ] Every file has been deleted
- [x] Git reports no pending changes in the project
> There are no staged changes, no changes to tracked files and no untracked files shown. An ignored file could still exist.

? Why is your commit hash different from the one in this lesson?
- [ ] Your Git is a different version
- [x] The author details and timestamps are part of the commit record, and yours will usually differ
- [ ] You made a mistake
> The hash depends on the whole record. A different timestamp can change it even if the files contain identical text.
```
