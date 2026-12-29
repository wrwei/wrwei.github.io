---
title: "Working from two places: pull, push, clone"
lead: Edit your README on GitHub, bring the change home and recover from a rejected push. Then try working with a second copy of your project.
minutes: 40
needs: Lessons 7 and 8 (`my-page` on GitHub)
goals:
  - Bring commits from GitHub into your current branch with `git pull`
  - Explain why a push can be rejected and combine both sets of changes
  - Make a separate local copy of a repository with `git clone`
  - Follow a daily routine for sharing work
---

## Why pull? {#why}

In Lesson 7 you sent commits *to* GitHub with `git push`. Your branch on GitHub can also
change while you are away. You might edit a file on the website, push from another computer
or share the branch with someone who pushes their work.

You can try this with one computer. Open `my-page` in VS Code. Before you start, check
`git status`. You should be on `main` with a clean working tree and no commits waiting to
be pushed. If you see unfinished work, save and review it before continuing.

In Lesson 7, `git push -u origin main` paired your local `main` with `main` on `origin`.
The branch your local branch tracks is its **upstream**. That pairing tells `git pull`
where to look for changes while you are on `main`.

## A change made on GitHub {#web-edit}

Use [GitHub's file editor](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)
to add a link to your README.

::: where github
1. On your `my-page` repository page, check that the selected branch is `main`. Click
   `README.md` in the list of files.
2. In the upper-right corner of the file view, click the pencil icon.
3. Add a blank line at the end, then add `See it live: https://your-username.github.io/my-page/`.
   Replace `your-username` with your GitHub username.
4. Click **Commit changes...**. Use `Update README.md` as the commit message. Choose to commit
   directly to `main` in this practice repository and click **Commit changes**. Check that the
   new line appears on GitHub.
:::

<!-- replay:
gh-web-edit your-username/my-page main README.md "Update README.md" <<'EOF'
# My page

My first project with Git and GitHub: a small personal web page.

See it live: https://your-username.github.io/my-page/
EOF
-->

Back in VS Code, look at `README.md`. The new line is still missing from your local file.
What does Git know about it?

```terminal
$ git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

"Your branch is up to date with 'origin/main'" means your `main` agrees with `origin/main`.
The latter is a **remote-tracking branch**, a local record of where Git last saw `main` on `origin`. Here the two still agree
because that record has not been refreshed since the web edit. `git status` compares the
local records without asking GitHub.

If you already see "Your branch is behind 'origin/main' by 1 commit", VS Code may have
**fetched** the commit in the background. A fetch updates `origin/main` while leaving your
local `main` and the file you are editing alone. Continue with `git pull` in either case.

```terminal
$ git pull
remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Compressing objects: 100% (3/3), done.
remote: Total 3 (delta 0), reused 3 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 441 bytes | 441.00 KiB/s, done.
From https://github.com/your-username/my-page
   a478f84..0399de7  main       -> origin/main
Updating a478f84..0399de7
Fast-forward
 README.md | 2 ++
 1 file changed, 2 insertions(+)
```

There are two steps in this pull.

1. **Fetch.** Git downloads the new objects it needs. The line with `main -> origin/main`
   shows your local record moving from `a478f84` to `0399de7`. If the commit was fetched
   earlier, you may see only the second step. Your hashes and transfer details will differ.
2. **Integrate.** Your `main` has no work of its own since the two branches last agreed.
   Git simply moves `main` forward to that same new commit, a `Fast-forward` as in Lesson 5.
   Look at `README.md` in VS Code again. The blank line and the link explain the 2 insertions.

::: keyidea
**`git status` checks local information.** Use `git fetch` to refresh your view of the remote.
Use `git pull` when you also want to bring the upstream changes into your current branch.
:::

## When both sides have changed {#diverged}

Now make a second change on GitHub and a different change on your computer.
This time, deliberately **leave out the pull** between them.

::: where github
Edit `README.md` on GitHub again. Add a blank line and then `Made while learning Git.` at
the end. Use the message `Update README.md` and commit directly to `main`.
:::

<!-- replay:
gh-web-edit your-username/my-page main README.md "Update README.md" <<'EOF'
# My page

My first project with Git and GitHub: a small personal web page.

See it live: https://your-username.github.io/my-page/

Made while learning Git.
EOF
-->

On your computer, add `Cooking` to the list of hobbies in `index.html` and save the file.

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
  </ul>
</body>
</html>
```

Stage the page, commit it and try to push. This push is expected to fail.

```terminal
$ git add index.html
$ git commit -m "Add cooking to my hobbies"
[main 2a80ae8] Add cooking to my hobbies
 1 file changed, 1 insertion(+)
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

The important part is `[rejected]`. Both commits are safe. GitHub's `main` has the README
edit. Your `main` has the cooking edit. Neither commit follows the other. The branches have
**diverged**.

An ordinary push can move the remote branch forward only if its current commit is already
in the history you are sending. Moving it straight to your cooking commit would leave the
README edit out of that history. Git stops the push to protect it. If a background fetch
already downloaded the README commit, the message may say `(non-fast-forward)` instead of
`(fetch first)`. In this exercise both have the same cause.

::: figure id=fig-09-2
The web edit W and local edit L share a starting point. After a pull creates the merge
commit M, both W and L are in M's history. The next push can move GitHub's branch from W to M.
:::

Run `git pull`. With the merge setting from Lesson 2, Git can combine these edits automatically.
It may open a `MERGE_MSG` tab in VS Code with a message such as
"Merge branch 'main' of https://github.com/your-username/my-page". Close the message tab
to accept it and return to the terminal. If Git finishes on its own, continue.

```terminal
$ git pull
remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Compressing objects: 100% (2/2), done.
remote: Total 3 (delta 1), reused 3 (delta 1), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 386 bytes | 386.00 KiB/s, done.
From https://github.com/your-username/my-page
   0399de7..1b84697  main       -> origin/main
Merge made by the 'ort' strategy.
 README.md | 2 ++
 1 file changed, 2 insertions(+)
```

The web edit changed `README.md` and the local edit changed `index.html`. Git could keep
both without asking you to choose. The summary mentions only `README.md` because your local
branch already had the cooking edit. Check both files, then push the combined history.

```terminal
$ git push
Enumerating objects: 9, done.
Counting objects: 100% (8/8), done.
Delta compression using up to 8 threads
Compressing objects: 100% (5/5), done.
Writing objects: 100% (5/5), 745 bytes | 745.00 KiB/s, done.
Total 5 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
To https://github.com/your-username/my-page.git
   1b84697..22893c9  main -> main
```

Read this graph from the bottom up.

```terminal
$ git log --oneline --graph -4
*   22893c9 (HEAD -> main, origin/main, origin/HEAD) Merge branch 'main' of https://github.com/your-username/my-page
|\
| * 1b84697 Update README.md
* | 2a80ae8 Add cooking to my hobbies
|/
* 0399de7 Update README.md
```

Both lines start at `0399de7`. The line on the left goes through `2a80ae8` (cooking) and the
one on the right through `1b84697` (README). They meet in `22893c9`, the merge commit.
`main` and `origin/main` now point there together. If shown, `origin/HEAD` records the remote's
default branch locally. Here it points to `origin/main`. It can be absent or out of date.

::: tip
If both sides change the same lines differently, the merge may stop with a conflict.
Use the [steps in Lesson 6](lesson_06_EN.html). Check `git status`, resolve each conflict,
stage each resolved file with `git add FILE` and finish the merge with `git commit`.
Check the result before `git push`.
:::

::: trouble
**`Your local changes to the following files would be overwritten by merge`.** Stop and
inspect `git status`, `git diff` and `git diff --staged`. Save a separate copy of anything
you are unsure about. Commit only the changes you intend to keep in the project, then pull
again once the working tree is clean.

**`fatal: Need to specify how to reconcile divergent branches`** or **`Not possible to fast-forward`**.
Your [pull settings](https://git-scm.com/docs/git-pull) may differ from the lesson's. A
fast-forward alone cannot join two lines of work. If you are on `main` in this practice
repository, the working tree is clean and no merge is in progress, `git pull --no-rebase`
requests a merge for this pull. To explicitly allow a merge even with a fast-forward-only
setting in this practice repository, use `git pull --no-rebase --ff` instead. Check the result
before pushing. For a shared project, follow
its agreed policy. See [how to reconcile divergent branches](troubleshooting_EN.html#reconcile).
:::

## A second copy: git clone {#clone}

To start working on another computer, **clone** a repository you can read. A normal
[clone](https://git-scm.com/docs/git-clone) downloads the repository's published branch
history, sets up `origin` and checks out a local branch for the default branch. It cannot
copy files or commits that exist only on your first computer. GitHub issues and pull request
discussions stay on the website.

On the repository page, click **Code**. Under **HTTPS**, use the copy icon next to the address.

Try it with your own project, as if you were on a second computer. First go up one folder,
out of `my-page`, so the new copy sits beside it.

```terminal
$ cd ..
$ pwd
/Users/you
```

`cd` means "change directory". The name `..` refers to the parent folder. The answer to `pwd`
should be the folder that contains `my-page`. If you followed Lesson 3, that is your home
folder. The example shows macOS. In Git Bash on Windows it often looks like `/c/Users/you`,
and on Linux like `/home/you`. Stop if you are still inside `my-page`.

Name the new copy `my-page-laptop`. Use your own address in the next command. This box has
no **Copy** button because it contains `your-username`.

```terminal nocopy
$ git clone https://github.com/your-username/my-page.git my-page-laptop
Cloning into 'my-page-laptop'...
remote: Enumerating objects: 46, done.
remote: Counting objects: 100% (46/46), done.
remote: Compressing objects: 100% (32/32), done.
remote: Total 46 (delta 15), reused 43 (delta 12), pack-reused 0 (from 0)
Receiving objects: 100% (46/46), 5.05 KiB | 5.05 MiB/s, done.
Resolving deltas: 100% (15/15), done.
```

Move into the copy. Changing the terminal's folder leaves VS Code's file list pointing at
the original `my-page`. Use `pwd` if you are ever unsure which copy your commands will affect.

```terminal
$ cd my-page-laptop
$ ls
README.md  index.html  style.css
$ git log --oneline -3
22893c9 (HEAD -> main, origin/main, origin/HEAD) Merge branch 'main' of https://github.com/your-username/my-page
2a80ae8 Add cooking to my hobbies
1b84697 Update README.md
$ git remote -v
origin	https://github.com/your-username/my-page.git (fetch)
origin	https://github.com/your-username/my-page.git (push)
```

The three files should be there, though their order may differ. Compare the top commit
with the graph you saw earlier. The two copies start with the same tip, and `origin` in
the new copy already points to your GitHub repository. Each copy has its own local branches
and staging area. Editing either one does not update the other. To share a change, commit
and push it from one copy, then pull it into the other.

On a real second computer, complete [the setup in Lesson 2](lesson_02_EN.html) there too.
Open the cloned folder in VS Code. Reading a public repository requires no write permission,
but pushing requires the right account and access. Follow [Lesson 7](lesson_07_EN.html)
to sign in when prompted.

Return to the original project for Lesson 10.

```terminal
$ cd ../my-page
$ pwd
/Users/you/my-page
```

You can keep `my-page-laptop`. If you decide to remove it later, first check for files you
need, including ignored files and local commits you have not shared. Move only the verified
spare copy to the Recycle Bin or Trash.

::: trouble
**`fatal: destination path 'my-page-laptop' already exists and is not an empty directory.`**
Git needs a new or empty folder.
Keep the existing contents. Choose an unused name and substitute it in both `git clone` and
the following `cd`.

**The copy ended up inside `my-page`.** Avoid `git add .` in the outer project. Check `pwd`
and `git status` there. If you already staged the inner folder, first follow the
[embedded repository instructions](troubleshooting_EN.html#embedded). Otherwise, make sure
there is no folder with the same name at the destination. Use your file manager to move
the entire inner folder, including its hidden `.git` folder, beside the original.
:::

## The daily routine {#routine}

This routine assumes you are on a branch paired with its counterpart on GitHub.

::: figure id=fig-09-1
Start with a clean working tree and pull. Edit, stage and commit in small steps. Push
the commits you want to share. Keep a separate backup of anything you have only on this computer.
:::

1. **Start.** Check the folder and branch with `pwd` and `git status`. When ready, run `git pull`.
2. **Work.** Edit and save. Inspect `git diff`, stage the intended files with `git add FILE`,
   then check `git diff --staged` before `git commit`.
3. **Finish.** Run `git push` and check that it succeeded. Only committed work on the branch
   you pushed goes with it.

Someone else can push while you work. If your push is rejected, [check the reason](troubleshooting_EN.html#sync) first.
For the two new commits in this lesson, pulling and checking the merge was enough.

## What you learned {#summary}

- `git status` compares your branch with the last recorded position of its upstream.
- `git pull` fetches first. With this course's settings, it then fast-forwards or merges
  when changes are available.
- If both sides made independent commits, combine them and check the result before pushing.
- `git clone URL` creates a separate local repository with `origin` already set up.
- `cd FOLDER` changes the terminal's current folder. `cd ..` goes up one level.

| Command | What it does |
|---|---|
| `git fetch` | Updates local records of branches on the remote |
| `git pull` | Fetches and integrates changes into the current branch |
| `git clone URL [FOLDER]` | Clones a repository. The folder name is optional. Omit the square brackets |
| `cd FOLDER`, `cd ..` | Changes the terminal's folder or moves up one level |

## Check yourself {#quiz}

```quiz
? You committed a README edit on GitHub's `main`. Locally, `git status` still says your `main` is up to date with `origin/main`. Why?
- [ ] The web edit must have failed
- [x] The local record `origin/main` has not been refreshed since the web edit
- [ ] `git status` asked GitHub and found no new commit
> The comparison uses your local record. A fetch can refresh it while your local file stays unchanged.

? Your clean `main` and GitHub's `main` each have one new commit, as in this lesson. The push says `(fetch first)`. What do you do?
- [ ] Stage the files again
- [x] Run `git pull`, complete and check the merge, then `git push`
- [ ] Keep repeating `git push`
> The merge puts both commits in the history you send. Repeating the original push cannot combine them.

? What does the ordinary `git clone` in this lesson give you?
- [ ] Only the newest version of the files
- [ ] The files and history, but you must set up `origin` yourself
- [x] A local repository with the published history, a working folder and `origin` already set up
> The clone can fetch updates. Being able to clone a project does not automatically give you permission to push to it.

? Your working tree is clean on the shared branch. How should you start your next change?
- [x] Pull first
- [ ] Push first
- [ ] Clone the project again
> Pulling first lets you build on the work already shared. Another person could still push a new commit while you work.
```
