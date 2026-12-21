# app (Judy)
# starts the server, run the app file from the project folder
# then open http://localhost:5000

import os
from flask import Flask, send_from_directory
from db import init_db, close_db, error, BACKEND_FOLDER

from menu import menu_bp
from orders import orders_bp
from promos import promos_bp
from history import history_bp

WEBSITE_FOLDER = os.path.dirname(BACKEND_FOLDER)

app = Flask(__name__, static_folder=None)
app.json.sort_keys = False

app.register_blueprint(menu_bp)
app.register_blueprint(orders_bp)
app.register_blueprint(promos_bp)
app.register_blueprint(history_bp)

app.teardown_appcontext(close_db)


# the website pages
@app.get("/")
def home_page():
    return send_from_directory(WEBSITE_FOLDER, "index.html")


# send any other file of the website
@app.get("/<path:filename>")
def website_file(filename):
    # never send the python code or the database
    if filename.startswith("backend") or filename.startswith("."):
        return error("Not found", 404)
    return send_from_directory(WEBSITE_FOLDER, filename)


# unknown address gives a 404 error
@app.errorhandler(404)
def not_found(e):
    return error("Not found", 404)


# wrong method gives a 405 error
@app.errorhandler(405)
def wrong_method(e):
    return error("This address doesn't accept that method (GET/POST)", 405)


init_db()

if __name__ == "__main__":
    app.run(debug=True, port=5000)
