---
title: Saving changes and looking back
lead: Change your page, see exactly what changed, save more snapshots, look back at old ones, and throw away a change you do not want.
minutes: 40
needs: Lesson 3 (the `my-page` repository with one commit)
goals:
  - See what you changed with `git diff`
  - Stage related changes with `git add .` and save them in one commit
  - List your history in short form and look inside one commit
  - Check the source of `git restore` before discarding an unwanted, unstaged edit
  - Write commit messages that help you later
---

## Pick up where you left off {#start}

Open your project in VS Code: **File** > **Open Folder...**, choose `my-page`. Then open a terminal
(**Terminal** > **New Terminal**) and check that everything is as you left it:

```terminal
$ git status
On branch main
nothing to commit, working tree clean
```

Here “working tree clean” means Git has no changes to report. Check that you are in `my-page`
on `main`. If you see work of your own, pause and keep it safe before following the example.
Use `git log --oneline` to check for the first commit, “Add my first web page”.

::: tip
VS Code remembers the folders you opened. **File** > **Open Recent** gets you back to `my-page`
quickly next time.
:::

## Change your page {#edit}

Add one sentence to `index.html`. The example shows the whole file and highlights the new line.
Keep the sample text so you can compare your changes with the output below.

If you followed Lesson 3 exactly and have no other edits to keep, click **Copy**, then click in
`index.html` in VS Code. Press <kbd>Ctrl</kbd>+<kbd>A</kbd> and <kbd>Ctrl</kbd>+<kbd>V</kbd>
(<kbd>Cmd</kbd>+<kbd>A</kbd> and <kbd>Cmd</kbd>+<kbd>V</kbd> on a Mac). If you have customised
the page, insert only the highlighted line. When you type `<p>`, VS Code may
supply the closing `</p>` automatically. Save the file before checking it in Git.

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
  <p>I like walking, photography and good coffee.</p>
</body>
</html>
```

Ask Git what it sees:

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

Git reports `index.html` as **modified** under “Changes not staged for commit”. The copy saved
in your working folder differs from the version in the staging area. Here the staged version
still matches the last commit.

## See exactly what changed: git diff {#diff}

`git status` lists the files. For a tracked file, `git diff` compares the version in the staging
area with the one on disk. What line do you expect to see added?

```terminal
$ git diff
diff --git a/index.html b/index.html
index 800ba6d..7baeae6 100644
--- a/index.html
+++ b/index.html
@@ -7,5 +7,6 @@
 <body>
   <h1>Hello, I'm learning Git!</h1>
   <p>This is my first web page.</p>
+  <p>I like walking, photography and good coffee.</p>
 </body>
 </html>
```

Read the output in three parts.

::: figure id=fig-04-2
A `git diff` has a header and a block of file contents. Inside the block, `+` marks an added line,
`-` a removed line and a space a line that stayed the same. Git includes these unchanged lines to
show where the edit belongs.
:::

- The header names the file. `---` and `+++` label the two versions. The short codes on the
  `index` line identify file contents, not the commits you will look up later.
- `@@ -7,5 +7,6 @@` gives the ranges of the displayed block. The old version starts at line 7
  and shows 5 lines. The new one starts at line 7 and shows 6.
- Three unchanged lines follow. Then `+` marks the new paragraph at line 10 in the new file.
  The two closing lines are unchanged. Count them to check the ranges.

Colours can vary. Look at the first character of each content line. If you replace a sentence,
you will usually see the old line with `-` and the replacement with `+`.

::: tip
To [review the change in VS Code](https://code.visualstudio.com/docs/sourcecontrol/overview), choose **Source Control** in the bar on the left,
then `index.html` under **Changes**. The editor can show the two versions side by side or
inline. Return to the file list by choosing **Explorer**.
:::

::: trouble
**`git diff` prints nothing.** Save the editor tab with <kbd>Ctrl</kbd>+<kbd>S</kbd>
(<kbd>Cmd</kbd>+<kbd>S</kbd> on a Mac). Check `git status`. An untracked file is normally
absent from a plain diff. If you already ran `git add`, use `git diff --staged` to compare the
last commit with the prepared snapshot. It is possible to have both staged and unstaged edits
to one file. [Git’s diff guide](https://git-scm.com/docs/git-diff) describes both comparisons.

**The bottom line shows `:` or `(END)`.** Git may be showing the output in a page viewer. Press
<kbd>q</kbd> to return to the prompt.
:::

## Save the change {#commit}

Type these commands one at a time. The **Copy** button copies both.
After the first, try `git diff` and then `git diff --staged`.
If the sentence was your only edit, the first comparison is empty and the second shows the
added sentence. Check that it is the only staged change before running the commit command.

```terminal
$ git add index.html
$ git commit -m "Add a sentence about me"
[main 358630b] Add a sentence about me
 1 file changed, 1 insertion(+)
```

You now have two commits. If you review the first snapshot, it still contains the original page.

## Add a second file {#css}

Create `style.css` beside `index.html` using **New File...** in the **Explorer**. The CSS file
will set the colours, font and width of the page. Paste the following text and save it.

```file style.css
body {
  font-family: sans-serif;
  max-width: 40em;
  margin: 2em auto;
  padding: 0 1em;
  background: #fdfaf3;
  color: #222;
}

h1 {
  color: #2a6f97;
}
```

Now open `index.html` and add the highlighted line inside `<head>`. Its `href="style.css"` tells the
browser where to find the style sheet. Save both files.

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
</body>
</html>
```

Reload the browser tab (<kbd>F5</kbd>, or <kbd>Cmd</kbd>+<kbd>R</kbd> on a Mac). Expect a cream
background, a blue heading and a column of text that stays near the middle on a wide screen.
If nothing changes, check the filenames, their case and the link in the saved HTML.

Before you run the next command, predict which file Git already knows about.

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	style.css

no changes added to commit (use "git add" and/or "git commit -a")
```

`index.html` is modified. `style.css` is new and untracked. Together they make one change.
Without the CSS file the link would point to a missing file. Without the link the page would
not use the new styles.

**Check the scope before adding files.** The dot in `git add .` means the current folder. This
command also covers its subfolders, including new files, edits and deletions. Git normally skips
ignored untracked files. A hidden file can still be added. See [Git’s rules for adding files](https://git-scm.com/docs/git-add).

Use `pwd` to confirm that you are in `my-page`. Check `git status --untracked-files=all` to see
individual files inside new folders. Review both files, including the new CSS file that plain
`git diff` omits. If there are other files such as `.DS_Store`, stage just the two intended
files with `git add index.html style.css` and then check `git status`. Run the example below
only when every change in the folder belongs in this commit.

```terminal
$ git add .
$ git status
On branch main
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	modified:   index.html
	new file:   style.css
```

Read the entire “Changes to be committed” list, even if you added files by name. Earlier
staged changes would still be included. Only `index.html` and `style.css` should be listed
here. Review `git diff --staged`. Expect one link in the HTML and 12 lines of CSS, including
the blank line. That accounts for all 13 insertions in the next result. Stop if you see any
private information or unrelated changes.

```terminal
$ git commit -m "Add colours with a style sheet"
[main f952430] Add colours with a style sheet
 2 files changed, 13 insertions(+)
 create mode 100644 style.css
```

## Look back at your history {#oneline}

`git log` shows a lot for each commit. Add `--oneline` for one line each:

```terminal
$ git log --oneline
f952430 (HEAD -> main) Add colours with a style sheet
358630b Add a sentence about me
c50e3a0 Add my first web page
```

In this history the newest commit comes first. Each line starts with a short hash. You may
also see labels such as `(HEAD -> main)`. After that comes the subject, the first line of
each message here. Your hash values will usually be different.

::: figure id=fig-04-1
These three commits form a chain. Each refers to a snapshot. The second points back to the
first and the third to the second. The first has no parent. Here `main` points to the third
commit and `HEAD` tells us that we are on `main`.
:::

Find “Add a sentence about me” in **your own** list. Type `git show` followed by a space and
the short hash on that line. Replace `358630b` in the example. Copying the whole command
from this page would use the example’s hash.

```terminal nocopy
$ git show 358630b
commit 358630b7b7a64b3326a6d4c22d224a02ffaaf8a9
Author: Your Name <12345678+your-username@users.noreply.github.com>
Date:   Thu Nov 5 10:05:00 2026 +0000

    Add a sentence about me

diff --git a/index.html b/index.html
index 800ba6d..7baeae6 100644
--- a/index.html
+++ b/index.html
@@ -7,5 +7,6 @@
 <body>
   <h1>Hello, I'm learning Git!</h1>
   <p>This is my first web page.</p>
+  <p>I like walking, photography and good coffee.</p>
 </body>
 </html>
```

For this single-parent commit, `git show` displays the commit details and a diff against its
parent. The new paragraph appears. The style sheet does not, because it came in the next
commit. Reading the diff leaves your current files alone.

::: tip
Use enough of the hash to identify one object in your repository. The length you need can
change as the project grows. Copy the abbreviation from `git log --oneline`, or use the full
hash from `git log` if the short form is ambiguous.
:::

::: trouble
**`fatal: ambiguous argument '358630b': unknown revision or path not in the working tree`.**
Git cannot resolve that name here. Check the folder with `pwd`. Then run `git log --oneline`
and use the hash next to your own commit message.

**The output pauses with `:` at the bottom.** Use <kbd>Space</kbd> for the next screen and
<kbd>q</kbd> to return to the prompt. To make the panel taller, drag its top edge up.
:::

## Throw away a change you do not want: git restore {#restore}

Try this only with the practice file. First check that `git status` reports a clean working tree
and your last commit contains the page you want to keep. In `index.html`, change the heading
and delete the sentence about yourself. Save the file as shown. Leave these edits unstaged.

```file index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Oops, I broke it</h1>
  <p>This is my first web page.</p>
</body>
</html>
```

```terminal
$ git status
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   index.html

no changes added to commit (use "git add" and/or "git commit -a")
```

**Check what you would lose first.** Run `git diff -- index.html` and look for the changed
heading and deleted paragraph. Then run `git diff --staged -- index.html`. It should print
nothing here. If the results differ or you see anything you want to keep, stop.
Save a separate copy outside the project before deciding what to discard.

By default, [git restore](https://git-scm.com/docs/git-restore) copies the version from the
staging area into the working file. In this example that version matches the last commit.
The next command replaces **all** unstaged edits in this file. Run it only if you are happy to
lose the practice edits.

```terminal
$ git restore index.html
$ git status
On branch main
nothing to commit, working tree clean
```

Look at `index.html` in VS Code. The original heading and your sentence are back. The commit
history has not changed.

::: pitfall
If you had staged a new heading and then edited it again, `git restore index.html` would put
the staged heading back. Git may have no copy of the later edit. In our exercise the status is clean because we had left nothing
staged and had made no other edits.
:::

## Write messages your future self will thank you for {#messages}

Imagine looking for the change that fixed a missing style sheet. Which subject line would
help you find it in a list of commits?

- **Say what the commit does.** Start with a verb, as in “Fix the link to the style sheet”.
- **Keep the first line short.** Around 50 characters is [Git’s writing guideline](https://git-scm.com/docs/git-commit),
  not a limit. Give more detail below a blank line if needed.
- **Group changes by purpose.** The CSS file and its HTML link belong together. A separate
  spelling fix could have its own commit.

| Not so helpful | Helpful |
|---|---|
| `update` | `Add a list of hobbies` |
| `stuff` | `Fix the spelling of "photography"` |
| `changes to index and css` | `Add colours with a style sheet` |

## What you learned {#summary}

- `git diff` shows unstaged changes to tracked files. `git diff --staged` shows what you are
  about to commit.
- `git add .` can stage changes throughout the current folder and its subfolders. Check
  `git status` before and after adding.
- `git log --oneline` gives a short history. Use your own hash in `git show HASH`.
- `git restore FILE` replaces the working file with the staged version. Check what you will
  lose first.
- A good message explains the purpose of the change.

| Command | What it does |
|---|---|
| `git diff` | Compares the staging area with the working files Git tracks |
| `git diff --staged` | Compares the last commit with the staging area |
| `git add .` | Stages new, modified and deleted files from here down, skipping ignored new files |
| `git log --oneline` | Lists commits with a short hash and subject |
| `git show HASH` | Shows a commit and its changes |
| `git restore FILE` | Replaces the working file with the version in the staging area |

## Check yourself {#quiz}

```quiz
? In `git diff`, look just below the `@@` header. What does `+` at the start of a content line mean?
- [ ] A line that is important
- [x] A line that was added
- [ ] A line that will be deleted when you commit
> Inside that block, `+` marks an addition and `-` a removal. The `+++` and `---` lines in the file header identify versions of the file.

? You edit only `index.html`, save it and run `git add index.html`. Without further edits, why is `git diff` empty?
- [x] `git diff` compares the working file with the staged version. They now match.
- [ ] `git add` saved the commit already
- [ ] The change was lost
> `git diff --staged` still shows the change compared with the previous commit. No new commit has been made yet.

? You want to look at what a commit from yesterday changed. Which command?
- [ ] `git status`
- [ ] `git diff`
- [x] `git show` followed by the commit's hash
> Find the commit’s own hash in `git log --oneline`. Substitute it for `HASH` in `git show HASH` to inspect the change without editing your files.

? You fixed a broken link to the style sheet and made no other changes. Which message describes the commit best?
- [ ] `fixed stuff`
- [x] `Fix the link to the style sheet`
- [ ] `Changed index.html, style.css and README.md and fixed the title`
> The second tells you what was fixed. The first is vague and the third reports work you did not do.
```
