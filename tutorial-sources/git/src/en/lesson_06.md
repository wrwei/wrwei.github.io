---
title: Merge conflicts, calmly
lead: Make a merge conflict on purpose, read what Git is asking you, resolve it in VS Code, and finish the merge.
minutes: 30
needs: Lesson 5 (branches and merging)
goals:
  - Understand why conflicts happen and why they are normal
  - Read the conflict markers Git writes into a file
  - Resolve a conflict in VS Code and finish the merge
  - Stop a merge you do not want to finish, with `git merge --abort`
---

## What is a conflict? {#what}

In Lesson 5, Git combined two branches by itself, because they changed different parts of
`index.html`. But what if both branches change **the same line**, in different ways? Git cannot
know which version you want, so it stops and asks you. That is a **merge conflict**.

Both commits are still there. Git has paused before making the merge commit, so you can
review the conflicting changes and choose what the finished file should say. Let's practise
with one heading.

## Make a conflict on purpose {#make}

Open `my-page` in VS Code and open a terminal. Run `git status`. Start on `main` with
“nothing to commit, working tree clean”. Finish any outstanding edits first.
Now create a branch for the heading.

```terminal
$ git switch -c new-heading
Switched to a new branch 'new-heading'
```

In `index.html`, change the `<h1>` line as shown. This is the heading on the page.
Leave the browser tab title, `<title>About me</title>`, alone. Save, then commit.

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
$ git commit -m "Change the heading"
[new-heading e54afda] Change the heading
 1 file changed, 1 insertion(+), 1 deletion(-)
```

Switch back to `main`. The original heading, “Hello, I'm learning Git!”, returns.
Change **that same line** to “Hello and welcome!”, save, then commit.

```terminal
$ git switch main
Switched to branch 'main'
```

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello and welcome!</h1>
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
$ git commit -m "Make the heading friendlier"
[main 822c471] Make the heading friendlier
 1 file changed, 1 insertion(+), 1 deletion(-)
```

Both branches started with the same heading. Each replaced it with different text. You are
on `main`, so its heading is the **current** one. The heading on `new-heading` is **incoming**.
Try the merge.

```terminal
$ git merge new-heading
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.
```

“Auto-merging” tells you which file Git tried to combine. This time you see “CONFLICT”
instead of “Merge made”. The merge is **in progress**. No merge commit has been made yet.
On Windows, the Git Bash prompt may show `(main|MERGING)`.

## See what Git needs from you {#status}

As always, `git status` explains:

```terminal
$ git status
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

Under “Unmerged paths”, `both modified` means both sides edited `index.html` and Git could
not combine the edits automatically. The hints give you two choices. You can resolve the
conflict, `git add` the file and run `git commit`. Or you can cancel this merge.

## The emergency exit: git merge --abort {#abort}

Before editing the file, try cancelling this merge. [`git merge --abort`](https://git-scm.com/docs/git-merge)
tries to restore the state just before the merge. This is why we started with a clean working
folder. Git cannot always restore changes that were uncommitted when the merge started, and you
may lose edits made while resolving a conflict.

```terminal
$ git merge --abort
$ git status
On branch main
nothing to commit, working tree clean
```

Check `index.html`. On `main` the heading says “Hello and welcome!” again.
`new-heading` still holds its own commit. Start the merge again.

```terminal
$ git merge new-heading
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.
```

The same conflict, ready for you to solve.

## Read the conflict {#markers}

Open `index.html` in VS Code. Compare what you see with the example below. The default
conflict markers separate the two versions. Git has already written them into your file.

```file index.html check
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
<<<<<<< HEAD
  <h1>Hello and welcome!</h1>
=======
  <h1>Welcome to my page!</h1>
>>>>>>> new-heading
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

::: figure id=fig-06-1
Anatomy of a conflict. Between `<<<<<<< HEAD` and `=======` is your version: the branch you are
on, here `main`. Between `=======` and `>>>>>>> new-heading` is the version from the branch you
are merging in. Everything outside the markers was combined without trouble.
:::

The whole marked block, from `<<<<<<< HEAD` through `>>>>>>> new-heading`, will become
one heading. Some Git settings show an extra section before `=======`. It starts with
`|||||||` and shows the original heading for comparison. Remove this section too when
you edit by hand.

In the ordinary file editor, VS Code usually highlights the two versions and shows
[links above the conflict](https://code.visualstudio.com/docs/sourcecontrol/merge-conflicts).

- **Accept Current Change** keeps the heading from `main`.
- **Accept Incoming Change** keeps the heading from `new-heading`.
- **Accept Both Changes** keeps both in sequence. Here you would get two `<h1>` headings.
- **Compare Changes** lets you inspect both versions before choosing.

You may also see **Resolve in Merge Editor**. For this one line you can stay in the ordinary
editor. If the links are missing, edit the marked block by hand.

## Resolve it {#resolve}

For this exercise, keep “Welcome to my page!”. Click **Accept Incoming Change** or
edit by hand. Save the file and check it against this example. There should be just one
`<h1>` line and no conflict markers.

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

In your own projects, you can also write a third version. Git records the version you save
and stage. In this example you chose the incoming heading, but the merge will still include
the history of **both** branches.

::: trouble
**I clicked the wrong link.** Press <kbd>Ctrl</kbd>+<kbd>Z</kbd> (<kbd>Cmd</kbd>+<kbd>Z</kbd> on a
Mac) to undo it, or edit the file by hand until it looks like the one above.
:::

::: pitfall
`git add` will accept a file that still contains conflict markers. Before staging, search
`index.html` with <kbd>Ctrl</kbd>+<kbd>F</kbd> (<kbd>Cmd</kbd>+<kbd>F</kbd> on a Mac)
for `<<<<<<<`, `=======` and `>>>>>>>`. Reload your local page and check the heading too.
:::

Stage the saved file to mark it as resolved.

```terminal
$ git add index.html
$ git status
On branch main
All conflicts fixed but you are still merging.
  (use "git commit" to conclude merge)

Changes to be committed:
	modified:   index.html
```

“All conflicts fixed but you are still merging.” Git has a staged result for every
conflicted file. Check it with `git diff --staged`. In this exercise the heading changes
from “Hello and welcome!” to “Welcome to my page!”. If you see `(END)`,
press <kbd>q</kbd>. If you spot a mistake, correct it, save and run `git add index.html` again.

Run `git commit` without `-m`. With the settings from Lesson 2, VS Code opens
`COMMIT_EDITMSG`. Keep the first line, `Merge branch 'new-heading'`. The lines starting
with `#` are notes that Git leaves out of the message. You can ignore any mention of
`git update-ref`. Close the tab to accept the message, then click back in the terminal.

```terminal
$ git commit
[main 10984c7] Merge branch 'new-heading'
```

```terminal
$ git log --oneline --graph -4
*   10984c7 (HEAD -> main) Merge branch 'new-heading'
|\
| * e54afda (new-heading) Change the heading
* | 822c471 Make the heading friendlier
|/
*   618e8f4 Merge branch 'add-hobbies'
|\
```

`-4` limits the log to four commits. The lines at the bottom continue to earlier commits.
Trace the two lines from `10984c7` to the commits with the competing headings.
Both are in the history of `main`. Now delete the finished branch.

```terminal
$ git branch -d new-heading
Deleted branch new-heading (was e54afda).
```

::: trouble
**`fatal: cannot switch branch while merging`**,
`error: Merging is not possible because you have unmerged files`, or
`fatal: You have not concluded your merge (MERGE_HEAD exists)`. A merge is still in progress.
Finish it (fix the file, `git add`, `git commit`) or stop it with
`git merge --abort`. Avoid `git merge --quit` here. It forgets the merge but leaves the
working folder and staging area as they are.

**The page shows `<<<<<<< HEAD` in the browser.** Check the file for leftover markers.
Keep just the heading you want, remove the markers, save and run `git add index.html`.
If the merge is still in progress, `git commit` finishes it. If you already committed the
merge, record the correction with `git commit -m "Remove conflict markers"`.
:::

## Fewer conflicts {#fewer}

These habits make conflicts easier to prevent or resolve.

- **Keep commits small** so each change is easier to understand.
- **Merge often**, so branches do not drift apart for weeks.
- When you work with others, **get their latest work before you start** (Lesson 9) and agree who
  works on which part.

## What you learned {#summary}

- A **merge conflict** happens when Git cannot combine changes automatically. Two different
  edits to one line are a common example. Another is deleting a file on one side while editing
  it on the other.
- In this text conflict, `<<<<<<< HEAD` to `=======` is the current version. The incoming one
  is between `=======` and `>>>>>>> new-heading`.
- Choose or write the result, remove the markers, save and check the file. Run `git add` for each
  resolved file, then finish with `git commit`.
- `git merge --abort` cancels a merge in progress. Start with a clean working folder.

| Command | What it does |
|---|---|
| `git status` | During a merge: shows which files have conflicts |
| `git add FILE` | Marks a file's conflict as resolved |
| `git diff --staged` | Compares your staged result with the current commit |
| `git commit` | Finishes the merge, with Git's ready-made message |
| `git merge --abort` | Cancels the merge and tries to restore the previous state |

## Check yourself {#quiz}

```quiz
? What caused the merge conflict in this lesson?
- [ ] The fact that both branches edited the same file
- [x] The two branches replaced the same heading with different text
- [ ] One branch had more than one commit
> In Lesson 5, Git combined edits to the title and hobbies in one file. Here both edits competed for the same line.

? In this merge, which version is between `<<<<<<< HEAD` and `=======`?
- [x] The version from the branch you are on
- [ ] The version from the branch you are merging in
- [ ] The version from the last commit both branches share
> `HEAD` means where you are now, so it is your current branch's version. The incoming one is below the `=======`.

? You fixed and saved the file. What are the next two steps?
- [ ] `git merge` again, then `git push`
- [x] `git add` the file, then `git commit`
- [ ] `git restore` the file, then `git commit`
> `git add` stages your chosen result and marks the file as resolved. `git commit` records that result with both parents.

? You are halfway through a conflict and want to start again later. Which command?
- [ ] `git restore .`
- [ ] `git branch -d`
- [x] `git merge --abort`
> You started with a clean working folder. Aborting lets you retry from the two original commits, but you may lose work done while resolving the conflict.
```
