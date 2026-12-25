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

if __name__ == "__main__":
    init_db()
    print("Database created successfully")