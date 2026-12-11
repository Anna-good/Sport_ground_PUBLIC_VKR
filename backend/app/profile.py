from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, StrictBool, StringConstraints
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.calendarDate import ClientDate
from app.db import engine
from app.fitnessThresholds import fitnessThresholds
from app.models import RestrictionType, User, UserProfile, UserRestriction
from app.sessionAuth import CurrentUser, requireAllowedOrigin


router = APIRouter(prefix="/api/me", tags=["Анкета"])

Goal = Literal["weight_loss", "strength", "maintenance", "wellness"]
RestrictionCode = Literal[
    "jumps",
    "hangs",
    "spinal_loading",
    "deep_squats",
    "floor_exercises",
]
TestNumber = Annotated[int, Field(strict=True, ge=0, le=999)]


class SelfTest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    push: TestNumber
    squat: TestNumber
    pull: TestNumber
    plank: TestNumber


class ProfileInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    goal: Goal
    sessions_per_week: Annotated[int, Field(strict=True, ge=1, le=5)]
    session_minutes: Literal[20, 30, 45, 60]
    birth_year: Annotated[int, Field(strict=True, ge=1920)]
    display_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)]
    restriction_codes: list[RestrictionCode] = Field(max_length=5)
    par_q_acknowledged: StrictBool
    self_test: SelfTest | None = None


class ProfileOutput(BaseModel):
    goal: Goal
    sessions_per_week: int
    session_minutes: int
    birth_year: int
    display_name: str | None
    restriction_codes: list[RestrictionCode]
    par_q_acknowledged: bool
    fitness_level: int


def calculateLevel(test: SelfTest) -> int:
    scores = [
        1 + sum(result >= threshold for threshold in fitnessThresholds[name])
        for name, result in test.model_dump().items()
    ]
    return sum(scores) // len(scores)


def profileResponse(
    profile: UserProfile,
    codes: list[str],
) -> ProfileOutput:
    return ProfileOutput(
        goal=profile.goal,
        sessions_per_week=profile.sessions_per_week,
        session_minutes=profile.session_minutes,
        birth_year=profile.birth_year,
        display_name=profile.display_name,
        restriction_codes=codes,
        par_q_acknowledged=profile.par_q_acknowledged,
        fitness_level=profile.fitness_level,
    )


@router.get("/profile", response_model=ProfileOutput | None, name="get_profile")
def getProfile(currentUser: CurrentUser, response: Response):
    response.headers["Cache-Control"] = "no-store"

    with Session(engine) as db:
        profile = db.get(UserProfile, currentUser.id)
        if profile is None:
            return None

        codes = list(
            db.scalars(
                select(RestrictionType.code)
                .join(
                    UserRestriction,
                    UserRestriction.restriction_id == RestrictionType.id,
                )
                .where(UserRestriction.user_id == currentUser.id)
                .order_by(RestrictionType.code)
            )
        )
        return profileResponse(profile, codes)


@router.put(
    "/profile",
    response_model=ProfileOutput,
    dependencies=[Depends(requireAllowedOrigin)], name="save_profile",
)
def saveProfile(
    payload: ProfileInput,
    currentUser: CurrentUser,
    today: ClientDate,
    response: Response,
):
    response.headers["Cache-Control"] = "no-store"
    if payload.birth_year > today.year:
        raise HTTPException(422, detail="Год рождения не может быть в будущем.")
    codes = sorted(set(payload.restriction_codes))

    with Session(engine) as db:
        # Два сохранения одного аккаунта выполняются по очереди.
        userId = db.scalar(
            select(User.id)
            .where(
                User.id == currentUser.id,
                User.consent_revoked_at.is_(None),
            )
            .with_for_update()
        )
        if userId is None:
            raise HTTPException(status_code=401, detail="Войдите в аккаунт заново.")

        restrictions = db.scalars(
            select(RestrictionType).where(RestrictionType.code.in_(codes))
        ).all()
        if len(restrictions) != len(codes):
            raise HTTPException(
                status_code=503,
                detail="Справочник исключений не заполнен. Выполните seed_restrictions.sql.",
            )

        profile = db.get(UserProfile, userId)
        if profile is None:
            profile = UserProfile(user_id=userId, fitness_level=1)
            db.add(profile)

        profile.goal = payload.goal
        profile.sessions_per_week = payload.sessions_per_week
        profile.session_minutes = payload.session_minutes
        profile.birth_year = payload.birth_year
        profile.display_name = payload.display_name
        profile.par_q_acknowledged = payload.par_q_acknowledged

        if payload.self_test is not None:
            profile.fitness_level = calculateLevel(payload.self_test)

        db.execute(
            delete(UserRestriction).where(UserRestriction.user_id == userId)
        )
        db.add_all(
            UserRestriction(user_id=userId, restriction_id=restriction.id)
            for restriction in restrictions
        )

        result = profileResponse(profile, codes)
        db.commit()
        return result