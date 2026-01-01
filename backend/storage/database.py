import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "telemetry.db"


def get_conn() -> sqlite3.Connection:
    return sqlite3.connect(DB_PATH, check_same_thread=False)


def init_db() -> None:
    """
    Initialise database schema with flights + telemetry tables.
    Also best-effort migrate older telemetry tables to have a flight_id column.
    """
    conn = get_conn()
    cur = conn.cursor()

    # Flights table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS flights (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            start_time TEXT,
            end_time TEXT
        )
        """
    )

    # Anomalies table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS anomalies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            flight_id INTEGER,
            telemetry_id INTEGER,
            anomaly_type TEXT,
            timestamp TEXT
        )
        """
    )


    # Telemetry table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            flight_id INTEGER,
            timestamp TEXT,
            lat REAL,
            lon REAL,
            altitude_m REAL,
            speed_kmh REAL,
            battery_pct REAL,
            battery_temp_c REAL,
            flight_phase TEXT,
            system_status TEXT,
            FOREIGN KEY (flight_id) REFERENCES flights(id)
        )
        """
    )

    # Attempt to migrate existing telemetry tables that might not have flight_id
    try:
        cur.execute("PRAGMA table_info(telemetry)")
        cols = [row[1] for row in cur.fetchall()]
        if "flight_id" not in cols:
            cur.execute("ALTER TABLE telemetry ADD COLUMN flight_id INTEGER")
    except Exception:
        # Safe to ignore in dev; new DBs will already be correct
        pass

    conn.commit()
    conn.close()

