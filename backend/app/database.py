# app/database.py

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# IMPORTANT: Use your actual local PostgreSQL connection details
# Format: "postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE_NAME"
SQLALCHEMY_DATABASE_URL = "postgresql://REDACTEDlocalhost/logdb"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()