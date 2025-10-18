# backend/app/schemas.py
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

# Log Schemas
class LogCreate(BaseModel):
    event_type: str
    description: str
    ip_address: str

class Log(LogCreate):
    id: int
    timestamp: datetime
    blockchain_tx_hash: str | None = None
    anomaly_reason: str | None = None
    owner_id: int
    class Config:
        from_attributes = True

# Role Schemas
class RoleBase(BaseModel):
    name: str

class Role(RoleBase):
    id: int
    class Config:
        from_attributes = True

# User Schemas
class UserBase(BaseModel):
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class UserCreate(UserBase):
    password: str # Password is required for manual registration

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class User(UserBase):
    id: int
    roles: List[Role] = []
    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    roles: List[str] = []