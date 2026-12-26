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
            INSERT INTO reports (
                visits, volunteers, follow_up,
                activity_name, activity_date, volunteer_hours,
                activity_summary, outcome
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            report["visits"],
            report["volunteers"],
            report["follow_up"],
            report.get("activity_name"),
            report.get("activity_date"),
            report.get("volunteer_hours"),
            report.get("activity_summary"),
            report.get("outcome")
        ))
        return cursor.lastrowid
def get_reports():
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM reports ORDER BY id DESC"
        ).fetchall()
        return [dict(row) for row in rows]
def add_activity_name_column():
    with sqlite3.connect(DB_PATH) as conn:
        columns = {
            row[1] for row in conn.execute(
                "PRAGMA table_info(reports)"
            )
        }

        if "activity_name" not in columns:
            conn.execute(
                "ALTER TABLE reports ADD COLUMN activity_name TEXT"
            )
def delete_report(report_id):
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            "DELETE FROM reports WHERE id = ?",
            (report_id,)
        )
        return cursor.rowcount > 0

def add_activity_date_column():
    with sqlite3.connect(DB_PATH) as conn:
        columns = {
            row[1] for row in conn.execute(
                "PRAGMA table_info(reports)"
            )
        }

        if "activity_date" not in columns:
            conn.execute(
                "ALTER TABLE reports ADD COLUMN activity_date TEXT"
            )
def add_volunteer_hours_column():
    with sqlite3.connect(DB_PATH) as conn:
        columns = {
            row[1] for row in conn.execute(
                "PRAGMA table_info(reports)"
            )
        }

        if "volunteer_hours" not in columns:
            conn.execute("""
                ALTER TABLE reports
                ADD COLUMN volunteer_hours REAL
                CHECK (volunteer_hours >= 0)
            """)

def add_summary_and_outcome_columns():
    with sqlite3.connect(DB_PATH) as conn:
        columns = {
            row[1] for row in conn.execute(
                "PRAGMA table_info(reports)"
            )
        }

        if "activity_summary" not in columns:
            conn.execute("ALTER TABLE reports ADD COLUMN activity_summary TEXT")

        if "outcome" not in columns:
            conn.execute("ALTER TABLE reports ADD COLUMN outcome TEXT")

    
if __name__ == "__main__":
    init_db()
    add_activity_name_column()
    add_activity_date_column()
    add_volunteer_hours_column()
    add_summary_and_outcome_columns()
    print("Database updated successfully")