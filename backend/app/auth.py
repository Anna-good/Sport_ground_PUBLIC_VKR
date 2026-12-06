from collections import deque
from threading import Lock
from time import monotonic

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pwdlib import PasswordHash
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db import engine
from app.models import User
from app.schemas import RegisterRequest, RegisterResponse


router = APIRouter(prefix="/api/auth", tags=["Аккаунт"])
passwordHasher = PasswordHash.recommended()

consentVersion = "1.0"
registerLimit = 5
registerWindowSeconds = 60

attemptsByIp: dict[str, deque[float]] = {}
attemptsLock = Lock()


def limitRegistration(request: Request) -> None:
    """Допускать до пяти попыток регистрации с одного IP за минуту."""
    clientIp = request.client.host if request.client else "unknown"

    with attemptsLock:
        now = monotonic()
        cutoff = now - registerWindowSeconds

        expiredClients = [
            ip for ip, attempts in attemptsByIp.items() if attempts[-1] <= cutoff
        ]
        for ip in expiredClients:
            del attemptsByIp[ip]

        attempts = attemptsByIp.setdefault(clientIp, deque())
        while attempts and attempts[0] <= cutoff:
            attempts.popleft()

        if len(attempts) >= registerLimit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Слишком много попыток регистрации. Подождите минуту.",
            )

        attempts.append(now)


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limitRegistration)],
)
def register(payload: RegisterRequest) -> RegisterResponse:
    if not payload.consent_accepted:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Подтвердите согласие на обработку персональных данных.",
        )

    if not payload.terms_accepted:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Примите условия использования.",
        )

    email = str(payload.email).strip().lower()
    passwordHash = passwordHasher.hash(payload.password)

    statement = (
        insert(User)
        .values(
            email=email,
            password_hash=passwordHash,
            role="user",
            consent_version=consentVersion,
        )
        .on_conflict_do_nothing(index_elements=[User.email])
        .returning(User.id, User.email)
    )

    with Session(engine) as session:
        row = session.execute(statement).one_or_none()

        if row is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Этот email уже зарегистрирован.",
            )

        response = RegisterResponse(id=row.id, email=row.email)
        session.commit()

    return response