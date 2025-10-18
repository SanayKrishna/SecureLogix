# backend/cleanup_db.py

from sqlalchemy import select, delete
from app.database import SessionLocal, engine
from app import models

def cleanup_unanchored_logs():
    """
    Finds and deletes all log entries that do not have a blockchain transaction hash.
    """
    # Get a new database session
    db = SessionLocal()
    print("Connecting to the database to find unanchored logs...")

    try:
        # --- Find the logs to be deleted ---
        # This creates a query to select logs where the hash column is NULL
        select_stmt = select(models.Log).where(models.Log.blockchain_tx_hash == None)
        unanchored_logs = db.execute(select_stmt).scalars().all()
        
        count = len(unanchored_logs)
        
        if count == 0:
            print("No unanchored logs found. Database is clean!")
            return

        print(f"Found {count} log(s) without a blockchain transaction hash.")
        
        # --- Ask for user confirmation ---
        confirm = input("Are you sure you want to permanently delete these logs? (y/n): ")
        
        if confirm.lower() != 'y':
            print("Cleanup cancelled.")
            return

        # --- Delete the logs ---
        # This creates a query to delete the logs we found
        delete_stmt = delete(models.Log).where(models.Log.blockchain_tx_hash == None)
        result = db.execute(delete_stmt)
        db.commit()

        print(f"Successfully deleted {result.rowcount} unanchored log(s).")

    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback() # Roll back any changes if an error happens
    finally:
        # Always close the database session
        db.close()


if __name__ == "__main__":
    # This ensures the tables exist before we start
    models.Base.metadata.create_all(bind=engine)
    cleanup_unanchored_logs()