from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('user', 'content_admin', 'customer_representative')",
            name="ck_users_role",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(32), server_default="user")
    consent_version: Mapped[str] = mapped_column(String(32))
    consent_accepted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )
    consent_revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
    )

class UserProfile(Base):
    __tablename__ = "user_profiles"
    __table_args__ = (
        CheckConstraint(
            "sessions_per_week BETWEEN 1 AND 5",
            name="ck_user_profiles_frequency",
        ),
        CheckConstraint(
            "session_minutes IN (20, 30, 45, 60)",
            name="ck_user_profiles_duration",
        ),
        CheckConstraint(
            "fitness_level BETWEEN 1 AND 5",
            name="ck_user_profiles_level",
        ),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    goal: Mapped[str] = mapped_column(String(50))
    sessions_per_week: Mapped[int] = mapped_column()
    session_minutes: Mapped[int] = mapped_column()
    birth_year: Mapped[int] = mapped_column()
    display_name: Mapped[str | None] = mapped_column(String(30))
    fitness_level: Mapped[int] = mapped_column(server_default="1")
    par_q_acknowledged: Mapped[bool] = mapped_column(
        Boolean,
        server_default=text("false"),
    )


class RestrictionType(Base):
    __tablename__ = "restriction_types"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(50), unique=True)
    name: Mapped[str] = mapped_column(String(100))


class UserRestriction(Base):
    __tablename__ = "user_restrictions"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    restriction_id: Mapped[int] = mapped_column(
        ForeignKey("restriction_types.id"),
        primary_key=True,
    )


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    refresh_token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))