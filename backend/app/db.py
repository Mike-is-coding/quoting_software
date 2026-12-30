from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:postgres@localhost:5432/cncq")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def ensure_schema():
    """Create missing tables, and add columns introduced after a database was made."""
    Base.metadata.create_all(bind=engine)
    if "customer_id" not in {c["name"] for c in inspect(engine).get_columns("parts")}:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE parts ADD COLUMN customer_id INTEGER REFERENCES customers(id)"))
