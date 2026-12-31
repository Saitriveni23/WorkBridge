import re
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.database import settings


def public_config():
    url = settings.supabase_url.rstrip("/")
    key = settings.supabase_publishable_key
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url) or not key.startswith("sb_publishable_"):
        raise HTTPException(503, "Configure the Supabase project URL and publishable key.")
    return {"url": url, "key": key}


def authenticated_user(credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer())) -> UUID:
    config = public_config()
    try:
        response = httpx.get(
            config["url"] + "/auth/v1/user",
            headers={"apikey": config["key"], "Authorization": f"Bearer {credentials.credentials}"},
            timeout=6,
        )
        if response.status_code in (400, 401, 403):
            raise HTTPException(401, "Sign in again.", headers={"WWW-Authenticate": "Bearer"})
        response.raise_for_status()
        return UUID(str(response.json()["id"]))
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Authentication service unavailable.") from None
