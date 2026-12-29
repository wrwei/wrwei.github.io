---
title: Put your project on GitHub
lead: Create an empty repository on GitHub, connect your local project, sign in and push the history of your main branch.
minutes: 40
needs: Lessons 2 to 6 (a GitHub account, and the `my-page` repository)
goals:
  - Understand what a remote is, and what `origin` means
  - Create an empty repository on GitHub
  - Connect your repository to it and push your commits with `git push`
  - Read "ahead of" and "up to date with" in `git status`
---

## Your computer and GitHub {#idea}

So far your repository has lived only on your computer. If you lose the computer, you
could lose that history too. In this lesson you put the history of `main` on GitHub.

A **remote** is another repository that you can exchange commits with. Here it will be a
new repository on GitHub. It starts empty. Two commands help keep the two copies in step.

- **`git push`** sends commits to GitHub and asks it to update a branch.
- **`git pull`** gets changes from GitHub and integrates them into your current branch (Lesson 9).

::: figure id=fig-07-1
`origin` is your short name for the remote. `main` is your local branch. `origin/main` is your
computer's record of where GitHub's `main` pointed at the last update.
:::

## Create an empty repository on GitHub {#create}

Start in the VS Code terminal inside `my-page`. Check `git status`. You should be on `main`
with a clean working folder. If you use Git 2.29 or later, `git rev-parse --show-object-format`
shows the format of the commit IDs in this repository. Expect `sha1` with the defaults from
Lesson 3. You will use this when [creating the repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository).

::: where github
1. Sign in at [github.com](https://github.com/). In the upper-right corner, click **+**, then
   **New repository**.
2. Check that **Owner** is your personal account. Enter `my-page` as the **Repository name**.
3. Leave the description empty, or write one, for example “My first web page”.
4. Choose **Public** for this practice project. On GitHub Free, Lesson 8 needs a public repository.
   Anyone will be able to see what you push.
5. Skip templates and any options to generate files. Set **Add README** to **Off** and leave out
   the `.gitignore` and licence. Adding any of these files would start a separate history.
6. If offered a hash algorithm, choose the format of your local repository. The default here
   is **SHA-1**. The two formats must match and you cannot change this setting afterwards.
7. Click **Create repository**.
:::

::: figure id=fig-07-2
This simplified sketch of “Create a new repository” highlights the choices for `my-page`.
Check the owner, choose public visibility and leave the repository empty. The actual form may
have more options.
:::

<!-- replay:
gh-new-repo your-username/my-page
-->

Look for “Quick setup” on the new repository page. Select **HTTPS**. The address should
look like `https://github.com/your-username/my-page.git` with your own username. Keep the page
open. You already have a local repository, so skip the commands GitHub suggests.

::: pitfall
**Review the history before your first public push.** Anyone can read old versions, messages,
names and email addresses. Deleting a file later leaves earlier copies in the history.
Review `git log -m -p main` locally. It shows the edits, including changes made in merges.
A merge may appear twice, once per parent. If the log fills the screen, press <kbd>Space</kbd>
to page through it and <kbd>q</kbd> to leave. If any commit contains a password, private key or
private document, stop before pushing. If it has already been shared, see
[how to respond](troubleshooting_EN.html#sensitive).

Also run `git log --format="%h %ae %ce" main`. Keep the output private.
Each line shows a short hash, the author's email address and the committer's email address. For your own practice commits,
expect your GitHub noreply address from Lesson 2 in both columns. If either shows an address
you want to keep private, [fix the history before pushing](troubleshooting_EN.html#email-private).
:::

## Connect your repository to GitHub {#remote}

On the Quick setup page, click the copy icon beside the HTTPS address.
Return to the terminal in `my-page`. If you closed the project, use **File** > **Open Recent**
and open a new terminal. Type `git remote add origin`, add a space, paste your address and
press <kbd>Enter</kbd>. To paste, use <kbd>Ctrl</kbd>+<kbd>V</kbd> on Windows,
<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd> on Linux or <kbd>Cmd</kbd>+<kbd>V</kbd> on a Mac.
This box has no **Copy** button because the address must contain your username.

```terminal nocopy
$ git remote add origin https://github.com/your-username/my-page.git
```

`git remote add` saves the address locally under the name `origin`. That name is a
convention. You have not sent anything yet. Check the saved address.

```terminal
$ git remote -v
origin	https://github.com/your-username/my-page.git (fetch)
origin	https://github.com/your-username/my-page.git (push)
```

Here Git uses the same address for getting commits (`fetch`) and sending them (`push`).
Check both lines for your username and `my-page` before continuing.

::: trouble
**`error: remote origin already exists`.** Look at `git remote -v` first. If both addresses
are right, carry on. If you mistyped the address for this exercise, run
`git remote set-url origin https://github.com/your-username/my-page.git` with your actual
address, then check again. If you see an unfamiliar project, stop and check the folder you
opened before changing any settings.
:::

## Send your commits: git push {#push}

The name and email you set in Lesson 2 identify your commits. GitHub separately checks
which account is pushing and whether it can write to this repository. If Git already has
[working credentials](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git),
the push may finish without a prompt. Otherwise the terminal waits while you sign in.

Read your system's tab before running the command. Wording varies. Only approve a request
you started. Check that the sign-in page is on `github.com`, review the account, application
and requested permissions, and complete any two-factor check.

:::: tabs
::: tab Windows
With **Git Credential Manager** you may see “Connect to GitHub”. Choose **Sign in with
your browser**. Sign in on GitHub if asked and review the request to authorise Git Credential
Manager. Return to VS Code when the browser confirms the sign-in. Git Credential Manager
normally remembers it.

If the window is hidden, look on the taskbar. VS Code may say “The extension 'GitHub'
wants to sign in using GitHub.” In that case, click **Allow** and follow the macOS instructions.
:::
::: tab macOS
VS Code may say “The extension 'GitHub' wants to sign in using GitHub.” Click **Allow**.
Sign in on GitHub in the browser if asked, then review the request to authorise Visual Studio
Code. If the browser asks to return to VS Code, allow it.

If you already use a separate Git credential manager, you may see its sign-in window instead.
:::
::: tab Linux
VS Code may say “The extension 'GitHub' wants to sign in using GitHub.” Click **Allow**.
Sign in on GitHub in the browser if asked, then review the request to authorise Visual Studio
Code. If the browser asks to return to VS Code, allow it.

If you see “An OS keyring couldn't be identified”, pause before saving credentials.
Avoid **Use weaker encryption**. Unlock your desktop keyring or follow
[VS Code's keyring instructions](https://code.visualstudio.com/docs/configure/settings-sync)
to configure it. Restart VS Code and try again.
:::
::::

Now send `main` to `origin`. This includes earlier commits merged into `main`, even a
version you decided to leave out in Lesson 6. It leaves uncommitted edits and work unique to other
branches on your computer.

```terminal
$ git push -u origin main
Enumerating objects: 29, done.
Counting objects: 100% (29/29), done.
Delta compression using up to 8 threads
Compressing objects: 100% (27/27), done.
Writing objects: 100% (29/29), 2.96 KiB | 1.48 MiB/s, done.
Total 29 (delta 11), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (11/11), done.
To https://github.com/your-username/my-page.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

Look for the last lines of a successful push.

- Git counts, packs and sends **objects**. In our example there are 10 commits, 10 distinct
  file versions (8 HTML and 2 CSS) and 9 distinct folder snapshots. That makes 29 objects.
  Why only 9 folder snapshots? The final merge in Lesson 6 reused the exact files from `new-heading`.
  Your numbers may differ.
- `To https://github.com/...` shows the destination.
- `* [new branch] main -> main` means this push created a branch named `main` on GitHub.
- `branch 'main' set up to track 'origin/main'` confirms that `-u` set an **upstream**.
  This pairs your `main` with `origin/main`. In this project, while on `main`, you can now
  use `git push` or `git pull` without typing the remote or branch name.

A successful push like this updates the local record `origin/main`. So does getting changes
from `origin` for `main` with a fetch or pull. Simply running `git status` does **not**
contact GitHub.

::: trouble
**A box at the top of VS Code, or the terminal, asks for a username or password.** Never type
your GitHub account password at a Git prompt. GitHub no longer accepts it for Git over HTTPS.
Cancel the prompt with <kbd>Esc</kbd> in VS Code or <kbd>Ctrl</kbd>+<kbd>C</kbd> in the
terminal. Open **Terminal** > **New Terminal** and try `git push -u origin main` again.
If the browser still does not open, see “Signing in from another terminal” below.

**`Repository not found`.** Check that your account can open the repository in the browser.
Compare `git remote -v` with its HTTPS address. If it still says `your-username`, correct the
address with `git remote set-url` as above. This message can also mean your account lacks access.

**`Permission to your-username/my-page.git denied to ...` or `The requested URL returned error: 403`.**
Check the repository address and [write access](troubleshooting_EN.html#denied). Look at the
account after “denied to”, if present. A 403 alone does not identify the cause. If you see the
wrong account, [check which tool signed you in](troubleshooting_EN.html#password) before
changing anything. For a VS Code login, use **Accounts** to sign out of that account. For a
saved Git login on Windows, **Credential Manager** > **Windows Credentials** lets you remove
just the incorrect GitHub entry. Other projects may use the same login. Then retry with
the account that owns this project.

**`error: src refspec main does not match any`.** Git could not find a local `main` to send.
In `my-page`, run `git status` and `git branch`. If there are no commits, check that you opened
the right project and completed Lesson 3. If your current branch is `master`, it has the
expected history and there is no `main`, rename it with `git branch -m main` and retry.

**`! [rejected] main -> main (fetch first)`.** Check the address and inspect `main` on GitHub.
If it contains only the README you accidentally created there for this exercise, the two
repositories have separate starting points. Follow the
[unrelated histories example](troubleshooting_EN.html#unrelated) to review and join them
safely. Then edit the existing README below. Your output will differ. If you find other work,
stop and [check why the push was rejected](troubleshooting_EN.html#sync). Do not force the push.

**`GH007: Your push would publish a private email address`.** Keep the protection on.
[GitHub's check](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address)
looks at the author email of the most recent commit. Older commits and committer addresses
can still expose your email. Correct your settings as in Lesson 2, Step 5, then
[review and repair the affected commits](troubleshooting_EN.html#email-private).
Changing the settings alone leaves existing commits untouched.
:::

## See your project on GitHub {#look}

::: where github
Reload `https://github.com/your-username/my-page` with your own username. Check that
`main` is selected above the files.

- Look for `index.html` and `style.css` in the file list.
- Above the files, look for the latest commit and the link to the commit history. Open it and
  find the two changes to the heading from Lesson 6, just as in `git log`.
- Return to the file list. Click `index.html` to read the HTML code. Lesson 8 turns it into
  a website.

GitHub may suggest **Add a README**. Do not click it: you will add one from your computer in the
next step.
:::

The heading on the page comes from one version. The history you just pushed includes both.

## Add a README {#readme}

A **README** explains the project. GitHub displays it below the file list. The usual name is
`README.md`. The `.md` stands for **Markdown**, plain text with simple formatting. For instance,
a `#` followed by a space at the start of a line makes a heading.

Create `README.md` in VS Code next to `index.html`. Save the file, then stage and commit it.

```file README.md
# My page

My first project with Git and GitHub: a small personal web page.
```

```terminal
$ git add README.md
$ git commit -m "Add a README"
[main 315e479] Add a README
 1 file changed, 3 insertions(+)
 create mode 100644 README.md
```

Before you push, look at what `git status` says now:

```terminal
$ git status
On branch main
Your branch is ahead of 'origin/main' by 1 commit.
  (use "git push" to publish your local commits)

nothing to commit, working tree clean
```

Why can you be “ahead of 'origin/main' by 1 commit” and still have a clean working folder?
You committed every edit. Your `main` moved to `315e479`, but `origin/main` still points at
`10984c7` in this example. The difference is one **commit**, regardless of how many files it
changed. With the upstream set, a plain `git push` sends that commit.

```terminal
$ git push
Enumerating objects: 4, done.
Counting objects: 100% (4/4), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 408 bytes | 408.00 KiB/s, done.
Total 3 (delta 0), reused 0 (delta 0), pack-reused 0 (from 0)
To https://github.com/your-username/my-page.git
   10984c7..315e479  main -> main
$ git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

`10984c7..315e479 main -> main` shows GitHub's `main` moving to the README commit.
“up to date with 'origin/main'” means your local `main` and `origin/main` now point at the
same commit. Look at `Writing objects`. This push sent just 3 new objects, the README file
contents, the updated folder snapshot and the commit. Reload the repository page and check
that your README appears below the files.

VS Code's status bar can also show incoming and outgoing commit counts. Use the terminal
for this series. VS Code's [**Sync Changes**](https://code.visualstudio.com/docs/sourcecontrol/repos-remotes)
first pulls, then pushes if the pull succeeds. Here we only want to push.

::: keyidea
**Commit locally, then push what you want to share.** Look for the commit on GitHub to
confirm it arrived. Uncommitted files and edits need their own backup.
:::

## Signing in from another terminal {#gh}

If you have been using VS Code's terminal and the push worked, skip this section. Outside
VS Code, Git may use a different sign-in method.

- Git Credential Manager, if configured for the same Git installation, usually works in either
  terminal.
- Signing in to VS Code alone does not guarantee that Git in another terminal can use those
  credentials, even on a Mac.

For a browser sign-in from another terminal, install **GitHub CLI** following the instructions
for your system at [github.com/cli/cli](https://github.com/cli/cli#installation).
On a Mac, `brew install gh` works if you have Homebrew. If you see `command not found: brew`,
choose another macOS installation method from that page.

Before signing in, make sure your system's credential store is working.
[GitHub CLI](https://cli.github.com/manual/gh_auth_login) can save a token in a plain text file
if the store is unavailable. Use a computer and account you control. Then run the command below.

```terminal norun
$ gh auth login
? Where do you use GitHub? GitHub.com
? What is your preferred protocol for Git operations on this host? HTTPS
? Authenticate Git with your GitHub credentials? Yes
? How would you like to authenticate GitHub CLI? Login with a web browser

! First copy your one-time code: 1A2B-3C4D
Press Enter to open https://github.com/login/device in your browser...
✓ Authentication complete.
✓ Logged in as your-username
```

Use the arrow keys and <kbd>Enter</kbd> for the choices shown. Select **HTTPS** and answer
**Yes** to authenticate Git. At `https://github.com/login/device`, type only the code from
the command **you just ran**, never the example or a code sent to you. Keep it private.
Click **Continue**, check the account and permissions, then authorise GitHub CLI.

Return to the terminal. The prompts vary, but look for `✓ Logged in as your-username` with
your own username. If you came here because a push failed, retry the push in `my-page`.
Logging in alone sends no commits.

## What you learned {#summary}

- A **remote** is another repository you exchange commits with. Here you named it `origin`.
- Start with an **empty** GitHub repository for this project. Check the files and history before
  making them public.
- `git remote add origin URL` records the address locally. Use `git push -u origin main` the first
  time. Once tracking is set, on `main` you can use `git push`.
- `git status` compares `main` with the local record `origin/main`. It can report that you are
  **ahead**, **behind**, **up to date**, or that both sides have new commits.
- Use browser sign-in if prompted. Never enter a GitHub account password at a Git prompt.

| Command | What it does |
|---|---|
| `git log -m -p main` | Reviews changes on `main`, including merges |
| `git log --format="%h %ae %ce" main` | Lists short hashes and both email addresses locally |
| `git remote add origin URL` | Connects your repository to a remote called `origin` |
| `git remote -v` | Shows your remotes and their addresses |
| `git push -u origin main` | Sends `main` to GitHub and remembers where it goes |
| `git push` | Here, sends new commits on the current branch to GitHub |

## Check yourself {#quiz}

```quiz
? What is `origin`?
- [ ] A special branch
- [x] The name you gave the remote on GitHub
- [ ] The first commit in a repository
> `origin` is only a nickname for an address, set by `git remote add`. It is the usual name, not a rule.

? Why should the new GitHub repository be created without a README here?
- [ ] READMEs are not allowed in public repositories
- [x] A README created there would start a separate history on `main`, blocking this first push
- [ ] A README makes the repository private
> Git will not replace an unrelated commit on GitHub's `main` with your local history during a normal push. You can add the README after the first push.

? `git status` says “Your branch is ahead of 'origin/main' by 2 commits”. What does it mean?
- [ ] GitHub has two commits you do not have
- [x] Your local branch has two commits missing from the history recorded by `origin/main`
- [ ] Two of your files are not saved
> `git status` compares two local records. A teammate might have pushed since your last update. Lesson 9 shows how to get those changes.

? You committed a change but did not push. Is it on GitHub?
- [ ] Yes, commits go to GitHub automatically
- [x] No, it is only on your computer until you push
- [ ] Only if the repository is public
> Committing saves on your computer. Pushing copies the commits to GitHub.
```
