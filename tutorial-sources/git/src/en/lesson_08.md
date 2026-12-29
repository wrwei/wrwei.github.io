---
title: Publish your page with GitHub Pages
lead: Give your web page a public address with GitHub Pages. Then update it with a push.
minutes: 15
needs: Lesson 7 (`my-page` on GitHub, as a public repository)
goals:
  - Publish a repository as a website with GitHub Pages
  - Find your site's address
  - Update the site by pushing a commit
---

## What GitHub Pages does {#what}

**GitHub Pages** publishes a static website from files in a repository. Here GitHub serves
your HTML and CSS, and the visitor's browser displays the page. Your public `my-page`
repository can use Pages on GitHub Free.

Your repository has a file list at `https://github.com/your-username/my-page`.
Your **project website** has a different address. With the default domain, replace
`your-username` below with your GitHub username.

`https://your-username.github.io/my-page/`

Before you enable Pages, look at `main` on GitHub. You should see `index.html` and
`style.css` together at the top level. You will publish from that folder. Pages will serve
`index.html` when someone visits the address above. Check that every file you plan to publish
is suitable for anyone to read.

## Turn on GitHub Pages {#enable}

::: where github
1. Open the repository at `https://github.com/your-username/my-page` with your own username.
2. Under the repository name, click **Settings**. If the tab is hidden, open the menu at the
   end of the tabs and choose **Settings**.
3. In the sidebar under “Code, planning, and automation”, click **Pages**.
4. In “Build and deployment”, find **Source** and select **Deploy from a branch**.
5. Under **Branch**, choose **main** in the first menu and **/ (root)** in the second.
   Click **Save**.
:::

::: figure id=fig-08-1
In the Pages settings, use **Deploy from a branch** with `main` and `/ (root)`.
The sketch shows where to click **Save**.
:::

Here `/ (root)` means the top level of `main`. GitHub calls this combination of branch
and folder the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
Choosing `/docs` would tell Pages to look inside a folder named `docs`, where this project
has no files.

## Wait a minute, then visit your site {#visit}

GitHub now builds the site and deploys it, making the result available to visitors.
This takes time. [GitHub advises allowing up to 10 minutes](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
for changes to appear after a push.

::: where github
1. Reload the Pages settings page. When the site is ready, look for the address and
   **Visit site**.
2. Click **Visit site**. Check for the heading “Welcome to my page!”, the dark background
   and the hobbies list. Check the address bar too. With the defaults, the address ends
   with `.github.io/my-page/`.
:::

This URL works even if the visitor has no GitHub account. A local address starting with
`file:` only refers to a file on the computer opening it. Share the published URL.

::: tip
Open **Actions** in your repository to follow progress. Pages uses an automated sequence
of steps called a **workflow**, even when you publish from a branch. Look for the Pages run
for your commit. A green tick means success. If it fails, open the run and read the first
failed step.
:::

## Change the page and publish again {#update}

When you push a new commit to `main`, GitHub can publish the update automatically.
A commit on a separate branch leaves this site unchanged until its changes reach `main`.

In VS Code, open `my-page` and check that you are on `main`. Change the highlighted paragraph in
`index.html`, save, then stage, commit and push.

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
  </ul>
</body>
</html>
```

```terminal
$ git add index.html
$ git commit -m "Mention GitHub Pages"
[main a478f84] Mention GitHub Pages
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git push
Enumerating objects: 5, done.
Counting objects: 100% (5/5), done.
Delta compression using up to 8 threads
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 402 bytes | 402.00 KiB/s, done.
Total 3 (delta 1), reused 0 (delta 0), pack-reused 0 (from 0)
remote: Resolving deltas: 100% (1/1), completed with 1 local object.
To https://github.com/your-username/my-page.git
   315e479..a478f84  main -> main
```

In this example, `315e479..a478f84  main -> main` confirms that GitHub received the new
commit. The site may still show the previous version while publication is in progress.
Once the Pages run succeeds, reload the published URL. Look for “published with GitHub Pages”
in the first paragraph.

::: tip
Browsers cache pages, keeping a local copy. In Chrome or Edge, reload without that copy
with <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> on Windows and Linux or
<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> on a Mac. In Safari, try opening the published
URL in a new private window with <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>.
:::

::: trouble
**A 404 page, such as “There isn't a GitHub Pages site here.”** Check the link in
**Visit site**. Does it include `/my-page/`? Check the latest Pages run under **Actions**,
the source `main` and `/ (root)`, and the exact spelling of `index.html` on GitHub.
If publication never starts, check that you pushed as the repository owner with a verified
email address on your GitHub account.

**The page appears without its colours.** Open `index.html` on GitHub and check the
`<link>` line. With `href="style.css"`, the browser looks beside the page at
`/my-page/style.css`. A leading slash in `href="/style.css"` sends it to `/style.css`
outside the project. Match the name on GitHub exactly. Pages treats `Style.css` and
`style.css` as different names, even if your computer treats them as the same.
Correct the link, then save, commit and push the fix.

**Pages is missing or asks you to upgrade.** Check the repository owner, permissions and
visibility. You need admin or maintainer permissions to set the source. GitHub Free requires
a public repository. A repository made public exposes its history and Actions logs too.

Only change visibility if this is your own practice project and you have checked everything
is suitable for public release. Open **Settings** > **General**. Under “Danger Zone”, choose
**Change visibility** and select **Public**. Read the
[consequences](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)
before confirming. If in doubt, leave the project private.

**My change does not appear.** On GitHub, select `main` and read `index.html`. If the
sentence is missing, run `git status` in your project. Check the branch and whether you
still need to stage, commit or push. If the sentence is there, check the Pages run for
that commit and reload the published URL after a successful deployment.
:::

## What you learned {#summary}

- With the default domain, **GitHub Pages** gives this type of project the address
  `https://your-username.github.io/REPOSITORY/`.
- Select **Settings** > **Pages** > **Deploy from a branch**, choose `main` and `/ (root)`,
  then click **Save**.
- Pushing changes to `main` starts publication. Check **Actions** for the result.
- Match file names and paths exactly, including upper- and lower-case letters.

| Commands | What they do |
|---|---|
| `git add FILE`, `git commit -m "..."`, `git push` | On `main`, send a committed change to GitHub for publication |

## Check yourself {#quiz}

```quiz
? Your repository is `my-page` and your username is `alex`. What is the default project site address?
- [ ] `https://github.com/alex/my-page`
- [x] `https://alex.github.io/my-page/`
- [ ] `https://my-page.github.io/alex/`
> The first address is the repository on GitHub. The site is at your username `.github.io`, then the repository name.

? You changed `index.html` and committed on `main`. The commit is missing from GitHub's `main`. Which explanation fits?
- [ ] GitHub Pages only updates once a day
- [x] You have not pushed the commit yet
- [ ] You must turn Pages off and on again
> Check `git status` and the output of `git push`. Pages builds from the version on GitHub. A successful push can still be followed by a delay while the site builds.

? Which file provides the home page of this project?
- [x] `index.html`
- [ ] `README.md`
- [ ] `style.css`
> Our `index.html` sits at the top of the publishing source and links to `style.css`. Other projects can use `index.md` or `README.md` as an entry file.
```
