---
title: What are Git and GitHub?
lead: Learn how Git saves versions, how GitHub helps you share them and what you will build. This lesson has no commands to run.
minutes: 15
needs: Nothing. Start here
goals:
  - Explain how a saved version can help you recover earlier work
  - Distinguish the work on your computer from the copy you send to GitHub
  - Recognise the words repository, commit, branch, remote, push, pull and pull request
  - Know what you will build in this series, and how the lessons work
---

## The problem {#problem}

You have probably seen a folder like this, or made one:

::: figure id=fig-01-1
On the left, every change gets a new filename. Which copy is current? On the right, one folder
has a history of snapshots. Each has a date, a name and a message. A good message explains why
something changed.
:::

A filename like `report-final-2-really-final.docx` alone tells you very little.

- Which version is the newest?
- What exactly changed between two versions, and why?
- How do I get back the paragraph I deleted last Tuesday?
- My colleague edited the same file. How do we put our changes together?

**Git** helps you answer these questions if you save versions along the way.

## What Git does {#git}

Git is a program that records versions of a project. You choose which changes to include
in a **snapshot** and write a short message. For instance, “Fix the date so visitors arrive
on Friday” explains the reason for an edit. Saving a file in an editor changes the file on
your computer. Taking a snapshot in Git is a separate step.

With those snapshots you can:

- review the recorded dates, author names and messages
- compare two saved versions of a text file line by line
- recover a paragraph from an earlier snapshot, even after deleting it from the current file
- try out an idea without changing the main line of saved work
- combine your changes with someone else’s, deciding together what to keep if the edits clash

::: analogy
Think of the save points in a video game. You save before the difficult part. If it goes wrong,
you go back to the save point and try again. Git gives you save points for your work, as many as
you like, each with a note saying what you did.
:::

Suppose you type a paragraph on Monday, take a snapshot on Tuesday and delete it on Wednesday.
Tuesday’s snapshot still has the text. If you typed and deleted it between snapshots, Git may
never have seen it.

Git runs on your own computer and can work offline. It is especially useful for plain text,
such as web pages, code, notes and LaTeX papers. You can also save versions of a Word document,
an image or a PDF. Git alone usually cannot show the edits inside those files line by line.

## What GitHub adds {#github}

**GitHub** is a website, [github.com](https://github.com/), where you can put Git projects online.
You decide when to send your work.

- **Keep an extra copy** of the snapshots you send. Unsaved edits and snapshots you only keep
  on your computer will be missing from that copy.
- **Work on several computers** by sending changes from one and bringing them to another.
- **Work with other people** by discussing and reviewing suggested changes.
- **Publish a website** with [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
  The free plan lets you do this with a public project.

::: figure id=fig-01-2
Git records history on your computer. The arrows show two separate actions. You can send your
new snapshots to GitHub and bring other people’s snapshots to your computer.
:::

::: keyidea
**You can use Git without GitHub.** GitLab and Bitbucket also host Git projects. The basic Git
commands work with all three. Signing in, sharing access and publishing pages can differ.
:::

## The words you will meet {#words}

You do not need to remember these now. Each one is explained again when you first use it.

| Word | In plain words | Lesson |
|---|---|---|
| **repository** (or “repo”) | The stored history of a project, usually alongside the files you edit | 3 |
| **commit** | A record of a snapshot, with a message, author details and links to any commits it builds on | 3 |
| **branch** | A named line of work, useful for trying an idea separately | 5 |
| **merge** | Combining work from different lines of development | 5 |
| **remote** | Another repository you can exchange work with, often on GitHub | 7 |
| **push** | Sending commits to update a branch in another repository | 7 |
| **pull** | Fetching changes and trying to combine them with your current line of work | 9 |
| **clone** | Making a local copy of a repository and its history | 9 |
| **pull request** | A proposal on GitHub to merge changes from one branch into another, with space to review them | 10 |

## What you will build {#build}

You will build a small personal web page, try ideas on branches and resolve a conflict between
two edits. Later, you will share the project on GitHub and publish the page. Anyone can read
the public project’s files and history, including earlier versions. Use fictional details for
practice. Keep passwords, private contact details and personal documents out of the project.

With the default GitHub Pages address, your site will be at
`https://your-username.github.io/my-page/`. Here is the finished page.

::: figure id=fig-01-3 image=final-page.png url="your-username.github.io/my-page/" alt="A web page with a dark background: the heading 'Welcome to my page!', two sentences, a list of hobbies and a contact section."
The page you will have built by Lesson 11, published with GitHub Pages. The lessons provide
every line of the page. Start with the sample text and personalise it after the exercises.
:::

You do not need to be a programmer. If you can type and follow instructions, you can do this.

## How the lessons work {#how}

Allow about 15 to 45 minutes per lesson. Work through them in order. Each starts with the
project as you left it in the last one.

A **terminal** is a window where you can type instructions called **commands**. Lesson 2 shows
you how to open one. In each example, the command follows `$` on the same line. The lines
below it are the computer’s reply.

```terminal norun
$ git status
On branch main
nothing to commit, working tree clean
```

Type only the text after `$` on the same line, then press <kbd>Enter</kbd> (<kbd>Return</kbd>
on a Mac). This box is just an example. You do not need to run anything yet.

**Compare the result with the example.** The lessons use a practice project. Your name, dates,
folder paths, version numbers, transfer speeds and commit identifiers called hashes (often shortened, as in `c50e3a0`)
can differ. Git may use different wording or a different language. Look for the important result,
such as “working tree clean” above. If the files or the project state differ from the example,
pause and check **If something went wrong** below the step or the
[troubleshooting page](troubleshooting_EN.html).

When steps differ by system, select the tab for Windows, macOS or Linux. You will also see
these boxes.

::: where github
Steps you do on GitHub's website, in your browser.
:::

::: where vscode
Steps you do in VS Code, the editor you install in Lesson 2.
:::

::: tip
A shortcut or a good habit.
:::

::: pitfall
Something that catches many people out.
:::

Every lesson ends with a summary and a short quiz. Lessons with commands also include a
reference table. Click **Mark as done** at the bottom to record your progress in this browser.
If you clear the site’s data, you may lose those marks.

## What you learned {#summary}

- **Git** keeps the history of a project folder as a series of snapshots called **commits**, on
  your own computer.
- **GitHub** keeps the work you send it. A snapshot saved only on your computer stays there
  until you send it.
- You will build a small web page, step by step, and put it online in Lesson 8.
- Read each command before you run it. Omit the `$` and compare the result with the example.

## Check yourself {#quiz}

```quiz
? What is the difference between Git and GitHub?
- [ ] They are two names for the same thing
- [x] Git records project history on your computer. GitHub hosts projects online and helps people work together.
- [ ] Git is the website and GitHub is the program
> You can use Git offline. GitHub can host a copy of the commits you send it.

? What is a commit?
- [ ] A file on GitHub
- [x] A record of a project snapshot with details such as the author and message
- [ ] A promise to finish your work
> A commit records a snapshot with author details, a date and a message. The writer can use the message to explain why the change was needed.

? Do you need an internet connection to use Git?
- [ ] Yes, always
- [x] No. You can save and compare commits offline.
- [ ] Only for your first commit
> If your internet connection drops after you install Git, you can still commit locally. You can push to GitHub once you are back online.
```
