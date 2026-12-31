from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError

from app.database import engine, settings
from app.profiles import router
from app.marketplace import marketplace
from app.work import router as work
from app.models import Base, Skill
from app.offers import router as offers

app = FastAPI(title="WorkBridge", version="0.1.0")
app.include_router(router)
app.include_router(marketplace)
app.include_router(work)
app.include_router(offers)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["GET", "PUT", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(SQLAlchemyError)
async def database_error(request, exc):
    return JSONResponse(status_code=503, content={"detail": "Database unavailable. Please retry later."})


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "payments": "simulated"}


@app.get("/api/v1/ready", responses={503: {"description": "Database unavailable or schema missing"}})
def ready():
    try:
        with engine.connect() as connection:
            for table in Base.metadata.sorted_tables:
                connection.execute(select(table).limit(0))
    except SQLAlchemyError:
        raise HTTPException(503, "Database unavailable or migrations pending") from None
    return {"status": "ready"}


@app.get("/api/v1/skills", response_model=list[str])
def list_skills():
    with engine.connect() as connection:
        return list(connection.scalars(select(Skill.name).order_by(Skill.name)))

