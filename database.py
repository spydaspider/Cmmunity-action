import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("community_action.db")

def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                visits INTEGER CHECK (visits >= 0),
                volunteers INTEGER CHECK (volunteers >= 0),
                follow_up TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)
def save_report(report):
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute("""
            INSERT INTO reports (visits, volunteers, follow_up)
            VALUES (?, ?, ?)
        """, (
            report["visits"],
            report["volunteers"],
            report["follow_up"]
        ))
        return cursor.lastrowid
def get_reports():
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM reports ORDER BY id DESC"
        ).fetchall()
        return [dict(row) for row in rows]
if __name__ == "__main__":
    init_db()
    print("Database created successfully")