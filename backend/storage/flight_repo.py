from datetime import datetime, timezone

from backend.storage.database import get_conn


def start_flight(name: str) -> int:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO flights (name, start_time) VALUES (?, ?)",
        (name, datetime.now(timezone.utc).isoformat()),
    )
    flight_id = cur.lastrowid
    conn.commit()
    conn.close()
    return flight_id


def end_flight(flight_id: int) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "UPDATE flights SET end_time = ? WHERE id = ?",
        (datetime.now(timezone.utc).isoformat(), flight_id),
    )
    conn.commit()
    conn.close()

