from flask import Flask, jsonify, render_template, request
import sqlite3
from pathlib import Path

app = Flask(__name__)
DB_PATH = Path(__file__).with_name("studyflow.db")


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    with get_db() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            due_date TEXT,
            priority TEXT NOT NULL DEFAULT 'Medium',
            status TEXT NOT NULL DEFAULT 'To Do',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")


@app.route("/")
def home():
    return render_template("index.html")


@app.get("/api/tasks")
def get_tasks():
    status = request.args.get("status", "all")
    search = request.args.get("search", "").strip()
    query = "SELECT * FROM tasks WHERE (title LIKE ? OR subject LIKE ?)"
    params = [f"%{search}%", f"%{search}%"]
    if status != "all":
        query += " AND status = ?"
        params.append(status)
    query += " ORDER BY CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, due_date IS NULL, due_date"
    with get_db() as db:
        tasks = db.execute(query, params).fetchall()
    return jsonify([dict(task) for task in tasks])


@app.get("/api/stats")
def get_stats():
    with get_db() as db:
        total = db.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
        completed = db.execute("SELECT COUNT(*) FROM tasks WHERE status = 'Completed'").fetchone()[0]
        in_progress = db.execute("SELECT COUNT(*) FROM tasks WHERE status = 'In Progress'").fetchone()[0]
        pending = total - completed - in_progress
    return jsonify({"total": total, "completed": completed, "in_progress": in_progress, "pending": pending})


@app.post("/api/tasks")
def create_task():
    data = request.get_json(silent=True) or {}
    title = data.get("title", "").strip()
    subject = data.get("subject", "").strip()
    priority = data.get("priority", "Medium")
    due_date = data.get("due_date") or None
    if not title or not subject:
        return jsonify({"error": "Title and subject are required."}), 400
    if priority not in ["Low", "Medium", "High"]:
        return jsonify({"error": "Invalid priority."}), 400
    with get_db() as db:
        cursor = db.execute(
            "INSERT INTO tasks (title, subject, due_date, priority) VALUES (?, ?, ?, ?)",
            (title, subject, due_date, priority),
        )
        task = db.execute("SELECT * FROM tasks WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify(dict(task)), 201


@app.put("/api/tasks/<int:task_id>")
def update_task(task_id):
    data = request.get_json(silent=True) or {}
    allowed_statuses = ["To Do", "In Progress", "Completed"]
    status = data.get("status")
    if status not in allowed_statuses:
        return jsonify({"error": "Invalid status."}), 400
    with get_db() as db:
        existing = db.execute("SELECT id FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if existing is None:
            return jsonify({"error": "Task not found."}), 404
        db.execute("UPDATE tasks SET status = ? WHERE id = ?", (status, task_id))
        task = db.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    return jsonify(dict(task))


@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    with get_db() as db:
        cursor = db.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Task not found."}), 404
    return jsonify({"message": "Task deleted."})


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
