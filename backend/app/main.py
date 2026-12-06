from fastapi import FastAPI
from sqlalchemy import text

from app.apiSecurity import protectApi
from app.db import engine

from app.auth import router as authRouter

from app.sessionAuth import router as sessionRouter

from app.profile import router as profileRouter

from app.account import router as accountRouter

from app.exercises import router as exercisesRouter
from app.programs import router as programsRouter
from app.venues import router as venuesRouter
from app.administration import router as administrationRouter

app = FastAPI(title="Площадка", docs_url=None, redoc_url=None, openapi_url=None)
app.middleware("http")(protectApi)
app.include_router(authRouter)
app.include_router(sessionRouter)
app.include_router(profileRouter)
app.include_router(accountRouter)
app.include_router(venuesRouter)
app.include_router(exercisesRouter)
app.include_router(programsRouter)
app.include_router(administrationRouter)

@app.get("/api/health")
def health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
