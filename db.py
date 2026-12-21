# db (Judy)
# connects to the database and has the error helper

import os
import sqlite3
from flask import g, jsonify

BACKEND_FOLDER = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BACKEND_FOLDER, "akelny.db")
SCHEMA_PATH = os.path.join(BACKEND_FOLDER, "schema.sql")


# open the database once per request
def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row           # rows work like dicts
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


# close the database at the end of the request
def close_db(exception=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


# create the tables and add the starter data on the first run
def init_db():
    from seed import seed_database               # imported here to avoid a loop

    conn = sqlite3.connect(DB_PATH)
    schema_file = open(SCHEMA_PATH, encoding="utf-8")
    conn.executescript(schema_file.read())
    schema_file.close()

    count = conn.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0]
    if count == 0:
        seed_database(conn)
        conn.commit()
    conn.close()


# every error looks the same: {"error": "message"}
def error(message, status=400):
    return jsonify({"error": message}), status
