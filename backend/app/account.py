from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, StrictBool
from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from app.db import engine, settings
from app.models import AuthSession, User, UserProfile, UserRestriction
from app.sessionAuth import (
    accessCookie,
    dummyPasswordHash,
    refreshCookie,
    CurrentUser,
    requireAllowedOrigin,
)


router = APIRouter(
    prefix="/api/me",
    tags=["Управление аккаунтом"],
    dependencies=[Depends(requireAllowedOrigin)],
)


class ConfirmAccountAction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirm: StrictBool


def requireConfirmation(payload: ConfirmAccountAction) -> None:
    if not payload.confirm:
        raise HTTPException(status_code=422, detail="Подтвердите действие.")


def lockActiveUser(db: Session, userId: int) -> User:
    user = db.scalar(
        select(User)
        .where(User.id == userId, User.consent_revoked_at.is_(None))
        .with_for_update()
    )
    if user is None:
        raise HTTPException(status_code=401, detail="Войдите в аккаунт заново.")

    return user


def clearAccountCookies() -> Response:
    response = Response(status_code=204)
    response.headers["Cache-Control"] = "no-store"

    response.delete_cookie(
        accessCookie,
        path="/api",
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite="lax",
    )
    response.delete_cookie(
        refreshCookie,
        path="/api/auth",
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite="lax",
    )
    return response


@router.post("/consent/revoke", status_code=204, name="revoke_consent")
def revokeConsent(
    payload: ConfirmAccountAction,
    currentUser: CurrentUser,
) -> Response:
    requireConfirmation(payload)

    with Session(engine) as db, db.begin():
        user = lockActiveUser(db, currentUser.id)
        user.consent_revoked_at = datetime.now(UTC)
        user.password_hash = dummyPasswordHash

        db.execute(delete(UserRestriction).where(UserRestriction.user_id == user.id))
        db.execute(text("DELETE FROM programs WHERE user_id=:id"), {"id": user.id})
        db.execute(delete(UserProfile).where(UserProfile.user_id == user.id))
        db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
        db.execute(text("UPDATE venue_reports SET user_id=NULL,comment='' WHERE user_id=:id"), {"id": user.id})

    return clearAccountCookies()


@router.post("/account/delete", status_code=204, name="delete_account")
def deleteAccount(
    payload: ConfirmAccountAction,
    currentUser: CurrentUser,
) -> Response:
    requireConfirmation(payload)

    with Session(engine) as db, db.begin():
        user = lockActiveUser(db, currentUser.id)
        db.execute(text("UPDATE venue_reports SET user_id=NULL,comment='' WHERE user_id=:id"), {"id": user.id})
        db.delete(user)

    return clearAccountCookies()