---
title: Cheat sheet
lead: Look up a command by task, check the daily routine or find a term in the glossary. These examples use the practice repository and settings from the lessons.
---

Got an error message? See the [troubleshooting page](troubleshooting_EN.html).

Replace `FILE`, `FOLDER`, `URL`, `HASH`, `NAME`, `BRANCH`, `EMAIL` and `MESSAGE` with your
own values. Keep `HEAD` as written. Use quotes around a path with spaces, as in
`git add "my notes.txt"`. Run one command at a time and check its result.

## The daily routine {#routine}

Use this on a branch already paired with a branch on GitHub. Start by checking the folder
and branch. Save and review any unfinished work before pulling.

| When | Command | Lesson |
|---|---|---|
| Before editing | `pwd`, `git status`, then `git pull` on a clean branch | 9 |
| After each small change | `git status`, `git diff`, then `git add FILE` | 3, 4 |
| Before committing | Check `git diff --staged`, then `git commit -m "MESSAGE"` | 3, 4 |
| When ready to share | `git push`, then check that it succeeded | 7 |

If a push is rejected, [check the reason](troubleshooting_EN.html#sync) before trying again.

## Set up a computer (once) {#setup}

`--global` sets defaults for your user account. Individual repositories can override them.
Check your settings before changing them on a computer you already use for other projects.

| Command | What it does | Lesson |
|---|---|---|
| `git --version` | Shows the installed Git version | 2 |
| `git config --global user.name "NAME"` | Sets the name recorded in future commits | 2 |
| `git config --global user.email "EMAIL"` | Sets the email for future commits. Use your GitHub noreply address | 2 |
| `git config --global init.defaultBranch main` | Names the initial branch of a new `git init` repository `main` | 2 |
| `git config --global core.editor "code --wait"` | Opens VS Code for Git messages and waits for the tab to close | 2 |
| `git config --global pull.rebase false` | Selects merging for pulls. A fast-forward can still occur | 2 |
| `git config --global --list` | Lists your global settings. Keep personal details private | 2 |

## Start a project {#start}

| Command | What it does | Lesson |
|---|---|---|
| `git init` | Starts a repository in the current project folder. Verify `pwd` first | 3 |
| `git clone URL` | Creates a local repository with the published history and configures `origin` | 9 |
| `git clone URL FOLDER` | Chooses a destination folder. Use a new name or an empty folder | 9 |

## Save your work {#save}

| Command | What it does | Lesson |
|---|---|---|
| `git status` | Shows your branch, staged and unstaged changes and usually untracked files | 3 |
| `git diff` | Compares tracked working files with the staging area | 4 |
| `git diff --staged` | Shows the staged changes relative to the last commit, or all staged content before the first commit | 4 |
| `git add FILE` | Stages the file as it is now, including a deletion. Stage again after further edits | 3 |
| `git add .` | Stages additions, edits and deletions under the current folder. Skips ignored untracked files | 4 |
| `git commit -m "MESSAGE"` | Records the staged snapshot with a message | 3 |
| `git commit` | Opens the message editor. After all merge conflicts are resolved and staged, finishes the merge | 6 |

## Look at your history {#history}

| Command | What it does | Lesson |
|---|---|---|
| `git log` | Shows commits reachable from `HEAD`. Press <kbd>q</kbd> to leave the pager | 3 |
| `git log --oneline` | Shows a short hash and subject for each commit | 4 |
| `git log --oneline --graph --all` | Draws the history from all local references, including remote-tracking branches | 5 |
| `git log --oneline --graph -4` | Limits the graph to four commits | 6 |
| `git show HASH` | Inspects a commit and its changes. A merge can have a special or empty diff | 4 |
| `git show HASH:FILE` | Previews the file in a commit. Use the path from the repository root | 11 |
| `git show :FILE` | Previews the staged file before unstaging it. Use the path from the repository root | 11 |
| `git reflog` | Shows recent local movements of `HEAD`. Entries can expire | 11 |

## Branches {#branches}

| Command | What it does | Lesson |
|---|---|---|
| `git branch` | Lists local branches. `*` marks your current branch | 5 |
| `git switch -c NAME` | Creates a branch at the current commit and switches to it | 5 |
| `git switch NAME` | Switches to a branch. Protect unfinished edits first | 5 |
| `git merge NAME` | Brings `NAME` into the branch you are currently on | 5 |
| `git merge --abort` | Tries to return to the state before an unfinished merge. Start merges with a clean working tree | 6 |
| `git branch --merged main` | Lists local branches whose tip commits are in `main`'s history | 10 |
| `git branch -d NAME` | Deletes a local branch if its tip is in its upstream's history, or in `HEAD`'s history when no upstream is set | 5, 10 |
| `git branch -D NAME` | Bypasses the merge check. Avoid it if the branch might be the only name for work you need | 5 |
| `git branch NAME HASH` | Names a commit without switching branches, for example to protect a recovered commit | 11 |

## Work with GitHub {#github}

| Command | What it does | Lesson |
|---|---|---|
| `git remote add origin URL` | Records the address under the name `origin` without uploading anything | 7 |
| `git remote -v` | Shows remote names and their fetch and push addresses | 7 |
| `git remote set-url origin URL` | Corrects the address for `origin`. Check `git remote -v` afterwards | 7 |
| `git push -u origin BRANCH` | Pushes a branch and sets its upstream | 7, 10 |
| `git push` | With the course settings, sends commits on the paired current branch | 7 |
| `git fetch` | Updates your local view of the remote, leaving your current branch and files alone | 9 |
| `git pull` | Fetches first. With the course settings, integrates changes by fast-forward or merge | 9 |
| `git fetch --prune` | Also removes stale remote-tracking branches in this setup | 10 |
| `gh auth login` | Signs in with GitHub CLI. Choose HTTPS and agree to authenticate Git to use it for Git operations | 7 |

On GitHub's website, follow the path for your task.

| To | On GitHub | Lesson |
|---|---|---|
| Create a repository | **+** > **New repository**. For an existing project, start with an empty remote | 7 |
| Copy the address of a populated repository | **Code** > **HTTPS**, then the copy icon | 9 |
| Edit a file | Open the file on the intended branch, then click the pencil icon | 9 |
| Publish the practice page | **Settings** > **Pages** > **Deploy from a branch**. Select `main` and `/ (root)`, then **Save** | 8 |
| Open a pull request | **Compare & pull request**, or **Pull requests** > **New pull request**. Check **base** (destination) and **compare** (source) | 10 |
| Merge as in Lesson 10 | Choose **Create a merge commit** if necessary, then **Merge pull request** and **Confirm merge** | 10 |
| Invite a trusted collaborator to a personal repository | **Settings** > **Collaborators** > **Add people** | 10 |
| Create a fork | **Fork**, choose the owner, then **Create fork** | 10 |

## Undo {#undo}

First check `git status`, `git diff` and `git diff --staged`. Back up any edits you need.
[Lesson 11](lesson_11_EN.html) walks through the differences between these commands.

| Situation | Command | What to check | Lesson |
|---|---|---|---|
| Discard unstaged edits to a tracked file | `git restore FILE` | Overwrites the working file with the staged version | 4, 11 |
| Retrieve an older version | `git restore --source HASH FILE` | Overwrites the working file. A missing path in the source can remove it | 11 |
| Unstage a file after the first commit | `git restore --staged FILE` | Keeps the working file. `git restore --staged .` affects the current folder and its descendants | 11 |
| Skip an untracked file | List it in `.gitignore` | Check the rule with `git check-ignore -v FILE` | 11 |
| Stop tracking a committed file | Add an ignore rule and use `git rm --cached FILE` | Stage the rule too. Committing the removal keeps your local copy but may remove others' copies on pull | 11 |
| Fix only the last message | `git commit --amend --only -m "MESSAGE"` | Only before sharing. Leaves unrelated staged edits out | 11 |
| Include a forgotten file | `git add FILE`, then `git commit --amend --no-edit` | Only before sharing. Check all staged changes | 11 |
| Move back one commit | `git reset --soft HEAD~1` | Only before sharing. Staging area and working files stay unchanged | 11 |
| Reverse a shared ordinary commit | `git revert HASH` | Start clean. Inspect the commit first. For a merge, [check the parent](troubleshooting_EN.html#merge-parent) | 11 |
| Finish resolving a revert conflict | `git add FILE` for each resolved file, then `git revert --continue` | Review the staged resolution first | 11 |
| Cancel an unfinished merge or revert | `git merge --abort` or `git revert --abort` | Match the operation in progress. Save any conflict edits you want to keep | 6, 11 |
| Recover a recent local commit | `git reflog`, then `git show HASH` and `git branch NAME HASH` | Use the original copy. Choose an unused branch name | 11 |

If you have [rewritten a shared commit](troubleshooting_EN.html#rewritten), stop before
pushing. If you have [exposed a secret](troubleshooting_EN.html#sensitive), revoke or
rotate it immediately. A revert leaves the history visible.

## Terminal basics {#terminal}

| Command or key | What it does |
|---|---|
| `pwd` | Prints the current folder |
| `ls`, `ls -a` | Lists folder contents. `-a` includes hidden entries |
| `cd FOLDER`, `cd ..` | Changes the terminal's folder or moves up one level |
| <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd> on Linux, <kbd>Cmd</kbd>+<kbd>V</kbd> on a Mac) | Pastes into VS Code's terminal |
| <kbd>Tab</kbd> | Tries to complete a file or folder name |
| <kbd>←</kbd>, <kbd>→</kbd> | Move the cursor within the current command |
| <kbd>↑</kbd> | Recalls a previous command |
| <kbd>q</kbd> | Leaves a pager when you see `:` or `(END)` at the bottom |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> (also on a Mac) | Usually interrupts the current command. Check `git status` afterwards |

## Glossary {#glossary}

| Word | Meaning |
|---|---|
| **ahead, behind** | Ahead counts commits only on your branch. Behind counts those only on the recorded upstream. Both counts can be positive |
| **amend** | Replacing the last commit with a corrected one using `git commit --amend` |
| **branch** | A movable name for a line of work. It advances as you commit on it |
| **clone** | A separate local repository made from another repository, also the command that creates it |
| **collaborator** | A person granted access to work on a repository, including write access on a personal repository |
| **commit** | A recorded snapshot with a message, author, dates and a hash. Its parents link it to earlier history |
| **conflict** | A change Git cannot combine automatically, such as competing edits to the same lines |
| **fast-forward** | Moving a branch to a later commit in the same line of history without making a merge commit |
| **fetch** | Downloading objects and updating local records of remote branches. The first step of a pull |
| **fork** | A related repository on GitHub where you can propose changes to the original |
| **GitHub Pages** | A service that publishes a static site from a repository. The practice site uses a public repository on GitHub Free |
| **`.gitignore`** | A file of patterns that tell Git which untracked paths to ignore |
| **hash** | A commit identifier. A short form such as `c50e3a0` must identify one object unambiguously in that repository |
| **`HEAD`** | Normally points to your current branch. In [detached HEAD](troubleshooting_EN.html#detached) it points directly to a commit |
| **`HEAD~1`** | The first parent of `HEAD`, if one exists |
| **`main`** | The name used for the main branch in this course |
| **Markdown** | Plain text with formatting marks. For example, `# Title` makes a heading in a `.md` file |
| **merge** | Combining lines of work. A **merge commit** has more than one parent |
| **`origin`** | The conventional local name for the remote you cloned from or connected to |
| **`origin/main`** | A remote-tracking branch recording where Git last saw `main` on `origin` |
| **`origin/HEAD`** | A local pointer to the remote's default branch, if known. It can be stale |
| **pull** | Fetching and integrating changes into the current branch |
| **pull request** | A proposal on GitHub to merge a source branch into a destination branch, with space for review and discussion |
| **push** | Sending commits and requesting an update to a branch on a remote |
| **README** | A project introduction that GitHub can show on the repository page |
| **reflog** | A local record of recent changes to a reference. `git reflog` shows the log for `HEAD` by default |
| **remote** | A named connection to another repository, often on GitHub |
| **repository** | A project's recorded history and Git data, usually stored in `.git` inside the project folder |
| **revert** | Recording a new commit that reverses the effect of an earlier one with `git revert` |
| **staging area** | The proposed snapshot for your next commit. `git add` updates it |
| **untracked** | A file in the working folder with no entry in the staging area |
| **upstream** | The branch your local branch tracks for comparisons and pulls. `git push -u` can set it |
| **working folder** | The files you see and edit. Git calls this the *working tree* |
