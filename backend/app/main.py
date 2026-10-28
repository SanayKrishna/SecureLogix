from fastapi import FastAPI, Depends, HTTPException, status, Header
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
import hashlib
import hmac
import json
from datetime import timedelta, datetime
import pytz

from . import models, schemas
from .database import SessionLocal, engine
from .blockchain import contract_instance, w3, account, API_KEY
from .security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    verify_password,
    get_password_hash,
    SECRET_KEY,
    ALGORITHM,
)
from jose import JWTError, jwt

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

origins = ["http://localhost:5173"]
app.add_middleware(
    CORSMiddleware, allow_origins=origins, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        for role_name in ["admin", "viewer"]:
            if not db.query(models.Role).filter(models.Role.name == role_name).first():
                db.add(models.Role(name=role_name))
        db.commit()
    finally:
        db.close()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

async def get_api_key(x_api_key: str = Header(None)):
    if not x_api_key or not hmac.compare_digest(x_api_key, API_KEY):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API Key in 'x-api-key' header",
        )
    return x_api_key

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials", headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None: raise credentials_exception
        token_data = schemas.TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None: raise credentials_exception
    return user

def require_role(required_role: str):
    async def role_checker(current_user: models.User = Depends(get_current_user)):
        if required_role not in {role.name for role in current_user.roles}:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation not permitted. Requires '{required_role}' role."
            )
        return current_user
    return role_checker

def check_impossible_travel(db: Session, log: models.Log):
    if "login" not in log.event_type.lower(): return None
    log_timestamp = log.timestamp.replace(tzinfo=None) if log.timestamp.tzinfo else log.timestamp
    five_minutes_ago = log_timestamp - timedelta(minutes=5)
    previous_log = db.query(models.Log).filter(
        models.Log.description == log.description, models.Log.id != log.id,
        models.Log.timestamp >= five_minutes_ago
    ).order_by(desc(models.Log.timestamp)).first()
    if previous_log and previous_log.ip_address != log.ip_address:
        return f"Impossible Travel: New IP {log.ip_address} differs from recent IP {previous_log.ip_address}."
    return None

def check_after_hours_login(db: Session, log: models.Log):
    if "login" not in log.event_type.lower(): return None
    local_tz = pytz.timezone('Asia/Kolkata')
    local_timestamp = log.timestamp.astimezone(local_tz)
    log_hour = local_timestamp.hour
    if log_hour >= 22 or log_hour < 6:
        return f"After-Hours Login: Login occurred at {log_hour}:00 local time."
    return None

def check_multiple_failed_logins(db: Session, log: models.Log):
    if "login" not in log.event_type.lower() or "fail" in log.event_type.lower(): return None
    log_timestamp = log.timestamp.replace(tzinfo=None) if log.timestamp.tzinfo else log.timestamp
    fifteen_minutes_ago = log_timestamp - timedelta(minutes=15)
    failed_login_count = db.query(models.Log).filter(
        models.Log.ip_address == log.ip_address, models.Log.event_type.ilike('%login failed%'),
        models.Log.timestamp >= fifteen_minutes_ago, models.Log.timestamp < log.timestamp
    ).count()
    if failed_login_count >= 3:
        return f"Suspicious Login: Successful login was preceded by {failed_login_count} failed attempts."
    return None

anomaly_rules = [check_impossible_travel, check_after_hours_login, check_multiple_failed_logins]

def run_anomaly_checks(db: Session, new_log: models.Log):
    for rule in anomaly_rules:
        reason = rule(db, new_log)
        if reason:
            print(f"ANOMALY DETECTED by rule '{rule.__name__}': {reason}")
            return reason
    return None

@app.post("/users/register", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    try:
        if db.query(models.User).filter(models.User.username == user.username).first():
            raise HTTPException(status_code=400, detail="Username already registered")
        if db.query(models.User).filter(models.User.email == user.email).first():
            raise HTTPException(status_code=400, detail="Email already registered")
        hashed_password = get_password_hash(user.password)
        db_user = models.User(
            username=user.username,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            hashed_password=hashed_password,
        )
        viewer_role = db.query(models.Role).filter(models.Role.name == "viewer").first()
        if not viewer_role:
            viewer_role = models.Role(name="viewer")
            db.add(viewer_role)
            db.commit()
            db.refresh(viewer_role)
        db_user.roles.append(viewer_role)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception as e:
        db.rollback()
        print("Registration error:", e)
        raise HTTPException(status_code=500, detail="Registration failed")

@app.get("/users/check-username/{username}")
def check_username_availability(username: str, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == username).first()
    return {"is_available": db_user is None}

@app.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        (models.User.username == form_data.username) | (models.User.email == form_data.username)
    ).first()
    if not user or not user.hashed_password or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password", headers={"WWW-Authenticate": "Bearer"},
        )
    user_roles = [role.name for role in user.roles]
    access_token = create_access_token(data={"sub": user.username, "roles": user_roles}, expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.User)
async def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.put("/users/me", response_model=schemas.User)
async def update_users_me(user_update: schemas.UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    user_data = user_update.model_dump(exclude_unset=True)
    for key, value in user_data.items():
        setattr(current_user, key, value)
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user

@app.post("/logs/", response_model=schemas.Log)
def create_log(log: schemas.LogCreate, db: Session = Depends(get_db), api_key: str = Depends(get_api_key), current_user: models.User = Depends(require_role("admin"))):
    db_log = models.Log(event_type=log.event_type, description=log.description, ip_address=log.ip_address, owner_id=current_user.id)
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    reason = run_anomaly_checks(db, db_log)
    if reason:
        db_log.anomaly_reason = reason
        db.commit()
        db.refresh(db_log)
    log_string = json.dumps({"id": db_log.id, "timestamp": db_log.timestamp.isoformat(), "event_type": db_log.event_type, "description": db_log.description, "ip_address": db_log.ip_address}, sort_keys=True)
    log_hash = hashlib.sha256(log_string.encode()).hexdigest()
    try:
        tx_hash = contract_instance.functions.addLogHash(log_hash).transact({'from': account.address, 'nonce': w3.eth.get_transaction_count(account.address)})
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
        db_log.blockchain_tx_hash = receipt['transactionHash'].hex()
        db.commit()
        db.refresh(db_log)
    except Exception as e:
        print(f"Error interacting with blockchain: {e}")
    return db_log

@app.get("/logs/", response_model=List[schemas.Log])
def read_logs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Log).order_by(desc(models.Log.id)).offset(skip).limit(limit).all()

@app.get("/logs/{log_id}/verify")
def verify_log(log_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_log = db.query(models.Log).filter(models.Log.id == log_id).first()
    if not db_log: return {"error": "Log not found"}
    if not db_log.blockchain_tx_hash:
        return {"verified": False, "reason": "Log was not anchored to the blockchain."}
    log_string = json.dumps({"id": db_log.id, "timestamp": db_log.timestamp.isoformat(), "event_type": db_log.event_type, "description": db_log.description, "ip_address": db_log.ip_address}, sort_keys=True)
    recalculated_hash = hashlib.sha256(log_string.encode()).hexdigest()
    try:
        tx = w3.eth.get_transaction(db_log.blockchain_tx_hash)
        func_obj, func_params = contract_instance.decode_function_input(tx.input)
        on_chain_hash = func_params['_logHash']
        return {"verified": recalculated_hash == on_chain_hash, "recalculated_hash": recalculated_hash, "on_chain_hash": on_chain_hash}
    except Exception as e:
        return {"verified": False, "reason": f"An error occurred during verification: {e}"}
