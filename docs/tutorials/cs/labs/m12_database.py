"""Persist records, join relations and inspect an indexed query."""
import sqlite3, tempfile
from pathlib import Path


def connect(path):
    # Keep the lab's transaction behaviour explicit on Python 3.12 and later.
    options = {"autocommit": sqlite3.LEGACY_TRANSACTION_CONTROL} if hasattr(sqlite3, "LEGACY_TRANSACTION_CONTROL") else {}
    db = sqlite3.connect(path, **options)
    db.execute("PRAGMA foreign_keys = ON")
    return db

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "catalogue.sqlite"
    db = connect(path)
    try:
        db.executescript("""
            CREATE TABLE authors(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
            CREATE TABLE books(id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER NOT NULL REFERENCES authors(id));
            CREATE INDEX book_title ON books(title);
        """)
        with db:
            db.execute("INSERT INTO authors VALUES (?, ?)", (1, "Frank Herbert"))
            db.execute("INSERT INTO books VALUES (?, ?, ?)", (1, "Dune", 1))
        query = "SELECT books.title, authors.name FROM books JOIN authors ON authors.id=books.author_id WHERE books.title=?"
        joined = db.execute(query, ("Dune",)).fetchall()
        print("joined:", joined)
        assert joined == [("Dune", "Frank Herbert")]
        plan = db.execute("EXPLAIN QUERY PLAN SELECT id FROM books WHERE title=?", ("Dune",)).fetchall()
        print("plan mentions book_title:", any("book_title" in row[3] for row in plan))
        # The planner can also choose a scan, especially for a small table.
        assert any(row[1] == "book_title" for row in db.execute("PRAGMA index_list(books)"))
        title = "A Reader's Guide"
        assert db.execute("SELECT id FROM books WHERE title=?", (title,)).fetchall() == []
    finally:
        db.close()
    reopened = connect(path)
    try:
        print("reopened rows:", reopened.execute("SELECT COUNT(*) FROM books").fetchone()[0])
        assert reopened.execute("SELECT COUNT(*) FROM books").fetchone()[0] == 1
    finally:
        reopened.close()
