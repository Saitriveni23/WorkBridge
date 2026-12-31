# Local-only sandbox. Launch separately with python demo.py.
import os
import secrets
import sqlite3
import hashlib
import time
from pathlib import Path
from uuid import uuid4, UUID

if __name__ != "__main__":
    raise RuntimeError("Run demo.py as a standalone process.")
os.environ["WORKBRIDGE_LOCAL_DEMO"] = "1"

import uvicorn
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from alembic import command
from alembic.config import Config
from app.database import ROOT, engine
from app.auth import authenticated_user
from app.main import app
from app.profiles import Account, save_account
from app.marketplace import Brief, publish

assert engine.dialect.name=="sqlite" and Path(engine.url.database).resolve()==ROOT/"demo.db"
command.upgrade(Config(str(ROOT/"alembic.ini")), "head")
logins=ROOT/"demo-auth.db"
output=ROOT.parent.parent/"WorkBridge-demo-logins.txt"


def digest(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600000)


with sqlite3.connect(logins) as db:
    db.execute("CREATE TABLE IF NOT EXISTS accounts(email TEXT PRIMARY KEY, uid TEXT, salt BLOB, verifier BLOB)")
    if not db.execute("SELECT count(*) FROM accounts").fetchone()[0]:
        rows=[]
        for role,name in [("employer","Meera Shah"),("student","Nina Roy"),("contributor","Ayaan Das"),
                          ("organizer","Zoya Rao"),("tutor","Sana Ali")]:
            uid=uuid4()
            email=role+"@workbridge.test"
            password=secrets.token_urlsafe(16)
            salt=secrets.token_bytes(16)
            db.execute("INSERT INTO accounts VALUES(?,?,?,?)",(email,str(uid),salt,digest(password,salt)))
            rows.append(f"{role.title():14} {email:32} {password}")
            save_account(Account(display_name=name,roles=[role],weekly_capacity_hours=10,
                         skills=["Python","Excel"],availability=[],college="Demo College",
                         organization={"employer":"Studio Grove","organizer":"Makers Club"}.get(role)),uid)
            if role=="employer":
                publish(Brief(title="Create a monthly sales summary", category="One-Time Tasks & Freelance Work",
                        description="Use sample sales records to build a monthly summary and chart.",
                        skills=["Excel"],compensation="₹1,500",duration="5 days",estimatedHours=4,
                        deadline="5 days after agreement",workMode="Remote",location="Remote",
                        availableDaysNeeded=["Sat"],deliverables=[dict(id="summary",text="Summary workbook and chart")]),uid)
        with output.open("x",encoding="utf8") as f:
            print("WorkBridge | Local test accounts", "http://localhost:3000/demo", "",
                  "Role           Email                            Password",*rows,"",
                  "Open /demo in separate tabs for each role. These accounts share demo data only.",
                  "The tutor manages all sample calendars. Use fictional data only.",sep=chr(10),file=f)
    app.state.demo_tutor=UUID(db.execute("SELECT uid FROM accounts WHERE email='tutor@workbridge.test'").fetchone()[0])

    app.state.sample_owners = {
        kind: UUID(db.execute("SELECT uid FROM accounts WHERE email=?",(role+"@workbridge.test",)).fetchone()[0])
        for kind,role in [("volunteer","organizer"),("service","contributor"),("gig","employer")]
    }

sessions={}


class Login(BaseModel):
    email:str=Field(max_length=150)
    password:str=Field(max_length=200)


@app.post("/api/v1/demo/login")
def login(body:Login):
    with sqlite3.connect(logins) as db:
        row=db.execute("SELECT uid,salt,verifier FROM accounts WHERE email=?",(body.email.strip().lower(),)).fetchone()
    if not row or not secrets.compare_digest(digest(body.password,row[1]),row[2]):
        raise HTTPException(401,"Incorrect demo login.")
    token=secrets.token_urlsafe(32)
    sessions[token]=(UUID(row[0]),time.time()+8*3600)
    return dict(id=row[0],token=token,email=body.email)


def demo_user(auth:HTTPAuthorizationCredentials=Depends(HTTPBearer())):
    session=sessions.get(auth.credentials)
    if not session or session[1]<=time.time():
        raise HTTPException(401,"Demo session expired.")
    return session[0]


@app.post("/api/v1/demo/logout")
def logout(auth:HTTPAuthorizationCredentials=Depends(HTTPBearer())):
    sessions.pop(auth.credentials,None)
    return {"ok":True}


app.dependency_overrides[authenticated_user]=demo_user
uvicorn.run(app,host="127.0.0.1",port=8001,access_log=False)
