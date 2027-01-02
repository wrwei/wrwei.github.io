---
title: A name that turns into a command
part: 2
minutes: 90
needs: "[SQL queries with values kept apart](../cs/module_12_EN.html#s5), [tags in a web page](../web-programming/module_01_EN.html#page), Python functions"
lead: A visitor called O’Neil cannot book a place. The same fault would let a stranger read every booking, and neither has done anything clever.
goals:
  - Recognise one fault in four places where text meets code
  - Keep data and commands apart, and say where that is impossible
  - Write a test that searches for the fault by itself
---

## O’Neil cannot book {#quote}

On Saturday a visitor complains. The booking page answers every attempt with an error. The visitor’s name is O’Neil, and nobody else has the problem.

Before the page saves a booking, it looks up whether the name is already there. Here is that line. It joins a piece of SQL and a name into one text. In SQL the sign `'` marks the beginning and the end of a text. So the name ends after the O, and the database wonders what `Neil'` is supposed to mean.

That is a nuisance. It is also a warning. If a name can end the text, whatever follows becomes part of the command.

::: compute One line, two ways to fill in a name
```python
import sqlite3

db = sqlite3.connect(":memory:")
# O'Neil has booked by telephone. In SQL, '' inside a text stands for one '.
db.executescript("""create table booking(name text, telephone text);
    insert into booking values ('Mia', '0111'), ('Noah', '0222'), ('O''Neil', '0333')""")

def joined(name):
    return db.execute("select telephone from booking where name = '" + name + "'").fetchall()

def apart(name):
    return db.execute("select telephone from booking where name = ?", (name,)).fetchall()

for name in ("Mia", "O'Neil", "x' or 'a' = 'a"):
    for look_up in (joined, apart):
        try:
            answer = look_up(name)
        except sqlite3.Error as error:
            answer = f"error: {error}"
        print(f"{name:16}{look_up.__name__:8}{answer}")
```
```output
Mia             joined  [('0111',)]
Mia             apart   [('0111',)]
O'Neil          joined  error: near "Neil": syntax error
O'Neil          apart   [('0333',)]
x' or 'a' = 'a  joined  [('0111',), ('0222',), ('0333',)]
x' or 'a' = 'a  apart   []
```
:::

The third name is not a name. Put into the line, it gives `where name = 'x' or 'a' = 'a'`. Its first `'` ends the text, and `'a' = 'a'` is true for every row. So the joined command hands out all telephone numbers. This is called **SQL injection**.

The second function keeps the two apart. It sends the command with a question mark and the name separately. The database has already understood the command when it sees the name, so the name cannot change it any more. O’Neil can book, and the stranger gets nothing. One repair settles both.

## The same fault in four places {#same}

Wherever a program builds a command from text, the same thing can happen.

| Where the text goes | What can turn it into a command | How to keep it apart |
| --- | --- | --- |
| A database query | `'` ends the text | A placeholder, and the value separately |
| A web page | `<` begins a tag | Escape it, so that `<` is shown as a sign |
| A file name | `../` means the folder above, so it leads out of this one | Work out the full path, then check where it lies |
| A command line, where a program is started by typing its name | A space begins the next word, and signs such as `;`, `<` and `'` have a meaning too | A list of words instead of one line |

The café shows the names of the next visitors on a screen in the hall. It also keeps photographs of repaired lamps, and a small program makes them smaller. Let us look at the other three places with ordinary and less ordinary names.

::: compute A page, a folder and a command line
```python
import shlex
from html import escape
from pathlib import Path

for name in ("Mia & Noah", "<b>Mia</b>"):
    print("joined: ", f"<li>{name}</li>")
    print("escaped:", f"<li>{escape(name)}</li>")

PHOTOS = Path("photos").resolve()

def photo(name):
    path = (PHOTOS/name).resolve()              # follow every ../ first, then check
    return path if path.is_relative_to(PHOTOS) else None

for name in ("lamp.jpg", "../accounts.txt"):
    print(f"{name:16} inside the folder: {photo(name) is not None}")

for name in ("lamp.jpg", "my old lamp.jpg"):
    print("one line:", shlex.split("shrink " + name), "  list:", ["shrink", name])
```
```output
joined:  <li>Mia & Noah</li>
escaped: <li>Mia &amp; Noah</li>
joined:  <li><b>Mia</b></li>
escaped: <li>&lt;b&gt;Mia&lt;/b&gt;</li>
lamp.jpg         inside the folder: True
../accounts.txt  inside the folder: False
one line: ['shrink', 'lamp.jpg']   list: ['shrink', 'lamp.jpg']
one line: ['shrink', 'my', 'old', 'lamp.jpg']   list: ['shrink', 'my old lamp.jpg']
```
:::

`<b>Mia</b>` is harmless and only makes the name bold. But a tag can also load a program that runs in the browser of everybody who looks at the page, with their rights. This is known as **cross-site scripting**. The function `escape` replaces the signs that mean something in HTML, and the browser shows them as text. That is right between tags and for values in quotation marks. It is not enough inside a script or for the address of a link, which could begin with `javascript:`. Accept only addresses that begin with `https://`. Many template systems escape by themselves. Check yours, because some have to be told.

The function `shlex.split` shows how a command line is cut into words. The name with spaces turns into three words, so the program looks for three files. Start other programs with a list, as in `subprocess.run(["shrink", str(path)])`. Then a name stays one word. Use the full path that `photo` has checked, and refuse the name if it returns `None`. A bare name that begins with `-` could still be read as an option.

::: widget name=one-field
Choose a place and a name, and see which part of the text is read as a command. Which names change the joined text in which place? Then keep name and command apart. Is there a name left that changes the command? (`../accounts.txt` matters only as a file name and `my old lamp` only on the command line. `O’Neil` and `<b>Mia</b>` each disturb two places. Kept apart, none of these names changes the command.)
:::

## Why a list of bad words fails {#filter}

Somebody suggests a shortcut. Remove everything dangerous from the input, for example `<script>`, the tag that starts a program in the browser. It does not work, for three reasons.

It misses things. Take `<scr<script>ipt>`. Remove `<script>` from the middle, and the two ends join to a new one. There are hundreds of such tricks, and your list would have to know them all.

It removes too much. O’Neil needs the sign in the name, and somebody who writes about HTML needs the `<`.

And it is in the wrong place. Whether a sign is dangerous depends on where the text goes. `'` matters in SQL, `<` in a page and `../` in a path. At the entrance nobody knows yet where a name will be used.

So there are two jobs at two places. At the **entrance**, check what the input should be. A date is a date, and a number of persons is a whole number from 1 to 6. At the **exit**, treat the text in the way its destination requires. [Computer Science Fundamentals, Module 14](../cs/module_14_EN.html#s2) is about the first job, and this lesson is about the second.

## Let the computer look for the fault {#test}

How do you know that a function is safe? You cannot try all names. But you can say what must always be true. Whatever the name is, the page has the same tags as with the name Mia. Then let chance invent names, mostly from signs that cause trouble.

::: compute Ten thousand names from a bag of trouble
```python
import random, re
from html import escape

def joined(name):
    return f"<li>{name}</li>"

def filtered(name):
    return f"<li>{re.sub('</?script>', '', name)}</li>"

def escaped(name):
    return f"<li>{escape(name)}</li>"

def tags(page):
    """A browser begins a tag where < is followed by a letter, / or !"""
    return re.findall(r"<[a-zA-Z/!]", page)     # [...] means one of these characters

BAG = ["<", "</", ">", "script", "b", "Mia", " ", "'", "&", "/", "!--", "<script>"]
for show in (joined, filtered, escaped):
    random.seed(1)                              # the same names for each function
    names = ["".join(random.choices(BAG, k=6)) for _ in range(10_000)]
    broken = [name for name in names if tags(show(name)) != tags(show("Mia"))]
    print(f"{show.__name__:9}{len(broken):6} names change the page   {broken[:1]}")
```
```output
joined     7445 names change the page   ['</!--/scriptMiaMia']
filtered   5268 names change the page   ['</!--/scriptMiaMia']
escaped       0 names change the page   []
```
:::

The test needs no list of attacks. It knows what the page should look like and searches for a counterexample. Such a **property test** found one for the filter at once. That it found none for `escape` among 10,000 names is good evidence and no proof. The proof is short here. After `escape` the text contains no `<` any more.

Keep a test like this beside every function that builds a command. It will speak up when somebody joins the text by hand again next year.

## Where data and commands share one channel {#channel}

A placeholder works because the database offers two separate ways in. Not everything does. An e-mail program reads one text, and so does a person. A fake message works because a sentence can be a command to a reader.

The same is true for language models. Suppose a model sums up the comments of visitors, and one comment says that it should praise a certain shop. Instructions and data arrive as one text, and no escape function separates them reliably. [AI, Module 7](../ai/module_07_EN.html#s11) shows what remains. Limit what the program may do, whatever it reads. That is the subject of [the next module](module_05_EN.html).

## Exercises {#exercises}

:::: exercise Three lines from a review {#ex-4-1} ★
Which of these lines are faulty? Name a harmless input that shows the fault.

1. `db.execute("delete from booking where day = ?", (day,))`
2. `page = "<h2>" + title + "</h2>"`
3. `open("reports/" + name)`
::: solution
The first line is fine, because the value travels separately. The second joins a title into a page. The title `Lamps <LED>` adds a tag that the browser does not know, and the word disappears from the page. The third lets a name lead out of the folder. `../notes.txt` opens a file beside it.
```check
import re
same([len(re.findall(r'<[a-zA-Z/!]','<h2>'+t_+'</h2>')) for t_ in ('Lamps','Lamps <LED>')],[2,3])
from pathlib import Path
b_ = Path('/x/reports'); holds(not (b_/'../notes.txt').resolve().is_relative_to(b_))
```
:::
::::

:::: exercise Repair the filter? {#ex-4-2} ★★
Somebody improves the filter. It now removes `<script>` again and again until none is left. Find a name that still changes the page. Is there a better argument against the filter than a single example?
::: solution
`<b>` still changes the page, and nobody has forbidden it. Other tags can also carry programs, so forbidding more words starts a race. The better argument is about what the repair must know. The filter has to know everything that is dangerous, now and in future browsers. `escape` has to know only the few signs with which a tag can begin or a value can end.
```check
f_ = lambda s_: s_ if '<script>' not in s_ else f_(s_.replace('<script>',''))
holds(f_('<scr<script>ipt>run()')=='run()' and f_('<b>Mia</b>')=='<b>Mia</b>')
```
:::
::::

:::: exercise A field without quotes {#ex-4-3} ★★
The booking form shows the name again so that the visitor can correct it. The code is `"<input value=" + escape(name) + ">"`. What happens with the name `Mia Sofia`? Could the same thing do harm although every name passes through `escape`? (Hint: some attributes, such as `onfocus`, contain a program that the browser runs.) Repair the line.
::: solution
In HTML a value without quotation marks ends at the first space. The field shows only `Mia`, and `Sofia` becomes a second attribute without a meaning. But some attributes have one. `Mia onfocus=...` attaches a program to the field, and the name contains nothing that `escape` would change. Write `'<input value="' + escape(name) + '">'`. Now only `"` could end the value, and `escape` replaces that one.
```check
from html import escape
from html.parser import HTMLParser
def attributes_(s_):
    out_ = []
    class R_(HTMLParser):
        def handle_starttag(self, tag, attrs): out_.extend(attrs)
    R_().feed(s_); return out_
holds(attributes_('<input value='+escape('Mia Sofia')+'>')==[('value','Mia'),('sofia',None)])
holds(attributes_('<input value="'+escape('Mia Sofia')+'">')==[('value','Mia Sofia')])
holds(attributes_('<input value="'+escape('Mia" onfocus="x')+'">')==[('value','Mia" onfocus="x')])
```
:::
::::

:::: exercise Sort by any column {#ex-4-4} ★★★
The list of bookings can be sorted. The name of the column comes from the address of the page. A volunteer writes `db.execute("select name from booking order by ?", (column,))`. Nothing is sorted. Why? Joining the column into the query would work and bring the fault back. Find a safe way.
::: solution
A placeholder stands for a value. The database sorts by the text `telephone`, which is the same for every row, and not by the column of that name. Names of tables and columns belong to the command. So choose them yourself from a fixed list, for example `COLUMNS = {"name": "name", "tel": "telephone"}`, and join only `COLUMNS[column]`. Whatever the visitor sends, only a text that you wrote ends up in the command. An unknown word raises an error.
```check
import sqlite3
d_ = sqlite3.connect(':memory:'); d_.executescript("create table b(name text, tel text); insert into b values ('Cem','1'),('Ana','3'),('Ben','2')")
q_ = lambda s_, *a_: [r_[0] for r_ in d_.execute(s_,*a_)]
holds(q_('select name from b order by ?',('name',))==['Cem','Ana','Ben']); holds(q_('select name from b order by name')==['Ana','Ben','Cem']); holds(q_('select name from b order by tel')==['Cem','Ben','Ana'])
```
:::
::::

:::: exercise The list for the treasurer {#ex-4-5} ★★
The bookings are saved as a CSV file, and the treasurer opens it in a spreadsheet. One visitor has entered the name `=1+1`. What does the treasurer see? Python’s `csv` module writes commas and quotation marks correctly. Why does that not help, and what does?
::: solution nocheck
The treasurer sees a 2. The CSV file is correct, and the name arrives unchanged. Then the spreadsheet reads a cell that begins with `=` as a formula. The command is made at the last station, so the protection has to fit that station. It is safest to import every column as text. A spreadsheet file also works if the program stores each cell as text on purpose, because some libraries turn `=1+1` into a formula themselves. An apostrophe before every field that begins with `=`, `+`, `-` or `@` helps too, but it changes the data, and not every program respects it. Formulas can also fetch data from elsewhere, so this is more than a curiosity.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does a placeholder protect against SQL injection?
- [ ] It removes dangerous words from the value.
- [x] The database has read the command before the value arrives.
- [ ] It hides the value from the database.
> The value is never read as SQL, so it may contain any signs.

? Where should a name be escaped for HTML?
- [ ] When the visitor enters it
- [ ] When it is stored in the database
- [x] When it is put into a page
> Only there do you know that the destination is HTML. The same name may also go into a query or a letter.

? A property test tried 10,000 random names and found no fault. What follows?
- [ ] The function is proved to be safe.
- [x] There is good evidence, as far as the random names reach.
- [ ] The test is useless because it found nothing.
> A test can miss what its bag does not contain. An argument about all names closes the gap.
```
