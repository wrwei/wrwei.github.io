---
title: Troubleshooting
lead: Look up an error or a symptom. Check the state of your project before choosing a fix that keeps your work.
---

<!-- replay:
git config --global user.name "Your Name"
git config --global user.email "12345678+your-username@users.noreply.github.com"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"
git config --global pull.rebase false
-->

## Before anything else {#first}

1. **Read the whole message.** A line starting with `hint:` often explains the next step.
2. **Run `git status`.** Check the branch, staged files and any unfinished operation.
3. **Check the folder with `pwd`.** Verify the path before changing files.
4. **Keep a copy of work you need.** [Lesson 11](lesson_11_EN.html) shows how to find a
   missing commit while it is still recorded locally. Unsaved edits and untracked files may
   have no copy in Git. Stop before trying an unfamiliar `--force` or `--hard` option.

The terminal boxes are **examples of different problems**. Read the one that matches your
situation. Running every command in order could change your project. Messages are shown in
English using Git 2.56 wording where practical. Names, hashes and details vary. In Git Bash
or a macOS or Linux shell, `LC_ALL=C git status` requests just that status report in English.
Avoid repeating a command that changes files just to get its message in English.

## In the terminal {#terminal}

### `git: command not found`, or "'git' is not recognized" {#git-not-found}

Quit VS Code and start a new terminal. The old one might still have the search path from
before Git was installed. On Windows, select **Git Bash** in the terminal menu (Lesson 2,
Step 4). Check `git --version` both in VS Code and in a separate terminal. If it works only
outside the editor, check the terminal profile and PATH. If neither can find Git, revisit
the installation in [Lesson 2](lesson_02_EN.html).

### Your Git is older than 2.28 {#old-git}

Run `git --version`. The lessons need Git 2.28 or later to recognise `init.defaultBranch`.
Earlier versions may start new repositories on `master`. Choose the update for your system.

- **Windows** — Update Git for Windows as in Lesson 2, Step 3.
- **macOS** — Check **System Settings** > **General** > **Software Update** for updates
  to the Command Line Tools. See [Git for macOS](https://git-scm.com/install/mac) for alternatives.
- **Linux** — Start with your distribution’s package manager.
  [Git’s Linux installation guide](https://git-scm.com/install/linux) lists options by distribution.

Check the version in a new terminal. Updating Git leaves existing branch names alone.
If `git status` in your new, unshared `my-page` project shows you are on `master`,
`git branch -m main` renames that branch. If `main` already exists, stop and inspect
`git branch -v`. A forced rename could replace another branch.

### The bottom line shows `:` or `(END)`, and the terminal ignores your commands {#pager}

The output was longer than the screen, so Git showed it one screenful at a time. Press
<kbd>Space</kbd> to see more, or <kbd>q</kbd> to quit.

### A strange screen with `~` down the left side {#vim}

Git opened Vim. If the message already says what you want, press <kbd>Esc</kbd>, type `:wq`
and press <kbd>Enter</kbd> to save and continue. For a new commit, press <kbd>i</kbd>
and write a message first. An empty message normally cancels the commit.

To leave Vim with an error, press <kbd>Esc</kbd>, type `:cq` and press <kbd>Enter</kbd>.
Check `git status`. A [merge](#switch-merge) may still be in progress. With `:q!` Vim
discards edits to the message, but Git can still use a pre-filled message. Lesson 2,
Step 6 shows how to choose VS Code for future messages.

### A screen with `GNU nano` at the top {#nano}

Git opened nano. Check the proposed message or type one on a blank line above the
comments. Press <kbd>Ctrl</kbd>+<kbd>X</kbd>. If nano asks to save your edits, press
<kbd>Y</kbd> and then <kbd>Enter</kbd> to keep the file name. Check `git status`.
Lesson 2, Step 6 shows how to select VS Code.

### "hint: Waiting for your editor to close the file..." {#waiting}

With the course settings, look for a VS Code tab called `COMMIT_EDITMSG` or `MERGE_MSG`.
Review the message, add one if necessary, save and close that tab. Git waits for it to close.

### `error: there was a problem with the editor 'code --wait'`, or `code: command not found` {#code-path}

Try `code --version` in a new terminal. On macOS, open VS Code, press
<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>, search for **Shell Command** and select the
command that installs `code` in PATH. You only need `code`. Restart your terminal.
On Windows, check the installer’s **Add to PATH** option. On Linux, check the launcher
for your installation. [VS Code’s command line guide](https://code.visualstudio.com/docs/configure/command-line)
covers each platform. If the editor failed during a merge, run `git status` after the fix.
Commit only if the merge is still open and you have resolved and staged every conflict.

### The terminal is stuck, or shows a `>` prompt (`dquote>` on a Mac) {#prompt}

A continuation prompt usually means the shell is waiting for more text, perhaps a closing
quote. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to cancel that incomplete line and retype it.
If a command was already running, check its output and `git status` before trying again.

## Starting a project {#starting}

### `fatal: not a git repository` {#outside}

<!-- replay:
@cd ~
-->

```terminal
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

Git found no repository in this folder or its parents. Check `pwd`, then open the project
in VS Code with **File** > **Open Folder...** and start a fresh terminal, or use `cd`.
Run `git init` only when starting a new project in the intended folder.

### `git init` ran in the wrong folder {#wrong-folder}

**Leave `.git` in place.** If the path after `Initialized empty Git repository in ...` looks
wrong, stop before running `git add` or `git commit`. If you saw
`Reinitialized existing Git repository`, [Git found an existing repository](https://git-scm.com/docs/git-init).
Deleting `.git` could erase earlier work.

Run `pwd` to see your current folder. Run `git rev-parse --show-toplevel` to see the
[top folder Git is managing](https://git-scm.com/docs/git-rev-parse). Compare the full paths.
On Windows, `/c/Users/you` and `C:/Users/you` can name the same folder. Even from inside
your project, Git might be using a repository in a folder above it, such as your home folder.

Open the intended project in VS Code, start a new terminal and check again. If Git shows the
project folder itself and you recognise the repository, check `git status` before continuing.
If Git reports `not a git repository`,
only initialise the folder if this is a new project. If Git shows a different folder or you
are unsure, keep `.git` untouched and ask an experienced Git user to check the paths with you.
Back up the repository and your files together before any cleanup.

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

Git could not fill in the author details. This example uses `user.useConfigOnly` to stop Git
guessing them. With the default settings you might see `unable to auto-detect email address`
instead. In either case the commit failed. Set your name and GitHub noreply address as in
Lesson 2, Step 5. Run `git status` to check what is staged, then retry your commit.

On some computers Git can guess an address and **the commit succeeds**. Before pushing,
check `git log -1` locally. If you just made the latest commit yourself, its author is wrong,
and you have never pushed or shared it, set your details first. Check with `git status` that
no merge is in progress. Then run `git commit --amend --only --reset-author --no-edit`.
This replaces the commit with a new one, using your corrected details and a fresh author date.
The message and files stay the same. The `--only` option keeps any staged changes out of the
replacement. Check `git log -1` and `git status` again.

### `fatal: pathspec '...' did not match any files` {#pathspec}

```terminal
$ git add indx.html
fatal: pathspec 'indx.html' did not match any files
```

The path you gave `git add` matched nothing here. Check `pwd` and `ls -a` for spelling,
case, hidden files and extensions. Save the file in VS Code. Put quotes around a path
containing spaces, as in `git add "my notes.txt"`.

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

The commit failed because nothing was staged. Check `git status`. Add just the intended
file, for example `git add ideas.txt`. Review `git diff --staged` before committing.

### "nothing to commit, working tree clean" {#clean}

Git sees no pending change to commit. If you expected one, check that the file is saved
in this repository. For a new file, `git check-ignore -v FILE` can show the rule hiding it.
The working tree can be clean while you still have commits to push.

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

This example sets `core.autocrlf` to `true`. Git expects to use CRLF line endings
the next time it writes this text file into the working folder. For the sample list,
check `git diff --staged` and continue if the text is correct. On a team project check
the [line-ending rules](https://git-scm.com/docs/gitattributes) in `.gitattributes`,
especially if every line appears to have changed.

### "Aborting commit due to empty commit message." {#empty-message}

<!-- replay:
git add ideas.txt
-->

```terminal
$ git commit
Aborting commit due to empty commit message.
```

You typed `git commit` without `-m`, and closed the `COMMIT_EDITMSG` tab without writing a
message, so Git did not make the commit. Nothing is lost: your changes are still staged. Commit
again with a message: `git commit -m "MESSAGE"`.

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

Here `HEAD` points directly at a commit. To keep new work you made here, first run
`git switch -c rescue` with an unused branch name. Check `git status` and commit the
edits you want to keep on that branch. If you only looked around and have nothing new,
switch straight back to your original branch, `main` in this example.

```terminal
$ git switch main
Previous HEAD position was dc1dabf Add notes
Switched to branch 'main'
```

### `.DS_Store` appears in `git status` (Mac) {#finder}

Finder creates these hidden files. The commands below add a rule to the usual personal
[ignore file](https://git-scm.com/docs/gitignore). If you have customised `core.excludesFile`
or `XDG_CONFIG_HOME`, add the same rule to your configured ignore file instead.

```terminal norun
$ mkdir -p ~/.config/git
$ echo .DS_Store >> ~/.config/git/ignore
```

Ignore rules affect untracked files. If `git ls-files -- .DS_Store` lists the file in
this directory, `git rm --cached .DS_Store` stages its removal from the repository while
leaving the local file in place. Review the staged change before committing.

## Branches and merging {#branches}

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

Switching would overwrite work. Run `git status`, `git diff` and `git diff --staged`.
Save your work on the current branch before switching, or create a branch for it first.
Only if you mean to discard the **unstaged** edits to `page.txt`, `git restore page.txt`
replaces the file with its staged version. Git may have no record of what you discarded.

<!-- replay:
git restore page.txt
-->

### `fatal: a branch named '...' already exists` {#exists}

```terminal
$ git switch -c idea
fatal: a branch named 'idea' already exists
```

The branch exists already. Switch to it without `-c`: `git switch idea`.

### `error: the branch '...' is not fully merged` {#unmerged}

```terminal
$ git branch -d idea
error: the branch 'idea' is not fully merged
hint: If you are sure you want to delete it, run 'git branch -D idea'
hint: Disable this message with "git config set advice.forceDeleteBranch false"
```

Keep the branch for now. [Git checks](https://git-scm.com/docs/git-branch) whether its
tip is included in its upstream branch, or in `HEAD` if it has no upstream. In this example
`idea` has no upstream and you are on `main`. Run `git log --oneline main..idea` to see
commits reachable from `idea` but absent from `main`. Review them before deciding whether
to merge. `git branch -D` would bypass this check.

### `git switch` printed `M` and a file name before "Switched to branch" {#modified}

Git could carry the uncommitted change across the switch. Run `git status` to check the
current branch and staging area. Decide which branch should receive the change, then
switch there if necessary and review the staged content before committing.

### `CONFLICT (content): Merge conflict in ...` {#conflict}

Both sides edited overlapping text. Follow [Lesson 6](lesson_06_EN.html). Read both
versions, write the final text and remove the entire set of markers (`<<<<<<<`, `=======`,
`>>>>>>>` and any `|||||||` line showing the base). Save, test the result and stage each
resolved file. Check `git status`, then `git commit` to finish this merge.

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

Run `git status`. Finish the [merge](#conflict) you started before switching branches.
Once every conflict is resolved and staged, use `git commit` to complete the merge.
If you started with a clean working tree and want to cancel, use `git merge --abort`.
Back up any uncommitted work first. [Aborting](https://git-scm.com/docs/git-merge)
cannot always reconstruct earlier edits. `git merge --quit` leaves the index and working
files in their current state.

<!-- replay:
git merge --abort
-->

### The page shows `<<<<<<< HEAD` in the browser {#markers}

The file still contains conflict markers. [Resolve the conflict](#conflict) and check the
page in a browser before staging the fix. If you already committed the merge, make a new
commit for the correction, for example `git commit -m "Remove conflict markers"`.

## Working with GitHub {#github}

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

Git cannot find a local `main` commit to send. Check `git status` for a first commit
still to make. Use `git branch` to check names. If you just started a course repository
on `master`, follow the [branch rename steps](#old-git) before pushing.

### `error: remote origin already exists` {#origin-exists}

```terminal
$ git remote add origin https://github.com/your-username/my-page.git
error: remote origin already exists.
```

The name `origin` is already in use. Check the fetch and push addresses locally with
`git remote -v`. If both are correct, skip the add step. If you entered the wrong address
for this practice repository, use `git remote set-url origin https://github.com/your-username/my-page.git`,
substituting your own URL. Recheck both lines before pushing. Avoid sharing output that
contains credentials.

### `remote: Repository not found` {#not-found}

```terminal norun
$ git push -u origin main
remote: Repository not found.
fatal: repository 'https://github.com/your-username/my-pgae.git/' not found
```

GitHub has no repository at that address, or you are signed in as someone who cannot see it.
Compare `git remote -v` with the address on the repository's GitHub page (look for typos, like
`my-pgae` here, or `your-username` where your own username should be), and fix it with
`git remote set-url origin` (see the entry above).

### A box asks for `Username for 'https://github.com'`, or "Support for password authentication was removed" {#password}

GitHub no longer accepts account passwords for Git over HTTPS. Cancel the prompt.
Check the address with `git remote -v` and follow [Lesson 7](lesson_07_EN.html). Depending
on your setup, Git Credential Manager, VS Code or GitHub CLI can open a browser for sign-in.
With `gh auth login`, choose HTTPS and allow GitHub CLI to authenticate Git.
[GitHub’s sign-in guide](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)
explains the alternatives.

If Git uses the wrong account, check which tool saved the sign-in. For GitHub CLI use
`gh auth status` locally and switch accounts with `gh auth switch` if needed. For a
credential manager, update only the entry for the affected GitHub account. Other projects
may use the same sign-in.

### `fatal: Authentication failed for 'https://github.com/...'` {#auth-failed}

Check the remote URL, your network connection and [which account is signed in](#password).
Complete any browser authorisation or two-factor check you initiated. If sign-in succeeds
but a push is refused, check [write access](#denied).

### `Permission to ... denied to ...`, or `The requested URL returned error: 403` {#denied}

Check the owner, project, branch and account. The name after “denied to” is a useful clue.
If you lack write access, ask the owner or use a fork if permitted (Lesson 10). Even with
access, the organisation or branch may require extra authorisation or a pull request.
Read the specific server message before retrying.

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

Not a problem: the repository on GitHub has no commits yet. You can start working in the new
folder, and your first push fills it.

### `fatal: destination path '...' already exists` {#destination}

```terminal
$ git clone https://github.com/your-username/empty-project.git
fatal: destination path 'empty-project' already exists and is not an empty directory.
```

A file or a nonempty folder already uses that name. Check whether you have a working
clone there before creating another. If you need a separate copy, choose an unused name
(`git clone ADDRESS another-name`) outside the first project.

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

The remote has work your local repository does not know about yet. First check `git status`
and `git remote -v`. On the intended `main` branch, save local changes and run `git fetch origin`.
Inspect `git log --oneline --graph --all -10`. Fetch updates your view of the remote
without merging it into your files.

If both sides have ordinary new commits on a shared history, [Lesson 9](lesson_09_EN.html)
shows how to combine them with `git pull --no-rebase origin main`. Review the result,
resolve any [conflicts](#conflict), then push. For the first successful push of this branch
use `git push -u origin main`. If you see [unrelated histories](#unrelated) or
[rewrote a published commit](#rewritten), check those cases first.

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

The remote tip would no longer be part of the history you proposed to send. Here `git fetch`
has already downloaded that tip. Inspect the [two histories](#sync). If you amended or
reset published work, follow [the recovery steps](#rewritten) before merging. Avoid a force push.

### "Your branch and 'origin/main' have diverged" {#diverged}

```terminal
$ git status
On branch main
Your branch and 'origin/main' have diverged,
and have 1 and 1 different commits each, respectively.
  (use "git pull" if you want to integrate the remote branch with yours)

nothing to commit, working tree clean
```

Each side has at least one commit the other lacks. The counts refer to your last local
view of `origin/main`. [Fetch and inspect both sides](#sync) before choosing how to combine them.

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

This message comes from a Git version that asks you to choose a strategy. Newer versions
can instead report `Not possible to fast-forward` when [only fast-forward updates](https://git-scm.com/docs/git-pull)
are allowed. A fast-forward cannot combine two lines of new commits.

For an ordinary divergence with the correct upstream and a clean working tree, use
`git pull --no-rebase` to request a merge once. The example below shows the Lesson 2
default. `--global` affects your other repositories too. Skip that setting if you already
have a preferred workflow or a team policy.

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

The last known `origin/main` includes commits that your `main` lacks. If you are on
`main`, it tracks `origin/main` and your working tree is clean, `git pull --ff-only`
updates it or stops if the branches have since diverged.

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

The incoming changes overlap local edits. Inspect `git status`, `git diff` and
`git diff --staged`. Save work you want to keep in a commit or a separate backup before
retrying. See [the same problem when switching](#overwrite) for the effect of `git restore`.

<!-- replay:
git restore README.md
git pull -q
-->

### `Everything up-to-date` {#up-to-date}

```terminal
$ git push
Everything up-to-date
```

The references selected for this push needed no update. Other branches may still have
local commits. Check `git remote -v`, `git branch -vv` and `git status`. A push sends
commits, so saving a file or staging it alone will not publish its contents.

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

No upstream is configured for this branch. A branch with the same name might already
exist on GitHub. Run `git fetch origin` and check `git branch -avv`. To publish your new
branch for the first time, use `git push -u origin new-idea` with your own branch name
(Lesson 10). The `-u` is short for `--set-upstream`.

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

A plain `git pull` needs to know which branch to integrate. For an existing pair, first
fetch and verify both branches. For example, while on `main`, `git branch --set-upstream-to=origin/main`
sets the pairing without changing your files. Check it with `git branch -vv` before pulling.
To publish a new branch, see [the upstream example](#upstream).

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

You may have cloned inside the first project by mistake (Lesson 9). Check `pwd` and
`git status` in the outer repository. Here it already has commits and the nested repository
`my-page-laptop` is newly staged. To unstage that entry while keeping all the files, run the following command.

```terminal
$ git restore --staged my-page-laptop
```

Move the entire `my-page-laptop` folder, including its hidden `.git` directory, to a free
location outside the project. For example, put the two project folders side by side. Check
`git status` again in each one. The inner repository may contain work you have never pushed.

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

One common cause is creating a README on GitHub before connecting an existing local
repository. In this example the first push is rejected. Pulling then reveals two independent
starting points.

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

Check `git remote -v`, `git status` and `git log --oneline --graph --all` first. If the
address is wrong, [fix it](#origin-exists) and leave the histories separate. The example
below assumes you recognise both histories, want both in this project, started on a clean
`main` and configured merging as in Lesson 2. Make a local backup first. Run the commands
one at a time. Inspect the merge, resolve any [conflicts](#conflict) and check what would
become public before pushing.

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

If a `MERGE_MSG` tab opens, review the message, save and close it. Next time, create
an empty remote repository when you already have local history.

### `GH007: Your push would publish a private email address` {#email-private}

Keep the [push protection](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address)
enabled. GitHub checks the author address on the latest commit. An accepted push can still
expose addresses in older commits or in the committer field.

1. Set your GitHub noreply address as in [Lesson 2](lesson_02_EN.html#identity). This
   changes future commits only.
2. Check both addresses locally with `git log --format="%h %ae %ce"`. For each commit
   the columns are the short ID, author email and committer email. Check the history
   you intend to send. Keep this output private.
3. If **only your latest, unshared commit** needs correction, follow the
   [author correction steps](#identity). Check the log again before pushing.
4. If more commits need attention, pause the push. Changing only the newest commit
   leaves the others intact. Get help reviewing the history and preserve a private
   backup before considering a rewrite.

### I pushed a password or a private file {#sensitive}

Revoke or rotate the exposed password, token or key immediately at the issuing service.
For private data, notify the people responsible for it. Removing a file in a later commit
or reverting the change leaves earlier copies in the history. Forks and clones may still
contain them. Follow [GitHub’s guidance on sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
and coordinate any further cleanup with collaborators.

## Pull requests {#pull-requests}

### There is no yellow banner with **Compare & pull request** {#no-banner}

Check that you pushed the new branch. Open **Pull requests** > **New pull request**.
Select the destination (here `main`) as **base** and your branch as **compare**. Read the
diff and check the destination repository, especially if you are using a fork.

### The merge button is grey and says there are conflicts {#pr-conflict}

For your own pull request within the course repository, start with a clean working
tree. Run `git fetch origin`, switch to **your topic branch** and run `git merge origin/main`.
If Git reports conflicts, [resolve them](#conflict). Review and test the result.
Push your topic branch to update the pull request. Checks or reviews may still be required.
For a fork, first identify the remote that holds the target branch. It may differ from `origin`.

## GitHub Pages {#pages}

### "404: There isn't a GitHub Pages site here" {#site-404}

Open the address shown in **Settings** > **Pages**. For this project the path normally
includes `/my-page/`. Check **Deploy from a branch**, `main` and `/ (root)`. The committed
`index.html` must be at that location with exactly that spelling. Check **Actions** for
a successful deployment. [Publishing can take up to ten minutes](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).

### Settings has no Pages option, or the Pages settings ask you to upgrade {#site-settings}

Check your [permissions and plan](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
Configuring the source requires admin or maintainer permissions. Organisation policy
may also restrict Pages. GitHub Free requires a public repository. Making a private
repository public can expose its entire history. Keep private work private. For practice,
use a separate public project containing only sample files and details you are happy to share.
Treat the published page as public even if your plan supports a private repository.

### The page appears, but without its colours or pictures {#assets}

Check the paths and capitalisation against the files on GitHub. On this project site,
`href="style.css"` next to `index.html` resolves under `/my-page/`. A leading slash in
`href="/style.css"` points to the domain root instead. A local file system may treat
`Style.css` and `style.css` alike while the published site treats them as different files.

### My change does not appear on the site {#stale}

Check `git status` and `git log -1` on the publishing branch. Confirm that the same commit
appears on GitHub. If it is missing, check the branch and what you intend to publish before
pushing. In **Actions**, look for the deployment for that commit. After it succeeds, open
the live site from **Pages** and reload it in a fresh browser tab.

## Undoing {#undo}

### I amended or reset a commit that was already pushed, and now my push is rejected {#rewritten}

A reset may have moved your branch **behind** GitHub, or an amend may have given it
a **different** history. Pulling can bring back work you intended to undo. A force push
can remove other people’s work from the shared branch.

1. Back up your files, including any uncommitted changes. Run `git status`, then create
   a local name for the current commit with `git branch rescue-local`, using an unused
   name. This names the commit only.
2. Check `git remote -v`, run `git fetch origin` and inspect `git log --oneline --graph --all`.
   Compare `git diff origin/main HEAD` for this example. A reset might leave edits in the
   working tree or staging area too. Check `git diff` and `git diff --staged`.
3. To correct published files, start with a clean working tree. Create a branch from the
   shared tip with `git switch -c correction origin/main` using a fresh branch name. Reapply
   only the changes you want, test and commit. Use a [pull request](lesson_10_EN.html).
   If the original commit exposed sensitive data, [handle the exposure first](#sensitive).

### `git revert` stopped with a conflict {#revert-conflict}

Git could not apply the inverse change cleanly. Resolve the affected files as in
[Lesson 6](lesson_06_EN.html), save them, stage each resolved file and run
`git revert --continue`. To cancel the revert, use `git revert --abort`.

### `error: commit ... is a merge but no -m option was given.` {#merge-parent}

A merge has multiple parents. Replace `HASH` with the merge ID and inspect
`git show --no-patch --pretty=raw HASH`. Count the `parent` lines from 1. If the first
parent is the history you want to keep, `git revert -m 1 HASH` creates a new commit
reversing the merge’s changes relative to that parent. Test it on a separate branch with
a clean working tree. This keeps the original merge in history, so merging the same branch
again may leave the reverted changes out. [Check the implications](https://git-scm.com/docs/git-revert)
with your team before proceeding.
