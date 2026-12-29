---
title: Pull requests
lead: Propose a change on a branch, review it on GitHub, merge it there and bring the result back to your computer. Then see how to use the same steps with other people.
minutes: 40
needs: Lesson 9 (`my-page` on GitHub, and the pull and push routine)
goals:
  - Explain what a pull request is for
  - Push a branch to GitHub and open a pull request
  - Review the changes and merge the pull request on GitHub
  - Bring the merge back to your computer and remove the finished branch
  - Know when to invite a collaborator and how to propose a change from a fork
---

## What is a pull request? {#what}

In Lesson 5 you merged branches on your computer. Imagine someone else is about to change
your published page. Would you like to see which lines they propose to add and ask questions
before the change reaches `main`?

A **pull request** (PR) on GitHub asks to merge one branch into another. It has a page where
you can read the proposed changes, discuss them and follow any revisions. Someone with the
right permissions can merge it once the repository's requirements are met.

The similar names can be confusing. Opening a pull request **proposes** a change on GitHub.
Running `git pull` **updates** your current branch on your computer. You will do both in this
lesson, using your own practice repository.

::: figure id=fig-10-1
Make and push a branch, open a pull request and review it. After merging on GitHub, update
your local `main` and check that it contains the work before deleting the local branch.
:::

## Make a branch with a change {#branch}

Open the original `my-page` folder in VS Code. Check the terminal's location, especially if
you still have `my-page-laptop` from Lesson 9.

```terminal
$ pwd
/Users/you/my-page
```

Use `git status` to check that you are on `main` with a clean working tree. Then pull before
you branch, so your proposal starts from the latest shared version.

```terminal
$ git pull
Already up to date.
```

Create and switch to a branch for a new contact section.

```terminal
$ git switch -c add-contact
Switched to a new branch 'add-contact'
```

In `index.html`, add the two highlighted lines just before `</body>`. Replace `your-username`
with your GitHub username and save. The repository and site are public. Use only information
you want to share.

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
  <h2>Contact</h2>
  <p>You can find me on GitHub as your-username.</p>
</body>
</html>
```

Open the saved file in your browser. Check that **Contact** appears below your hobbies.
Use `git diff` to check the two additions, then commit them.

```terminal
$ git add index.html
$ git commit -m "Add a contact section"
[add-contact 904037b] Add a contact section
 1 file changed, 2 insertions(+)
```

## Push the branch {#push}

The new local branch has no upstream yet. With the settings in this course, a plain
`git push` may stop and ask where to send it. Use `git push -u origin add-contact` to
create the branch on GitHub and set `origin/add-contact` as its upstream. This leaves
`main` unchanged.

```terminal
$ git push -u origin add-contact
Enumerating objects: 5, done.
Counting objects: 100% (5/5), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 450 bytes | 450.00 KiB/s, done.
Total 3 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
remote:
remote: Create a pull request for 'add-contact' on GitHub by visiting:
remote:      https://github.com/your-username/my-page/pull/new/add-contact
remote:
To https://github.com/your-username/my-page.git
 * [new branch]      add-contact -> add-contact
branch 'add-contact' set up to track 'origin/add-contact'.
```

Look for `[new branch]` and the line confirming which branch you now track. The lines
starting with `remote:` come from GitHub. If you see a link for creating a pull request,
you can <kbd>Ctrl</kbd>+click it (<kbd>Cmd</kbd>+click on a Mac) to open the comparison.
You can also start from the repository page.

::: trouble
**`fatal: The current branch add-contact has no upstream branch`.** Check `git status`.
If you are on your new `add-contact` branch, run `git push -u origin add-contact`.
Git's suggestion, `--set-upstream`, means the same as `-u`.
:::

## Open the pull request {#open}

::: where github
1. On the repository page, look for a banner about recent pushes to `add-contact`. Click
   **Compare & pull request**. If the banner is missing, choose **Pull requests** >
   **New pull request**.
2. Check the direction. **base** should be `main`, the destination. **compare** should be
   `add-contact`, the branch with your change. The proposed change should add the contact
   section to `index.html`. If it removes the section or includes unexpected work, stop
   and check the two branches. If you see just the comparison, click **Create pull request**
   to [open the form](https://docs.github.com/en/pull-requests/get-started/pull-request-quickstart).
3. Use `Add a contact section` as the title. In the description, explain what you changed
   and how you checked it. For example, "Adds my GitHub username below the hobbies. I
   opened the page locally and checked the new section."
4. Click **Create pull request**. Leave the request ready for review.
:::

GitHub gives the pull request a number. The example uses **#1**, but yours may differ.
On the [pull request page](https://docs.github.com/en/pull-requests/get-started/about-pull-requests),
find these tabs.

- **Conversation** contains the description, comments, activity and merge controls.
- **Commits** lists commits in the proposal.
- **Checks** shows any automated checks that ran. This project sets up no tests for the PR.
- **Files changed** shows the proposed changes. Look for the added lines marked `+`.

## Review it {#review}

::: where github
Open **Files changed**. Check that only `index.html` changed, the heading and paragraph
are inside the page body, and the username is correct. Check for private details too.

To [leave a comment](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/commenting-on-a-pull-request),
hover over a changed line and click the blue comment icon. Type your comment and click
**Comment**. To collect several comments, use **Start a review** and submit the review
when it is ready. Commenting is optional.
:::

You can inspect your own changes, but [authors cannot approve their own pull requests](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request).
You can merge your own practice PR if the repository allows it. If another person's approval
is required, ask a reviewer and wait for it.

::: tip
Found a typo? Stay on `add-contact`, edit and save the file, stage it, commit and run
`git push`. The open pull request follows that branch. Recheck **Files changed** after
pushing. There is no need to open a second request.
:::

## Merge it on GitHub {#merge}

::: where github
1. Return to **Conversation** and scroll to the merge controls. Check that the destination
   is still `main` and that the PR is ready to merge.
2. Look for **Merge pull request**. If another method is selected, open the drop-down
   and choose **Create a merge commit**. If unavailable, read about other methods below
   before proceeding. For this exercise, click **Merge pull request**.
   Check the message and, if shown, the [author email](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request).
   Use your GitHub noreply address. Click **Confirm merge** and wait for the status **Merged**.
3. Once merged, click **Delete branch** for `add-contact` if offered. If GitHub already deleted
   it automatically, skip this step. This removes the branch on GitHub. Your local branch
   still exists.
:::

<!-- replay:
gh-merge-pr your-username/my-page 1 add-contact "Add a contact section"
gh-delete-branch your-username/my-page add-contact
-->

With this [merge method](https://docs.github.com/en/pull-requests/reference/pull-request-merges),
GitHub makes a merge commit with two parents, even though a local `git merge` could have
fast-forwarded in this example. One parent is the previous `main` and the other is the
tip of `add-contact`.

Other repositories may offer **Squash and merge**, which combines the changes into a single
commit, or **Rebase and merge**, which reapplies commits on the destination branch. If a
merge commit is unavailable, respect the repository's rules. Your history and branch
cleanup may differ. Keep your local branch if you cannot verify the result.

Because [Lesson 8](lesson_08_EN.html) set GitHub Pages to publish from `main`, merging
starts a new deployment. [Publication may take up to 10 minutes](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).
Check the published page for the new section.

## Bring the merge home and tidy up {#tidy}

The merge happened on GitHub. Check that your work on `add-contact` is committed and
pushed. Switch to the branch that received the change and pull.

```terminal
$ git switch main
Switched to branch 'main'
Your branch is up to date with 'origin/main'.
$ git pull
remote: Enumerating objects: 1, done.
remote: Counting objects: 100% (1/1), done.
remote: Total 1 (delta 0), reused 1 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (1/1), 264 bytes | 264.00 KiB/s, done.
From https://github.com/your-username/my-page
   22893c9..32cd9ea  main       -> origin/main
Updating 22893c9..32cd9ea
Fast-forward
 index.html | 2 ++
 1 file changed, 2 insertions(+)
```

As in Lesson 9, "up to date with 'origin/main'" can reflect an old local record. If VS Code
already fetched the merge, you may instead see that `main` is behind. Your local `main`
can move straight to the new merge commit. That is why `Fast-forward` here is consistent
with a merge commit on GitHub.

Before deleting the local branch, check the contact section in your local `index.html`. Run
`git branch --merged main` and look for `add-contact` in the list. That means the tip
of your branch is in `main`'s history. If it is absent, keep the branch and inspect the
merge method and any later commits. **Skip the deletion if you are unsure.**

Why check separately? [`git branch -d`](https://git-scm.com/docs/git-branch) normally checks
whether the branch was merged into its upstream when that upstream is available. Here that
could be `origin/add-contact`. A successful deletion alone would not prove that the work
reached `main`. If Git refuses the deletion, [check the reason](troubleshooting_EN.html#unmerged)
while you still have the local branch.

```terminal
$ git branch -d add-contact
Deleted branch add-contact (was 904037b).
```

If you deleted the branch on GitHub, your computer may still have the local record
`origin/add-contact`. In this setup, `git fetch --prune` updates the remote-tracking branches
and removes records of branches that have disappeared from `origin`. Your working files and
local branches stay as they are. If the record has already been removed, there may be
nothing to print.

```terminal
$ git fetch --prune
From https://github.com/your-username/my-page
 - [deleted]         (none)     -> origin/add-contact
```

Look for the contact commit in the graph. After this merge it remains in `main`'s
history even when both `add-contact` and `origin/add-contact` have gone.

```terminal
$ git log --oneline --graph -3
*   32cd9ea (HEAD -> main, origin/main, origin/HEAD) Merge pull request #1 from your-username/add-contact
|\
| * 904037b Add a contact section
|/
*   22893c9 Merge branch 'main' of https://github.com/your-username/my-page
|\
```

Find `32cd9ea`, the merge commit in this example. The two lines below it lead to
`904037b`, your contact commit, and `22893c9`, the previous tip of `main`. Compare the
messages on your screen, since the hashes and pull request number may differ.

::: trouble
**There is no banner.** Under **Pull requests** > **New pull request**, choose `main` as
**base** and `add-contact` as **compare**. If you see no change, check that you pushed
the commit to the right repository and branch.

**GitHub reports conflicts.** First check `git status` and finish any outstanding work.
For this [practice PR](troubleshooting_EN.html#pr-conflict), start with a clean working
tree. Run `git fetch origin` to update your local view of GitHub. Run `git switch add-contact`,
then `git merge origin/main` to bring in the destination branch's latest changes.
If Git stops with conflicts, resolve each one as in
[Lesson 6](lesson_06_EN.html), stage the resolved files and finish the merge with `git commit`.
Check the result on `add-contact`, push and review the updated PR. If GitHub is waiting
for checks or approvals, address those requirements separately.
:::

## Working with other people {#others}

The next two situations are optional. You can finish this lesson without inviting anyone
or sending a proposal to another project.

### Invite a collaborator to your repository

A **collaborator** on a personal repository gets write access, subject to the repository's
rules. Only invite someone you trust with that access.

::: where github
1. On your personal repository's page, click **Settings**.
2. Under **Access** in the sidebar, click **Collaborators**, then **Add people**.
   GitHub may ask you to confirm your identity.
3. Search for the person's GitHub username. Check the account carefully before choosing
   **Add NAME to REPOSITORY**, where GitHub shows the actual names.
:::

After the person accepts the [email invitation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository),
you can each work on a separate branch and review one another's pull requests. Start each
new branch from an up-to-date `main`.

### Suggest a change to someone else's project

If you have read access but cannot push to the original project, check its contribution
instructions first. When the project accepts changes from **forks**, you can propose a
change from a related repository under your own account.

1. On the project page, click **Fork** near the top right. Choose your account as the
   owner and click **Create fork**.
2. Open your fork's page. Check the owner, then use **Code** > **HTTPS** to copy its address.
   From a folder outside `my-page`, clone your fork as in Lesson 9. Open that new folder,
   create a branch, make and commit the change and push the branch to your fork.
3. Go to the **original** project. Use **Compare & pull request** or **Pull requests** >
   **New pull request**. Choose **compare across forks** if needed. Check the
   [source and destination](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork).
   The **base repository** and **base** branch belong to the original project. The
   **head fork** is your fork, and **compare** is your working branch there.
4. Review the diff, describe your change and submit the PR only when it is ready.
   The maintainers may ask for changes, merge it or close it. Push any revisions to the
   same branch in your fork.

To explore a practice project, read the instructions at
[github.com/firstcontributions/first-contributions](https://github.com/firstcontributions/first-contributions).
Before Lesson 11, return to the original `my-page` folder and `main`.

::: trouble
**`Permission to OWNER/PROJECT.git denied to your-username`** or
**`The requested URL returned error: 403`**. Check the push address in `git remote -v`
and which account is signed in. In the fork exercise the destination should be **your fork**.
Keep the folder with your commits. If you cloned the original project by mistake, check
your fork's HTTPS address, correct `origin` with `git remote set-url origin URL` in that
clone and verify `git remote -v` again. If the address is right, check
[permissions and sign-in](troubleshooting_EN.html#denied).
:::

## What you learned {#summary}

- A **pull request** proposes merging a source branch into a destination branch.
- Check the direction, read the changes and meet the project's review requirements.
- More commits pushed to the same source branch update an open pull request.
- After merging, update `main` locally and verify the result before removing branch names.
- A **collaborator** can push where permitted. A **fork** lets you propose changes from
  your own repository.

| Command | What it does |
|---|---|
| `git push -u origin BRANCH` | Pushes the branch and sets its upstream |
| `git switch main` then `git pull` | Brings the changes merged on GitHub into your local `main` |
| `git branch --merged main` | Lists local branches whose tips are in `main`'s history |
| `git branch -d BRANCH` | Deletes a local branch after Git's merge check |
| `git fetch --prune` | Updates remote-tracking branches and removes stale records |

## Check yourself {#quiz}

```quiz
? With `main` as base and `add-contact` as compare, what does this pull request propose?
- [ ] Download the repository
- [x] Merge `add-contact` into `main`
- [ ] Merge `main` into `add-contact`
> The base receives the changes. The compare branch supplies them. Opening the request gives you a chance to review the changes before merging.

? A reviewer finds a typo in your open pull request. What do you do?
- [ ] Close the request and open a new one
- [x] Fix it on the same source branch, commit and push
- [ ] Edit an unrelated branch
> The request follows its source branch, so the reviewer can see your new commit in the same place.

? Why run `git pull` on your local `main` after merging on GitHub?
- [x] To bring the changes from GitHub's `main` into your local `main`
- [ ] To delete the branch on GitHub
- [ ] To undo the merge
> Even if a fetch has updated `origin/main`, your local `main` still needs to incorporate the change.

? A project accepts contributions from forks. You cannot push to it directly. Where do you publish your branch?
- [ ] In the original project's repository
- [x] In your fork on GitHub
- [ ] In a comment on the project page
> Push to your fork, then propose merging your branch into the original project with a pull request.
```
