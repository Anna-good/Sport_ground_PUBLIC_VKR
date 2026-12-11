import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from threading import Lock
from time import monotonic
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from jwt.exceptions import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.apiSecurity import requireAllowedOrigin
from app.auth import passwordHasher
from app.db import engine, settings
from app.models import AuthSession, User, UserProfile
from app.schemas import CurrentUserResponse, LoginRequest


router = APIRouter(tags=["Вход и сессия"])

accessCookie = "sport_access"
refreshCookie = "sport_refresh"
accessSeconds = 15 * 60
sessionDays = 7
jwtAlgorithm = "HS256"
jwtIssuer = "sport-ground"

# Даёт выполнить проверку пароля даже для неизвестного email.
dummyPasswordHash = passwordHasher.hash(secrets.token_urlsafe(32))

loginLimit = 5
loginWindowSeconds = 60
loginAttempts: dict[str, tuple[float, int]] = {}
loginAttemptsLock = Lock()


def limitLogin(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"

    with loginAttemptsLock:
        now = monotonic()
        expired = [
            key
            for key, (deadline, _) in loginAttempts.items()
            if deadline <= now
        ]
        for key in expired:
            del loginAttempts[key]

        deadline, count = loginAttempts.get(
            ip, (now + loginWindowSeconds, 0)
        )
        if count >= loginLimit:
            raise HTTPException(
                status_code=429,
                detail="Слишком много попыток входа. Подождите минуту.",
                headers={"Retry-After": str(max(1, int(deadline - now) + 1))},
            )

        loginAttempts[ip] = (deadline, count + 1)


def unauthorized() -> HTTPException:
    return HTTPException(
        status_code=401,
        detail="Войдите в аккаунт заново.",
    )


def hashRefreshToken(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def decodeAccessToken(token: str | None) -> tuple[int, int] | None:
    if not token:
        return None

    try:
        claims = jwt.decode(
            token,
            settings.auth_secret_key,
            algorithms=[jwtAlgorithm],
            issuer=jwtIssuer,
            options={"require": ["iss", "exp", "sub", "sid"]},
        )
        return int(claims["sub"]), int(claims["sid"])
    except (InvalidTokenError, ValueError, TypeError):
        return None


def setSessionCookies(
    response: Response,
    userId: int,
    sessionId: int,
    refreshToken: str,
    sessionExpiresAt: datetime,
) -> None:
    now = datetime.now(UTC)
    accessExpiresAt = min(
        now + timedelta(seconds=accessSeconds),
        sessionExpiresAt,
    )
    accessToken = jwt.encode(
        {
            "iss": jwtIssuer,
            "sub": str(userId),
            "sid": sessionId,
            "exp": accessExpiresAt,
        },
        settings.auth_secret_key,
        algorithm=jwtAlgorithm,
    )

    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        key=accessCookie,
        value=accessToken,
        max_age=max(0, int((accessExpiresAt - now).total_seconds())),
        path="/api",
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite="lax",
    )
    response.set_cookie(
        key=refreshCookie,
        value=refreshToken,
        max_age=max(0, int((sessionExpiresAt - now).total_seconds())),
        path="/api/auth",
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite="lax",
    )


def userResponse(user: User) -> CurrentUserResponse:
    return CurrentUserResponse(id=user.id, email=user.email, role=user.role)


def getCurrentUser(request: Request) -> CurrentUserResponse:
    identity = decodeAccessToken(request.cookies.get(accessCookie))
    if identity is None:
        raise unauthorized()

    userId, sessionId = identity
    with Session(engine) as db:
        user = db.scalar(
            select(User)
            .join(AuthSession, AuthSession.user_id == User.id)
            .where(
                User.id == userId,
                AuthSession.id == sessionId,
                AuthSession.revoked_at.is_(None),
                AuthSession.expires_at > datetime.now(UTC),
                User.consent_revoked_at.is_(None),
            )
        )
        if user is None:
            raise unauthorized()

        return userResponse(user)


CurrentUser = Annotated[CurrentUserResponse, Depends(getCurrentUser)]


@router.post(
    "/api/auth/login",
    response_model=CurrentUserResponse,
    dependencies=[Depends(requireAllowedOrigin), Depends(limitLogin)],
)
def login(payload: LoginRequest, response: Response) -> CurrentUserResponse:
    email = str(payload.email).strip().lower()
    password = payload.password.get_secret_value()

    if not 1 <= len(password) <= 128:
        raise HTTPException(status_code=401, detail="Неверный email или пароль.")

    with Session(engine) as db:
        user = db.scalar(select(User).where(User.email == email))
        storedHash = user.password_hash if user else dummyPasswordHash
        passwordMatches = passwordHasher.verify(password, storedHash)

        if user is None or not passwordMatches or user.consent_revoked_at is not None:
            raise HTTPException(status_code=401, detail="Неверный email или пароль.")

        refreshToken = secrets.token_urlsafe(32)
        authSession = AuthSession(
            user_id=user.id,
            refresh_token_hash=hashRefreshToken(refreshToken),
            expires_at=datetime.now(UTC) + timedelta(days=sessionDays),
        )
        db.add(authSession)
        db.flush()

        result = userResponse(user)
        sessionId = authSession.id
        expiresAt = authSession.expires_at
        db.commit()

    setSessionCookies(response, result.id, sessionId, refreshToken, expiresAt)
    return result


@router.get("/api/me", response_model=CurrentUserResponse)
def me(currentUser: CurrentUser, response: Response) -> CurrentUserResponse:
    response.headers["Cache-Control"] = "no-store"
    with Session(engine) as db:
        name = db.scalar(select(UserProfile.display_name).where(UserProfile.user_id == currentUser.id))
    return currentUser.model_copy(update={"display_name": name})


@router.post(
    "/api/auth/refresh",
    response_model=CurrentUserResponse,
    dependencies=[Depends(requireAllowedOrigin)],
)
def refresh(request: Request, response: Response) -> CurrentUserResponse:
    oldToken = request.cookies.get(refreshCookie)
    if not oldToken:
        raise unauthorized()

    with Session(engine) as db:
        authSession = db.scalar(
            select(AuthSession)
            .where(AuthSession.refresh_token_hash == hashRefreshToken(oldToken))
            .with_for_update()
        )
        if (
            authSession is None
            or authSession.revoked_at is not None
            or authSession.expires_at <= datetime.now(UTC)
        ):
            raise unauthorized()

        user = db.get(User, authSession.user_id)
        if user is None or user.consent_revoked_at is not None:
            raise unauthorized()

        newToken = secrets.token_urlsafe(32)
        authSession.refresh_token_hash = hashRefreshToken(newToken)

        result = userResponse(user)
        sessionId = authSession.id
        expiresAt = authSession.expires_at
        db.commit()

    setSessionCookies(response, result.id, sessionId, newToken, expiresAt)
    return result


@router.post(
    "/api/auth/logout",
    status_code=204,
    dependencies=[Depends(requireAllowedOrigin)],
)
def logout(request: Request) -> Response:
    refreshToken = request.cookies.get(refreshCookie)
    identity = decodeAccessToken(request.cookies.get(accessCookie))

    with Session(engine) as db:
        authSession = None

        if refreshToken:
            authSession = db.scalar(
                select(AuthSession)
                .where(
                    AuthSession.refresh_token_hash == hashRefreshToken(refreshToken)
                )
                .with_for_update()
            )

        if authSession is None and identity is not None:
            userId, sessionId = identity
            authSession = db.scalar(
                select(AuthSession)
                .where(AuthSession.id == sessionId, AuthSession.user_id == userId)
                .with_for_update()
            )

        if authSession is not None and authSession.revoked_at is None:
            authSession.revoked_at = datetime.now(UTC)
            db.commit()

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


@router.get("/api/admin/check", name="admin_check")
def adminCheck(currentUser: CurrentUser):
    if currentUser.role != "content_admin":
        raise HTTPException(status_code=403, detail="Требуется роль администратора.")

    return {"allowed": True, "role": currentUser.role}


@router.get("/api/stats/check", name="stats_check")
def statsCheck(currentUser: CurrentUser):
    if currentUser.role not in {"content_admin", "customer_representative"}:
        raise HTTPException(status_code=403, detail="Нет доступа к статистике.")

    return {"allowed": True, "role": currentUser.role}