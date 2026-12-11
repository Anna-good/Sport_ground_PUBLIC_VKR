from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, StrictBool, SecretStr


class RegisterRequest(BaseModel):
    email: Annotated[EmailStr, Field(max_length=254)]
    password: Annotated[str, Field(min_length=8, max_length=128)]
    consent_accepted: StrictBool
    terms_accepted: StrictBool


class RegisterResponse(BaseModel):
    id: int
    email: EmailStr



class LoginRequest(BaseModel):
    email: EmailStr
    password: SecretStr


class CurrentUserResponse(BaseModel):
    display_name: str | None = None
    id: int
    email: EmailStr
    role: str