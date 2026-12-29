"""A stock decrement and loan creation commit together or roll back together."""
import sqlite3

options = {"autocommit": sqlite3.LEGACY_TRANSACTION_CONTROL} if hasattr(sqlite3, "LEGACY_TRANSACTION_CONTROL") else {}
db = sqlite3.connect(":memory:", **options)
db.execute("PRAGMA foreign_keys=ON")
db.executescript("""
 CREATE TABLE books(id INTEGER PRIMARY KEY, copies INTEGER NOT NULL CHECK(copies>=0));
 CREATE TABLE loans(request_id TEXT NOT NULL PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id));
 INSERT INTO books VALUES(1, 2);
""")


def borrow(request_id, book_id):
    with db:
        changed = db.execute("UPDATE books SET copies=copies-1 WHERE id=? AND copies>0", (book_id,)).rowcount
        if changed != 1:
            raise ValueError("unavailable")
        db.execute("INSERT INTO loans VALUES (?, ?)", (request_id, book_id))


try:
    borrow("request-a", 1)
    try:
        borrow("request-a", 1)
    except sqlite3.IntegrityError:
        print("duplicate request rolled back")
    else:
        raise AssertionError("duplicate request accepted")
    assert db.execute("SELECT copies FROM books").fetchone()[0] == 1
    borrow("request-b", 1)
    try:
        borrow("request-c", 1)
    except ValueError:
        print("out of stock rejected")
    else:
        raise AssertionError("unavailable book accepted")
    copies = db.execute("SELECT copies FROM books").fetchone()[0]
    loans = db.execute("SELECT COUNT(*) FROM loans").fetchone()[0]
    print("copies:", copies, "loans:", loans)
    assert (copies, loans) == (0, 2)
finally:
    db.close()
