---
title: Undo and fix mistakes
lead: Choose an undo command by checking where the change lives. Practise unstaging, correcting a local commit and reversing a published change without losing the work you want to keep.
minutes: 40
needs: Lesson 10 (`my-page` on GitHub, up to date)
goals:
  - Take a file out of the staging area with `git restore --staged`
  - Keep untracked files out of routine adds with `.gitignore`
  - Fix your last unshared commit with `git commit --amend`
  - Move back one commit and keep your work with `git reset --soft`
  - Undo a published change with `git revert`
  - Look for a missing commit with `git reflog`
---

## Two rules first {#rules}

A line in your editor, a staged change and a published commit need different kinds of undo.
Before choosing a command, find out which version you want to keep.

::: keyidea
1. **Protect your work first.** Save open files. Use `git status`, `git diff` and
   `git diff --staged` to check the branch, unstaged edits and staged changes. Copy valuable
   work outside the repository before an operation that could overwrite it. Commit work you
   intend to keep in the project. Keep private material out of commits.
2. **Rewrite only your own unshared commits.** Amending a commit replaces it. A reset can
   move your branch back. If you have pushed or shared a commit, use a new corrective
   commit or a revert to undo its effect.
:::

Open the original `my-page` in VS Code with a terminal. Start on `main` with a clean working
tree, up to date after Lesson 10. The next two sections are for reference. **Start the
hands-on exercise at [the notes file](#unstage)** and follow the steps in order.

## "I want to throw away my changes to a file" {#restore}

Read this example without running it now. [`git restore FILE`](https://git-scm.com/docs/git-restore)
replaces a tracked file in your working folder with its **staged version**. If you have not
staged any changes to that file, this is usually the version in your last commit.

```terminal norun nocopy
$ git restore index.html
```

Suppose you staged a new heading and then edited a paragraph in the same file. The command
above keeps the staged heading but discards the later paragraph edit. Check `git diff` before
deciding. Git may have no copy of an unstaged edit once you discard it.

If you deleted a tracked file by mistake and have not staged the deletion, this command brings
the file back. If the deletion is already staged, first use `git restore --staged FILE` to
restore the entry from `HEAD` to the staging area. Then use `git restore FILE` to restore the
working file. Substitute the actual path for `FILE`.

## "I want a file as it was in an older commit" {#old-version}

This is also a reference example. Start with a clean copy of the file. Find the older commit
in `git log --oneline` and inspect it with `git show HASH`. To preview the whole file without
changing anything, use [`git show HASH:index.html`](https://git-scm.com/docs/gitrevisions).
Replace `HASH` with the commit's hash. If the path is missing from the source commit, stop.
Restoring a tracked path from a commit that lacks it can remove the file.

To get `index.html` from your first commit, you would replace `c50e3a0` below with a hash
from **your own** history.

```terminal norun nocopy
$ git restore --source c50e3a0 index.html
```

This replaces the working file. The staging area and branch stay where they were.
Review `git diff`. To keep the old version, stage and commit it as a new change. To abandon
the experiment **before staging**, `git restore index.html` would put back the version
from the staging area, discarding any further edits to that file too.

## "I added a file I did not mean to" {#unstage}

Start here. Use just the harmless example text below to stand in for personal notes.
In `my-page`, create and save `notes.txt` beside `index.html`.

```file notes.txt
Ideas for my page:
- add a photo
- try a different font
```

Check that these notes are the only new work in the folder. Now deliberately stage them
along with everything else in the current folder.

```terminal
$ git add .
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	new file:   notes.txt
```

Look under "Changes to be committed". A normal commit would now include the notes.
If you then pushed that commit to your public repository, other people could read them.
Use the hint to take the notes out of the staging area.

```terminal
$ git restore --staged notes.txt
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	notes.txt

nothing added to commit but untracked files present (use "git add" to track)
```

`notes.txt` is untracked again. `--staged` resets the **staging entry** to match `HEAD`.
The last commit has no `notes.txt`, so Git removes the entry and leaves the working file
untouched. For a tracked file, the same command keeps your working edits and unstages them.

From the repository root, `git restore --staged .` unstages everything under that root.
This clears any selection of individual edits you had staged. Here you only needed the one file.

In a real project, compare `git diff --staged` and `git diff` **before** unstaging.
If you staged a paragraph and then deleted it in the editor, the only copy of that
paragraph might be in the staging area. For example, `git show :index.html` displays the
staged page. Save a separate copy of anything you need before clearing the staging entry.

## "Git should never track this file" {#ignore}

Another `git add .` would pick up the notes again. Put an [ignore rule](https://git-scm.com/docs/gitignore)
in a file named `.gitignore`, including the leading dot. Create and save it in `my-page`,
next to `index.html`. If it already exists, preserve its contents and append the rule.

```file .gitignore
# My private notes
notes.txt
```

The line starting with `#` is a comment. The pattern `notes.txt` matches that name in
this folder and its subfolders. To match only the file at the root, a root-level
`.gitignore` could use `/notes.txt` instead.

```terminal
$ git status
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	.gitignore

nothing added to commit but untracked files present (use "git add" to track)
```

`notes.txt` still exists on disk, but it no longer appears in the normal status listing.
VS Code may show it in grey. The rule itself is useful to anyone using this project,
so commit `.gitignore`.

```terminal
$ git add .gitignore
$ git commit -m "Ignore my private notes"
[main 5841c42] Ignore my private notes
 1 file changed, 2 insertions(+)
 create mode 100644 .gitignore
```

::: tip
`*.log` ignores untracked names ending in `.log`. The trailing slash in `drafts/` limits
that pattern to directories named `drafts`. To see which rule matches your example, use
[`git check-ignore -v notes.txt`](https://git-scm.com/docs/git-check-ignore). Look for the file name, line number and matching pattern.
:::

::: pitfall
**Ignoring a file does not protect its contents.** Git continues to track files already
in the staging area. If a **new** file was staged by mistake, unstage it first, as above.
If a **committed** file should become local only, back it up and coordinate with anyone
using it. Add an ignore rule and use [`git rm --cached FILE`](https://git-scm.com/docs/git-rm)
to stage its removal from the project while keeping your local copy. Stage the ignore
rule, check the staged diff and commit both changes. Other people's copies may be removed
when they pull. Earlier commits still contain the file.
:::

## "My last commit has a mistake, and I have not pushed it" {#amend}

Add `Reading` to the hobbies in `index.html`. Keep the username you entered in Lesson 10.
Then add space between the list items in `style.css`. Save both files.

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
    <li>Reading</li>
  </ul>
  <h2>Contact</h2>
  <p>You can find me on GitHub as your-username.</p>
</body>
</html>
```

```file style.css
body {
  font-family: sans-serif;
  max-width: 40em;
  margin: 2em auto;
  padding: 0 1em;
  background: #1e1e2e;
  color: #e6e6e6;
}

h1 {
  color: #8ec5fc;
}

li {
  margin-bottom: 0.3em;
}
```

Make two mistakes on purpose. Stage only the page and keep the typo `redaing` in the
commit message.

```terminal
$ git add index.html
$ git commit -m "Add redaing to my hobbies"
[main b0c7144] Add redaing to my hobbies
 1 file changed, 1 insertion(+)
```

Look at `git status`. The edit to `style.css` should still be unstaged. You have not
shared this commit, so you can replace it. Stage the missing file, then amend the last
commit with the corrected message.

```terminal
$ git add style.css
$ git commit --amend -m "Add reading to my hobbies"
[main cab53b1] Add reading to my hobbies
 Date: Thu Nov 12 10:09:00 2026 +0000
 2 files changed, 5 insertions(+)
```

[`--amend`](https://git-scm.com/docs/git-commit) uses the current staged snapshot to replace
the tip of your branch. Here it includes both the new hobby and the spacing rule.
`Date:` shows the original author date, which this amend keeps. The time of the
new commit can differ. Check the result.

```terminal
$ git log --oneline -2
cab53b1 (HEAD -> main) Add reading to my hobbies
5841c42 Ignore my private notes
```

The new commit `cab53b1` sits directly above `5841c42`, the ignore rule. The old
`b0c7144` with the typo is no longer on this line of history. Its replacement has a
different hash because the message and snapshot changed.

::: tip
If you only forgot a file, stage it, inspect `git diff --staged` and use
`git commit --amend --no-edit` to keep the message. All staged changes go into that
replacement. To correct **only the message** while leaving unrelated staged work out,
use `git commit --amend --only -m "MESSAGE"` with your own message and no file names.
Use either form only on an unshared last commit.
:::

## "I want to undo my last commit, but keep the work" {#reset}

Suppose you want to reorganise your last local commit. Check `git log --oneline -2`
and `git status` first. For this exercise the last commit should be the unshared reading
change and the working tree should be clean. If you already pushed that change, skip
the reset and go to [the revert section](#revert).

`HEAD~1` names the first parent of `HEAD`, here the commit that added `.gitignore`.
[`git reset --soft`](https://git-scm.com/docs/git-reset) moves your current branch to the
specified commit, leaving the staging area and working files untouched. On some keyboards,
type `~` followed by <kbd>Space</kbd> to enter the tilde.

```terminal
$ git reset --soft HEAD~1
$ git status
On branch main
Your branch is ahead of 'origin/main' by 1 commit.
  (use "git push" to publish your local commits)

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	modified:   index.html
	modified:   style.css
```

Before the reset, both the staging area and the last commit contained the reading change.
Now `main` points back to the ignore rule. The staging area still contains both edited
files, so Git shows them as staged changes relative to the new `HEAD`. "Your branch is
ahead of 'origin/main' by 1 commit" refers to the ignore rule, which has not been pushed yet.

Inspect `git diff --staged`. You should see the reading line and the spacing rule.
Commit them together again to confirm you kept the work.

```terminal
$ git commit -m "Add reading to my hobbies"
[main dc4f482] Add reading to my hobbies
 2 files changed, 5 insertions(+)
```

The example hash changed again. A commit also includes metadata such as timestamps.
Check that the commit contains only the intended files, then push both local commits,
the ignore rule and the new hobby.

```terminal
$ git push
Enumerating objects: 10, done.
Counting objects: 100% (10/10), done.
Delta compression using up to 8 threads
Compressing objects: 100% (6/6), done.
Writing objects: 100% (7/7), 856 bytes | 856.00 KiB/s, done.
Total 7 (delta 2), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (2/2), completed with 2 local objects.
To https://github.com/your-username/my-page.git
   32cd9ea..dc4f482  main -> main
```

::: pitfall
**Avoid `git reset --hard` in this exercise.** It replaces the staging area and tracked files
with the target snapshot. It can destroy uncommitted edits and can even overwrite untracked
files that occupy paths it needs. Even finding an older commit cannot recreate edits that
existed only in your working folder.
:::

## "I want to undo a commit that is already on GitHub" {#revert}

The reading change is now on GitHub. Suppose you want to undo the **whole** commit.
Check `git status` for a clean working tree and read `git show HEAD`. In this example the
latest commit added both `Reading` and the spacing rule. To remove only the hobby, you
would edit the page and make a normal new commit instead.

For the exercise, reverse both changes with [`git revert HEAD`](https://git-scm.com/docs/git-revert).
If a VS Code tab opens with the message `Revert "Add reading to my hobbies"`, close the tab
to accept it and return to the terminal.

```terminal
$ git revert HEAD
[main 3189807] Revert "Add reading to my hobbies"
 2 files changed, 5 deletions(-)
```

Check that both edits are gone and `.gitignore` remains. The first entry in the log below
is the new commit that reverses the change. The second is the original one, still on
GitHub. Check the log before running the push shown underneath it.

```terminal
$ git log --oneline -3
3189807 (HEAD -> main) Revert "Add reading to my hobbies"
dc4f482 (origin/main, origin/HEAD) Add reading to my hobbies
5841c42 Ignore my private notes
$ git push
Enumerating objects: 7, done.
Counting objects: 100% (7/7), done.
Delta compression using up to 8 threads
Compressing objects: 100% (4/4), done.
Writing objects: 100% (4/4), 471 bytes | 471.00 KiB/s, done.
Total 4 (delta 2), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (2/2), completed with 2 local objects.
To https://github.com/your-username/my-page.git
   dc4f482..3189807  main -> main
```

To reverse an older ordinary commit, inspect it and substitute its hash in `git revert HASH`.
Later changes can cause a conflict. A merge commit needs an extra decision about which
parent to keep as the basis for comparison. See [the merge instructions](troubleshooting_EN.html#merge-parent)
before trying that on a separate branch.

::: pitfall
**A revert leaves the original history readable.** If you pushed a password, token or key,
revoke or rotate it immediately at the issuing service. For other private material, alert
the people responsible for it. Follow the [sensitive data steps](troubleshooting_EN.html#sensitive).
A later deletion cannot recall copies other people already have.
:::

## "I think I lost a commit" {#reflog}

You amended one commit and reset another. In this local repository, Git normally records
recent movements of `HEAD` in a **reflog**. This includes branch switches as well as commits.
Look in the same copy in which the change happened.

```terminal
$ git reflog -7
3189807 (HEAD -> main, origin/main, origin/HEAD) HEAD@{0}: revert: Revert "Add reading to my hobbies"
dc4f482 HEAD@{1}: commit: Add reading to my hobbies
5841c42 HEAD@{2}: reset: moving to HEAD~1
cab53b1 HEAD@{3}: commit (amend): Add reading to my hobbies
b0c7144 HEAD@{4}: commit: Add redaing to my hobbies
5841c42 HEAD@{5}: commit: Ignore my private notes
32cd9ea HEAD@{6}: pull: Fast-forward
```

Read from the bottom up. You can see the pull from Lesson 10, the ignore rule, the typo,
the amend, the reset, the new commit and the revert. `HEAD@{0}` is the newest record,
`HEAD@{1}` is the previous one. Those numbers change as you work.

Look for `Add redaing to my hobbies`. Inspect the candidate with `git show HASH`, replacing
`HASH` with **your own** hash. To keep a commit you need, give it a new branch name.
The example below is optional. Use an unused branch name and your own hash.
If you followed the exercise, the typo commit contains the hobby but lacks the spacing
change. That makes it easy to check whether you found the right version.

```terminal norun nocopy
$ git branch rescue b0c7144
```

`git branch` creates the name without switching branches or changing files. Use
`git show rescue` to inspect the saved commit, substituting your branch name if different.
Keep the branch until you have recovered
and verified everything you need. The reflog itself stays in this local copy. Cloning
the repository again will not bring it back.

[Git's reflog documentation](https://git-scm.com/docs/git-reflog) describes default expiry
thresholds of 90 days for entries in general and 30 days for entries unreachable from the
current tip. Settings and manual cleanup can change this. **There is no guaranteed recovery
period.** Look promptly and give a useful commit a branch name while it is still available.

## Which undo do I need? {#which}

::: figure id=fig-11-1
The first route discards only **unstaged** edits to a tracked file. The second keeps the
working file but resets its staging entry. For a commit, treat any form of sharing like
publishing on GitHub. The last route looks for a recent commit in this local copy.
:::

| Situation | Command | What to check |
|---|---|---|
| Discard unstaged edits to a tracked file | `git restore FILE` | Overwrites the working file from the staging area |
| Take a file from an older commit | `git restore --source HASH FILE` | Back up edits and check that the file existed there |
| Unstage a file | `git restore --staged FILE` | Keeps the working file |
| Skip an untracked file in routine adds | Put a pattern in `.gitignore` | Unstage a newly added file first |
| Fix the last commit's message or files | `git commit --amend` | Only before sharing. Inspect what is staged |
| Move back one commit, keeping the files | `git reset --soft HEAD~1` | Only before sharing. Check the first parent |
| Reverse a shared ordinary commit | `git revert HASH` | Start clean and inspect the entire change |
| Find a recent local commit | `git reflog` | Use the copy where you made the change |

::: trouble
**I used `--amend` or `reset` on a published commit, and now the push fails.** Stop before pulling
or force-pushing. A pull might bring back a change you intended to undo. A forced update
could remove other people's work from the shared branch. Back up edited files, inspect
`git status` and protect the current commit with a fresh local branch name. Follow the
[recovery steps for rewritten history](troubleshooting_EN.html#rewritten) to compare
the two histories and prepare a correction on top of the shared version.

**`git revert` stopped with a conflict.** Check `git status`. Resolve the files as in
[Lesson 6](lesson_06_EN.html), save and stage each resolved file, then run
`git revert --continue`. To cancel an in-progress revert, use `git revert --abort`.

**`error: commit ... is a merge but no -m option was given.`** Inspect the merge's
parents first. Only if parent 1 is the line of work you want to keep does
`git revert -m 1 HASH` reverse the merge relative to the right parent. The original
merge stays in history, so merging the same branch again may not restore those changes.
Check [which parent to use](troubleshooting_EN.html#merge-parent) before proceeding.
:::

## What you learned {#summary}

- Check the working folder, staging area and branch before deciding what to undo.
- `git restore FILE` replaces the working file from the staging area. `git restore --staged FILE`
  changes the staging area and keeps the working file.
- Ignore rules help prevent accidental adds. They cannot remove a file from earlier commits.
- Amend and reset only unshared commits. Reverse a shared change with a new commit.
- Use the local reflog promptly to find a misplaced commit, then give it a branch name.

| Command | What it does |
|---|---|
| `git restore --staged FILE` | Restores the staging entry from `HEAD` |
| `git restore --source HASH FILE` | Replaces a working file using the chosen commit |
| `git commit --amend -m "MESSAGE"` | Replaces the last commit using the staged snapshot and new message |
| `git reset --soft HEAD~1` | Moves the branch to the first parent without changing staged or working files |
| `git revert HASH` | Records an inverse change in a new commit |
| `git reflog` | Shows recent local movements of `HEAD` |

## Check yourself {#quiz}

```quiz
? You made a typo in your last commit message. The commit is unshared and you have staged nothing else. What is the simplest fix?
- [x] `git commit --amend -m "the right message"`
- [ ] `git revert HEAD`
- [ ] Edit a file and save it
> An amend replaces the branch tip. Since there are no other staged changes, the project snapshot stays the same.

? You want to undo the whole effect of an ordinary commit already on GitHub. What preserves the shared history?
- [ ] `git reset --soft HEAD~1`, then push
- [x] Use `git revert` with the commit's hash, check the result and push
- [ ] Use `git commit --amend`, then push
> A revert records a new commit. The original change and its reversal remain visible.

? In a repository with existing commits, `git add .` staged a new local notes file by mistake. How do you keep the file while leaving it out of routine commits?
- [x] Use `git restore --staged` on that file and add a matching rule to `.gitignore`
- [ ] Commit the file, then revert
- [ ] Do nothing because Git recognises private notes
> Unstaging keeps the new file out of this commit. The rule makes later routine adds skip it while it is untracked.

? Where would you look first for a local commit you just replaced with `--amend`?
- [ ] Nowhere, it is deleted at once
- [ ] In a fresh clone from GitHub
- [x] In `git reflog` in the original local copy
> Recent local movements of `HEAD` often show the previous hash. Entries expire and this log is not shared by a push.
```
