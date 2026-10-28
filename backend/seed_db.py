# backend/seed_db.py (API-Aware Version)

import os

import requests
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
import random
import time
from datetime import datetime, timezone, timedelta

# --- Configuration ---
# This script now acts like a client, so it needs to know where the API is
API_BASE_URL = "http://127.0.0.1:8000"
NUMBER_OF_LOGS_TO_CREATE = 50 # Let's start with a smaller number for API calls

# --- Credentials for Authentication ---
# An admin account registered in the app
LOGGING_USER_USERNAME = os.getenv("SEED_USERNAME")
LOGGING_USER_PASSWORD = os.getenv("SEED_PASSWORD")

# Same value as LOG_API_KEY used by the backend
API_KEY = os.getenv("LOG_API_KEY")

if not all([LOGGING_USER_USERNAME, LOGGING_USER_PASSWORD, API_KEY]):
    raise SystemExit("Set SEED_USERNAME, SEED_PASSWORD and LOG_API_KEY in backend/.env (the user must be an admin).")

# --- Sample Data (same as before) ---
EVENT_TYPES = ["User Login", "File Access", "Login Failed", "Permission Change"]
USERNAMES = ["admin", "jane.doe", "john.smith", "dev.ops", "auditor"]
FILENAMES = ["Q1.csv", "project_x.docx", "financials.pdf", "user_data.sql"]
GROUPS = ["developers", "finance", "administrators", "HR"]
IP_ADDRESSES = ["192.168.1.10", "104.28.213.101", "172.16.0.5", "8.8.8.8", "203.0.113.54"]


def get_auth_token(session):
    """Logs into the API to get a JWT token."""
    print("Attempting to log in to the API...")
    try:
        response = session.post(
            f"{API_BASE_URL}/token",
            data={"username": LOGGING_USER_USERNAME, "password": LOGGING_USER_PASSWORD}
        )
        response.raise_for_status() # Raises an error for bad responses (4xx or 5xx)
        token = response.json()["access_token"]
        print("Successfully logged in and got auth token.")
        return token
    except requests.exceptions.RequestException as e:
        print(f"Error: Could not log in. Is the backend server running? Check credentials.")
        print(f"Details: {e}")
        return None

def seed_logs_via_api():
    """Creates dummy logs by calling the POST /logs/ endpoint."""
    
    # Use a session object to persist the login
    session = requests.Session()
    
    # 1. Get the authentication token
    auth_token = get_auth_token(session)
    if not auth_token:
        return # Stop if login failed

    # 2. Set the headers that will be used for all subsequent requests
    headers = {
        "Authorization": f"Bearer {auth_token}",
        "x-api-key": API_KEY
    }

    print(f"\nPreparing to create {NUMBER_OF_LOGS_TO_CREATE} logs via API...")
    
    for i in range(NUMBER_OF_LOGS_TO_CREATE):
        event_type = random.choice(EVENT_TYPES)
        description = ""
        # (Same description logic as before)
        if event_type == "File Access":
            description = f"User '{random.choice(USERNAMES)}' accessed confidential file '{random.choice(FILENAMES)}'."
        elif event_type == "User Login":
            description = f"User '{random.choice(USERNAMES)}' logged in successfully."
        elif event_type == "Login Failed":
            description = f"Failed login attempt for user '{random.choice(USERNAMES)}'."
        elif event_type == "Permission Change":
            description = f"Permissions updated for group '{random.choice(GROUPS)}'."

        log_data = {
            "event_type": event_type,
            "description": description,
            "ip_address": random.choice(IP_ADDRESSES)
        }

        # 3. Make the authenticated POST request to create the log
        try:
            response = session.post(f"{API_BASE_URL}/logs/", json=log_data, headers=headers)
            response.raise_for_status()
            print(f"  ({i+1}/{NUMBER_OF_LOGS_TO_CREATE}) Successfully created log: '{description[:40]}...'")
        except requests.exceptions.RequestException as e:
            print(f"  ({i+1}/{NUMBER_OF_LOGS_TO_CREATE}) Error creating log: {e}")
            if response:
                print(f"    Response body: {response.json()}")
        
        # We need to pause briefly between requests to allow Ganache to process transactions
        time.sleep(1) # Pause for 1 second

    print("\nLog seeding complete.")


if __name__ == "__main__":
    # Ensure you have a user registered before running this
    seed_logs_via_api()