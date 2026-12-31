from sqlalchemy import text
from sqlalchemy.orm import Session


def run_database_probe(database_session: Session) -> None:
    database_session.execute(text("SELECT 1"))
