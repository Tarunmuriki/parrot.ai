from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Locate the main Parrot.ai project directory.
PROJECT_ROOT = Path(__file__).resolve().parents[3]

# Store the database locally.
DATABASE_DIR = PROJECT_ROOT / "storage" / "database"
DATABASE_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_PATH = DATABASE_DIR / "parrot.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

# Create the SQLite engine.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

# Create database sessions.
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base class for database models.
Base = declarative_base()


def get_db():
    """Provide a database session to API endpoints."""
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
