---
title: "Branches: try ideas safely"
lead: Try a new look for your page on a branch, switch between versions, then bring the change into your main line.
minutes: 40
needs: Lesson 4 (the `my-page` repository with three commits)
goals:
  - Understand what a branch is, and what `HEAD` means
  - Create a branch and switch between branches
  - Use `git merge` to bring a branch's work into `main`
  - Recognise a fast-forward merge and a merge commit
  - Delete a branch you have finished with
---

## Why branches? {#why}

Suppose you want to try a dark colour scheme for your page. You are not sure you will like it.
You could edit `style.css`, and if you do not like the result, try to undo it all. Or you could
work on a **branch**: a separate line of work where you can try anything, while `main` stays as it
was.

::: figure id=fig-05-1
A branch is a label pointing to a commit. At first, `main` and the new branch `dark-theme`
point to the same commit. After you commit on the new branch, only its label moves.
`HEAD` shows which branch you are on.
:::

Creating a branch just adds a name for an existing commit. The branches share the files and
history up to that point, so creating one is quick even in a large project. You keep using the
same working folder. **Commit your changes before switching** so they belong to the branch where
you made them.

## See your branches {#list}

Open `my-page` in VS Code and open a terminal, as before. Save any open files before
you run `git status`. Git can only see edits saved on disk. You should be on `main` with
“nothing to commit, working tree clean”. If it lists changes you meant to keep from Lesson 4,
finish that commit before continuing. Now list the local branches.

```terminal
$ git branch
* main
```

You have one branch, `main`. The `*` marks the branch you are on.

::: tip
VS Code shows the current branch in the bottom-left corner of the window, in the status bar. Glance
at it whenever you are not sure which branch you are on.
:::

## Create a branch and switch to it {#create}

```terminal
$ git switch -c dark-theme
Switched to a new branch 'dark-theme'
```

`git switch` switches branches. The `-c` option (“create”) creates the branch first.
Branch names cannot contain spaces. Use a hyphen `-` between words.

```terminal
$ git branch
* dark-theme
  main
```

You are now on `dark-theme`. Nothing else has changed yet: both branches point at the same commit.

## Try the dark theme {#dark}

Change the three highlighted colour values in `style.css`. As in Lesson 4, you can copy
the whole box and replace the contents of the file.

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
```

Save `style.css` and reload the page in your browser. If you closed the page, open the local
`index.html` as in Lesson 3. You should see the dark background. Commit the change on this branch.

```terminal
$ git add style.css
$ git commit -m "Try a dark theme"
[dark-theme 85f8f42] Try a dark theme
 1 file changed, 3 insertions(+), 3 deletions(-)
```

The prefix `[dark-theme ...]` confirms which branch moved. Your commit will have a different
hash from `85f8f42` here. Follow the branch names and messages in the examples.

## Switch back and forth {#switch}

Switch back to `main`. What colour do you expect the page to be?

```terminal
$ git switch main
Switched to branch 'main'
```

Look at `style.css` in VS Code, then reload the page. The original light colours are back.
Now switch again.

```terminal
$ git switch dark-theme
Switched to branch 'dark-theme'
```

Reload the page once more. The dark theme is back. With a clean working folder, switching
updates the tracked files to the versions saved on the branch you chose. Uncommitted changes
may come along or stop the switch if Git would overwrite them.

To see both branches in your history, ask `git log` for all branches:

```terminal
$ git log --oneline --all
85f8f42 (HEAD -> dark-theme) Try a dark theme
f952430 (main) Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

The labels in brackets show where each branch points. `HEAD -> dark-theme` means you are on
`dark-theme`. Look one line below it. `main` still points at the commit that added the colours.
If the log fills the terminal and you see `(END)`, press <kbd>q</kbd> to get back to the prompt.

::: keyidea
**`HEAD` means “where you are now”.** In these examples it points to the current branch, and
the branch points to a commit. When you commit, that branch moves forward. `HEAD` keeps pointing
to the same branch until you switch. If you see “detached HEAD” instead, follow
[these steps](troubleshooting_EN.html#detached) before continuing.
:::

::: trouble
**`error: Your local changes to the following files would be overwritten by checkout`.** The switch
stopped. Run `git status` and check which branch you are on. If you want the edits on this branch,
save, stage and commit them here before switching. For unwanted edits, remember that
`git restore style.css` discards **unstaged** edits to that file, keeping the version in the
staging area. Check `git diff style.css` before discarding anything.

**`fatal: a branch named 'dark-theme' already exists`.** You already made it. Switch to it without
`-c`: `git switch dark-theme`.

**`git switch` printed `M` and a file name before "Switched to branch", and the page stayed
dark.** You had not committed your change to that file, so it came with you to the other branch.
Switch back (`git switch dark-theme`), then `git add` and `git commit` the file there.
:::

## Bring the change into main: git merge {#merge}

You like the dark theme. To bring it into `main`, go to `main` and **merge** the branch into it:

```terminal
$ git switch main
Switched to branch 'main'
$ git merge dark-theme
Updating f952430..85f8f42
Fast-forward
 style.css | 6 +++---
 1 file changed, 3 insertions(+), 3 deletions(-)
```

`git merge dark-theme` means "bring the work of `dark-theme` into the branch I am on".

Look at `Updating f952430..85f8f42`. The old `main` commit is already in the history of
`dark-theme`, so Git can move `main` straight to `85f8f42` and update the files. This is a
**fast-forward**. There is no extra commit.

```terminal
$ git log --oneline
85f8f42 (HEAD -> main, dark-theme) Try a dark theme
f952430 Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

Both labels now point at the same commit.

## Tidy up: delete the branch {#delete}

The branch has done its job. Delete the label:

```terminal
$ git branch -d dark-theme
Deleted branch dark-theme (was 85f8f42).
```

Only the label goes. The commit "Try a dark theme" is part of `main` now, and stays.

::: trouble
**`error: the branch '...' is not fully merged`.** Here `-d` checks that the commits are already
in your current branch. Check `git branch` and `git log --oneline --graph --all`. If you want
this work in `main`, switch to `main` and merge it first. Avoid `-D` here. It bypasses the check
and can leave your work without a branch name.

Later, a branch may have an **upstream**, a branch it is set to track (Lesson 7). If it exists,
[`git branch -d`](https://git-scm.com/docs/git-branch) checks the upstream instead, so deletion
alone does not prove that the work reached `main`.
:::

## When both lines have moved on: a merge commit {#merge-commit}

What if each branch has commits the other one lacks? Moving `main` straight to the other
branch would leave out the commits unique to `main`, so a fast-forward is impossible.
Try this with a new branch for a list of hobbies.

```terminal
$ git switch -c add-hobbies
Switched to a new branch 'add-hobbies'
```

Add the highlighted lines to `index.html`, save, then commit.

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, I'm learning Git!</h1>
  <p>This is my first web page.</p>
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
$ git commit -m "Add a list of hobbies"
[add-hobbies b8140ac] Add a list of hobbies
 1 file changed, 5 insertions(+)
```

Now go back to `main` and change something else there: the page title, which browsers show on
the tab.

```terminal
$ git switch main
Switched to branch 'main'
```

The list has disappeared from `index.html`. It is still in the commit on `add-hobbies`.
On `main`, change the highlighted `<title>` line, save, then commit.

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, I'm learning Git!</h1>
  <p>This is my first web page.</p>
  <p>I like walking, photography and good coffee.</p>
</body>
</html>
```

```terminal
$ git add index.html
$ git commit -m "Change the page title"
[main 15e66cc] Change the page title
 1 file changed, 1 insertion(+), 1 deletion(-)
```

Both branches have moved on from the same starting point. `--graph` draws it:

```terminal
$ git log --oneline --graph --all
* 15e66cc (HEAD -> main) Change the page title
| * b8140ac (add-hobbies) Add a list of hobbies
|/
* 85f8f42 Try a dark theme
* f952430 Add colours with a style sheet
* 358630b Add a sentence about me
* c50e3a0 Add my first web page
```

Read it from the bottom up. Four shared commits lead to `85f8f42`, then the line splits.
One branch changes the title, the other adds hobbies. The `*` symbols in this graph mark
commits. Here it is `HEAD -> main` that tells you which branch you are on.

Read this before entering the merge command. With the editor from Lesson 2, Git normally opens
a `MERGE_MSG` tab in VS Code with the message `Merge branch 'add-hobbies'`. The terminal may say
“hint: Waiting for your editor to close the file...”. **Close that tab** with the × to accept
the message. Click back in the terminal. If the merge already finished and no tab opened, go on
to the log.

```terminal
$ git merge add-hobbies
Auto-merging index.html
Merge made by the 'ort' strategy.
 index.html | 5 +++++
 1 file changed, 5 insertions(+)
```

“Auto-merging index.html” shows Git trying to combine the edits. “Merge made” confirms that
it worked. Git compared both versions with the shared starting point. Since the changes were
far apart, it combined them automatically and recorded a **merge commit**. `ort` is the merge
strategy shown here. Older versions of Git may say `recursive`.

```terminal
$ git log --oneline --graph
*   618e8f4 (HEAD -> main) Merge branch 'add-hobbies'
|\
| * b8140ac (add-hobbies) Add a list of hobbies
* | 15e66cc Change the page title
|/
* 85f8f42 Try a dark theme
* f952430 Add colours with a style sheet
* 358630b Add a sentence about me
* c50e3a0 Add my first web page
```

Follow the two lines down from `618e8f4`. They lead to its **parents**, the two commits it
joins, `15e66cc` and `b8140ac`. Open `index.html` to check that both the new title and the
hobbies are there.

::: figure id=fig-05-2
On the left, `main` is behind the other branch. A fast-forward moves `main` to the same
commit. On the right, each branch has a commit the other lacks. A merge commit joins them.
:::

Delete the finished branch:

```terminal
$ git branch -d add-hobbies
Deleted branch add-hobbies (was b8140ac).
```

::: trouble
**The terminal says "Waiting for your editor to close the file..." and nothing happens.** Git is
waiting for you to close the `MERGE_MSG` tab in VS Code. Find the tab and close it.

**`error: there was a problem with the editor 'code --wait'`.** Git could not use VS Code.
One possible cause is a missing `code` command. On a Mac, do Lesson 2, Step 2, item 3.
On Windows and Linux, close VS Code completely and open it again.
Once `code` works, run `git status`. If Git says you are still merging and all conflicts are
fixed, type `git commit` and close the tab that opens.

**The terminal filled with a strange screen with `~` down the left side.** Git opened the editor
Vim, possibly because the `core.editor` setting from Lesson 2 is missing. Press
<kbd>Esc</kbd>, type `:wq` and press <kbd>Enter</kbd> to accept the message and finish the merge.
Then set the editor: `git config --global core.editor "code --wait"`.

**The terminal shows `GNU nano` at the top.** Git opened the nano editor. If you have not
changed the message, press <kbd>Ctrl</kbd>+<kbd>X</kbd> to accept it and finish the merge.
Then set the editor as above.
:::

## Try it: branches in pictures {#try}

The demo starts with `main` at `c1`. It models the history only, so nothing here changes
your project. The demo accepts short names such as `idea-2`. Real Git accepts a
[wider range of branch names](https://git-scm.com/docs/git-check-ref-format).
Try these steps in order.

1. Click **Commit** twice on `main`. Leave the name `idea` and click **New branch and switch**.
   Commit twice more. Select `main` and click **Switch**, then **Merge into current branch**
   with `idea` selected. Both labels reach `c5` by fast-forward.
2. Commit once on `main`. Switch to the existing `idea` and commit once there. Switch back to
   `main` and merge `idea` again. Look for `c8`, with two parents.
3. Merge `idea` once more. “Already up to date.” means `main` already contains all of `idea`.
   The labels can point at different commits even when there is nothing left to merge.

::: widget name=branch-graph
This model shows a repository's history. The green circle marks the current commit.
`HEAD ->` marks your current branch.
:::

## What you learned {#summary}

- A **branch** is a movable label on a commit. In these examples `HEAD` points at the current branch.
- Committing moves that branch. Switching changes which branch is current and updates tracked files.
- `git merge BRANCH` brings work into the current branch. With the default settings, Git
  **fast-forwards** when the current commit is in the other branch's history and the other branch
  is ahead. If each side has its own commits, a **merge commit** joins them.
- If all the work is already included, Git has nothing to merge.
- `git branch -d` removes a branch name. The commits you merged into `main` stay in its history.

| Command | What it does |
|---|---|
| `git branch` | Lists local branches. `*` marks the one you are on |
| `git switch -c NAME` | Creates a branch and switches to it |
| `git switch NAME` | Switches to an existing branch |
| `git merge NAME` | Brings branch `NAME` into the current branch |
| `git branch -d NAME` | Deletes a branch that has been merged |
| `git log --oneline --graph --all` | Draws the history, including all branches |

## Check yourself {#quiz}

```quiz
? What is a branch in Git?
- [ ] A full copy of all your files in another folder
- [x] A label that points at a commit and moves forward when you commit on it
- [ ] A backup on GitHub
> Two names can point to one commit. Creating the second name does not copy the files or create a new commit.

? Just before the first merge, you are on `main`. What does `git merge dark-theme` do?
- [ ] `main`'s work is copied into `dark-theme`
- [x] The work of `dark-theme` is brought into `main`
- [ ] The two branches are swapped
> You merge *into* the branch you are on. Switch to `main` first, then merge the other branch.

? With the default settings, when does merging two branches require a merge commit?
- [ ] Always
- [ ] When the branch has more than one commit
- [x] When each branch has commits missing from the other
> If the incoming branch is simply ahead, Git can fast-forward by one commit or by many. When the histories have split, a merge commit records both parents.

? After `git branch -d dark-theme`, what happens to the commit "Try a dark theme"?
- [x] It stays, because it is part of `main`
- [ ] It is deleted
- [ ] It moves to a new branch
> After this fast-forward, both names point to the same commit. Removing `dark-theme` leaves `main` pointing to it.
```
