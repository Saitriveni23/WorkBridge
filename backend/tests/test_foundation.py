from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app import database, main
from app.models import Profile, Skill, UserRole


@pytest.fixture()
def db(tmp_path, monkeypatch):
    engine = database.build_engine(f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(main, "engine", engine)
    yield engine
    engine.dispose()


def test_migration_and_api(db):
    config = Config(str(database.ROOT / "alembic.ini"))
    with TestClient(main.app) as client:
        assert client.get("/api/v1/health").json()["payments"] == "simulated"
        assert client.get("/api/v1/ready").status_code == 503
        assert client.get("/api/v1/me").status_code == 401
        assert client.get("/api/v1/skills").status_code == 503
        command.upgrade(config, "head")
        assert client.get("/api/v1/ready").status_code == 200
        with db.begin() as conn:
            conn.execute(Skill.__table__.insert(), [{"name": "Python"}, {"name": "Design"}])
        assert client.get("/api/v1/skills").json() == ["Design", "Python"]
        command.downgrade(config, "base")
        assert client.get("/api/v1/ready").status_code == 503


def test_profile_api_roundtrip(db, monkeypatch):
    from app.auth import authenticated_user

    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    first, second = uuid4(), uuid4()
    identity = {"uid": first}
    monkeypatch.setitem(main.app.dependency_overrides, authenticated_user, lambda: identity["uid"])
    path = "/api/v1/me"
    profile = dict(display_name="Test", organization="Club", roles=["organizer", "student"],
                   skills=["Design"], weekly_capacity_hours=6, availability=[
                       dict(weekday=4, start_minute=600, end_minute=720, timezone="Asia/Kolkata")
                   ])
    with TestClient(main.app) as client:
        assert client.get(path).json() is None
        saved = client.put(path, json=profile)
        assert saved.status_code == 200
        assert client.get(path).json() == saved.json()
        assert client.put(path, json=profile | {"user_id": str(second)}).status_code == 422
        identity["uid"] = second
        assert client.get(path).json() is None
        identity["uid"] = first
        assert client.put(path, json=profile | {"skills": [], "availability": []}).status_code == 200
        assert client.get(path).json()["availability"] == []


def test_role_constraints(db):
    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    uid = uuid4()
    with db.begin() as conn:
        conn.execute(Profile.__table__.insert(), {"id": uid, "display_name": "Test"})
        for role in ("student", "organizer"):
            conn.execute(UserRole.__table__.insert(), {"user_id": uid, "role": role})
    for user_id, role in [(uid, "student"), (uid, "admin"), (uuid4(), "student")]:
        with pytest.raises(IntegrityError), db.begin() as conn:
            conn.execute(UserRole.__table__.insert(), {"user_id": user_id, "role": role})


def test_profile_isolation(db):
    from pydantic import ValidationError
    from app.profiles import Account, get_account, save_account

    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    first, second = uuid4(), uuid4()
    slot = dict(weekday=0, start_minute=600, end_minute=660, timezone="Asia/Kolkata")
    payload = dict(display_name="Sam", organization="Club", roles=["student", "organizer"],
                   skills=["Python"], availability=[slot], weekly_capacity_hours=10)
    save_account(Account(**payload), first)
    for invalid in [dict(roles=["admin"]), dict(user_id=second),
                    dict(availability=[slot, slot]), dict(skills=["Go", "go"])]:
        with pytest.raises(ValidationError):
            Account(**(payload | invalid))
    assert get_account(first).availability[0].model_dump() == slot
    assert get_account(second) is None
    save_account(Account(**(payload | dict(display_name="Other"))), second)
    assert get_account(first).display_name == "Sam"
    save_account(Account(**(payload | dict(skills=[], availability=[]))), first)
    assert get_account(first).skills == []
    assert get_account(second).skills == ["Python"]


def test_token_verification(monkeypatch):
    import httpx
    from fastapi import HTTPException
    from fastapi.security import HTTPAuthorizationCredentials
    from app import auth

    monkeypatch.setattr(database.settings, "supabase_url", "https://example.supabase.co")
    monkeypatch.setattr(database.settings, "supabase_publishable_key", "sb_publishable_test")
    uid = uuid4()

    def verify(url, headers, timeout):
        assert url == "https://example.supabase.co/auth/v1/user"
        assert headers["apikey"] == "sb_publishable_test"
        code = 200 if headers["Authorization"] == "Bearer valid" else 401
        return httpx.Response(code, json={"id": str(uid)}, request=httpx.Request("GET", url))

    monkeypatch.setattr(auth.httpx, "get", verify)
    assert set(auth.public_config()) == {"url", "key"}
    assert auth.authenticated_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="valid")) == uid
    with pytest.raises(HTTPException) as error:
        auth.authenticated_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="invalid"))
    assert error.value.status_code == 401


def test_database_diagnostics_hide_password():
    private = "test-password-marker"
    config = database.Settings(_env_file=None, database_url=f"postgresql://user:{private}@example.org/db")
    assert private not in repr(config)
    with pytest.raises(ValueError) as error:
        database.build_engine(f"postgresql://example.org:{private}/db")
    assert private not in str(error.value)


def test_auth_and_profile_http(db, monkeypatch):
    import httpx
    from app import auth

    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    monkeypatch.setattr(auth, "public_config", lambda: {"url": "https://example.invalid", "key": "test"})
    uid = uuid4()

    def verify(url, headers, timeout):
        token = headers["Authorization"]
        if token == "Bearer unavailable":
            raise httpx.ConnectError("test outage")
        status = 200 if token == "Bearer valid" else 401
        return httpx.Response(status, json={"id": str(uid)}, request=httpx.Request("GET", url))

    monkeypatch.setattr(auth.httpx, "get", verify)
    profile = dict(display_name="Test", roles=["student"], skills=["Python"],
                   weekly_capacity_hours=5, availability=[])
    with TestClient(main.app) as client:
        for token, status in [("expired", 401), ("unavailable", 503), ("valid", 200)]:
            client.headers["Authorization"] = f"Bearer {token}"
            assert client.put("/api/v1/me", json=profile).status_code == status
        assert client.get("/api/v1/me").json()["skills"] == ["Python"]


@pytest.mark.parametrize("decision", ["approved", "rejected"])
def test_marketplace_permissions(db, monkeypatch, decision):
    from app.auth import authenticated_user

    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    student, employer, other = uuid4(), uuid4(), uuid4()
    uid = student
    monkeypatch.setitem(main.app.dependency_overrides, authenticated_user, lambda: uid)
    profile = dict(display_name="Test", roles=["student"], skills=[], weekly_capacity_hours=5, availability=[])
    brief = dict(title="Assistant", category="Part-Time & Flexible Jobs", description="Help",
                 skills=[], compensation="500", duration="1 day", estimatedHours=1, deadline="Friday",
                 workMode="Remote", location="Remote", availableDaysNeeded=[], deliverables=[])
    path = "/api/v1/opportunities"
    inbox = "/api/v1/employer/applications"
    with TestClient(main.app) as client:
        assert client.put("/api/v1/me", json=profile).status_code == 200
        assert client.put("/api/v1/me", json=profile | dict(roles=["employer"])).status_code == 403
        assert client.post(path, json=brief).status_code == 403
        assert client.get(inbox).status_code == 403
        uid = employer
        assert client.put("/api/v1/me", json=profile | dict(roles=["employer"])).status_code == 200
        posted = client.post(path, json=brief)
        assert posted.status_code == 201
        apply = path + "/" + posted.json()["id"] + "/apply"
        assert client.post(apply).status_code == 403
        uid = student
        assert client.get(path).json()[0]["mine"] is False
        assert client.post(apply).status_code == 201
        assert client.post(apply).status_code == 409
        assert client.get(path).json()[0]["applied"] is True
        uid = other
        assert client.put("/api/v1/me", json=profile | dict(roles=["employer"])).status_code == 200
        assert client.get(inbox).json() == []
        uid = employer
        assert client.get(inbox).json()[0]["title"] == "Assistant"

        entry = client.get(inbox).json()[0]
        assert entry["status"] == "pending"
        endpoint = f"{inbox}/{entry['listingId']}/{entry['applicantId']}"
        payload = {"status": decision}
        uid = student
        assert client.put(endpoint, json=payload).status_code == 403
        assert client.get(path).json()[0]["applicationStatus"] == "pending"
        uid = other
        assert client.put(endpoint, json=payload).status_code == 404
        uid = employer
        assert client.put(endpoint, json={"status": "pending"}).status_code == 422
        assert client.put(endpoint, json=payload).status_code == 200
        assert client.put(endpoint, json=payload).status_code == 200
        opposite = "approved" if decision == "rejected" else "rejected"
        assert client.put(endpoint, json={"status": opposite}).status_code == 409
        assert client.get(inbox).json()[0]["status"] == decision
        uid = other
        assert client.get(path).json()[0]["applicationStatus"] is None
        uid = student
        assert client.get(path).json()[0]["applicationStatus"] == decision

        if decision == "approved":
            jobs = client.get("/api/v1/work").json()
            assert jobs[0]["stage"] == "agreement"
            route = endpoint.replace("/employer/applications/", "/work/")
            def act(action, note=""):
                return client.post(route, json={"action":action,"note":note})
            assert act("submit","early").status_code == 409
            assert act("accept").status_code == 200
            assert act("submit","draft").status_code == 200
            assert act("complete","self").status_code == 403
            uid = other
            assert client.get("/api/v1/work").json() == []
            assert act("complete","wrong employer").status_code == 403
            assert act("message","private").status_code == 403
            uid = student
            assert act("dispute","Scope changed").status_code == 200
            uid = employer
            assert act("complete","premature").status_code == 409
            assert act("resolve","unilateral").status_code == 403
            assert act("message","Keep the original scope").status_code == 200
            uid = student
            assert act("resolve","Agreed").status_code == 200
            uid = employer
            assert act("revise","Check totals").status_code == 200
            uid = student
            assert act("submit","corrected").status_code == 200
            uid = employer
            assert act("complete","Great job").status_code == 200
            assert act("complete","duplicate").status_code == 409
            uid = student
            saved = client.get("/api/v1/work").json()[0]
            assert saved["stage"] == "completed" and len(saved["history"]) == 8
            assert act("message","late").status_code == 409
            assert saved["history"][3]["actor"] == "employer"
            assert saved["history"][-1]["note"] == "Great job"
        else:
            assert client.get("/api/v1/work").json() == []


def test_sessions_and_events(db,monkeypatch):
    from app.auth import authenticated_user
    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    learner,tutor,organizer = uuid4(),uuid4(),uuid4()
    monkeypatch.setitem(main.app.dependency_overrides, authenticated_user, lambda: uid)
    monkeypatch.setattr(main.app.state, "demo_tutor", tutor, raising=False)
    with TestClient(main.app) as client:
        for uid,role in [(learner,"student"),(tutor,"tutor"),(organizer,"organizer")]:
            payload=dict(display_name=role,roles=[role],weekly_capacity_hours=2,availability=[],skills=[])
            assert client.put("/api/v1/me",json=payload).status_code==200
        uid=learner
        path="/api/v1/tutors/sana"
        slot=client.get(path+"/slots").json()[0]
        result=client.post(path+"/book",json={"slot":slot})
        assert result.status_code==201 and result.json()["status"]=="requested"
        assert client.post(path+"/book",json={"slot":slot}).status_code==409
        booking="/api/v1/bookings/"+result.json()["id"]
        assert client.put(booking,json={"status":"confirmed"}).status_code==403
        uid=tutor
        assert client.put(booking,json={"status":"confirmed"}).status_code==200
        uid=organizer
        assert client.get("/api/v1/bookings").json()==[]
        event={"day":"2099-01-01","title":"Campus","venue":"Hall"}
        assert client.post("/api/v1/events",json={**event,"day":"2000-01-01"}).status_code==422
        registration="/api/v1/events/"+client.post("/api/v1/events",json=event).json()["id"]
        uid=learner
        upcoming=client.get("/api/v1/events").json()
        assert len(upcoming)==1 and upcoming[0]["title"]=="Campus" and not upcoming[0]["mine"]
        assert client.post("/api/v1/events",json=event).status_code==403
        assert client.put(registration).status_code==200
        assert client.get("/api/v1/events").json()[0]["attendees"]==[]
        assert client.put(booking,json={"status":"cancelled"}).status_code==200
        assert slot in client.get(path+"/slots").json()
        uid=organizer
        assert client.get("/api/v1/events").json()[0]["attendees"]==["student"]


@pytest.mark.parametrize("kind,role,customer", [
    ("volunteer","organizer","student"), ("service","contributor","employer"),
    ("gig","employer","contributor")])
def test_offer_flow(db,monkeypatch,kind,role,customer):
    from app.auth import authenticated_user
    command.upgrade(Config(str(database.ROOT / "alembic.ini")), "head")
    owner,sender,other=uuid4(),uuid4(),uuid4()
    monkeypatch.setitem(main.app.dependency_overrides, authenticated_user, lambda: uid)
    path="/api/v1/offers"
    with TestClient(main.app) as c:
        for uid,r in [(owner,role),(sender,customer),(other,"tutor")]:
            assert c.put("/api/v1/me",json=dict(display_name=r,skills=[],availability=[],
                         roles=[r],weekly_capacity_hours=5)).status_code==200
        post=dict(kind=kind,title="Example",description="Example role",requirements="Examples",
                  skills=["Editing"],price="₹900",schedule="Saturday",category="Startup & Company Projects")
        if kind=="volunteer":
            post.update(venue="Remote",duration="4 hours",role="Host",paid=False)
        uid=sender
        assert c.post(path,json=post).status_code==403
        uid=owner
        key=c.post(path,json=post).json()["id"]
        submit=path+"/"+key+"/requests"
        body=dict(message="My portfolio",preferred="Saturday")
        assert c.post(submit,json=body).status_code==403
        uid=sender
        result=c.post(submit,json=body)
        assert result.status_code==201 and result.json()["status"]=="pending"
        assert c.post(submit,json=body).status_code==409
        reply="/api/v1/offer-requests/"+result.json()["id"]
        assert c.put(reply,json={"status":"accepted"}).status_code==403
        uid=other
        assert not c.get(path).json()["activity"]
        assert c.put(reply,json={"status":"accepted"}).status_code==404
        uid=owner
        assert c.get(path).json()["activity"][0]["incoming"]
        assert c.put(reply,json={"status":"accepted"}).status_code==200
        assert c.put(reply,json={"status":"declined"}).status_code==409
        uid=sender
        assert c.get(path).json()["activity"][0]["status"]=="accepted"
        assert c.put(reply,json={"status":"cancelled"}).status_code==200
        assert c.post(submit,json=body).status_code==201
