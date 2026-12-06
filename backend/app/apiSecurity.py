from threading import Lock
from time import monotonic
from urllib.parse import urlsplit

from fastapi import HTTPException, Request
from starlette.responses import JSONResponse

from app.db import settings


allowedOrigins = frozenset(
    origin.strip()
    for origin in settings.auth_allowed_origins.split(",")
    if origin.strip()
)
safeMethods = {"GET", "HEAD"}


def allowedOrigin(origin: str | None) -> bool:
    return origin is not None and origin in allowedOrigins and origin not in {"*", "null"}


def requireAllowedOrigin(request: Request) -> None:
    if not allowedOrigin(request.headers.get("origin")):
        raise HTTPException(status_code=403, detail="Источник запроса не разрешён.")


def blockedBrowserRequest(request: Request) -> bool:
    origin = request.headers.get("origin")
    if request.headers.get("sec-fetch-site") not in {None, "none", "same-origin"}:
        return True
    if origin is not None or request.method not in safeMethods:
        return not allowedOrigin(origin)

    referer = request.headers.get("referer")
    if referer:
        try:
            url = urlsplit(referer)
        except ValueError:
            return True
        return not allowedOrigin(f"{url.scheme}://{url.netloc}")
    return False


async def protectApi(request: Request, callNext):
    path = request.url.path
    if path != "/api" and not path.startswith("/api/"):
        return await callNext(request)

    if request.method == "OPTIONS" or blockedBrowserRequest(request):
        response = JSONResponse(status_code=403, content={"detail": "Источник запроса не разрешён."})
    else:
        response = await callNext(request)

    response.headers["Cache-Control"] = "no-store"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


catalogRequestsPerWindow = 120
catalogWindowSeconds = 60
maxTrackedClients = 4096

catalogAttempts: dict[str, tuple[float, int]] = {}
catalogLock = Lock()


def limitCatalogRequests(request: Request) -> None:
    # Uvicorn resolves the client IP only through explicitly trusted proxies.
    clientIp = request.client.host if request.client else "unknown"
    with catalogLock:
        now = monotonic()
        deadline, count = catalogAttempts.get(clientIp, (now + catalogWindowSeconds, 0))
        if deadline <= now:
            deadline, count = now + catalogWindowSeconds, 0
        if count >= catalogRequestsPerWindow:
            raise HTTPException(
                status_code=429,
                detail="Слишком много запросов к каталогу. Повторите попытку позже.",
                headers={"Retry-After": str(max(1, int(deadline - now) + 1))},
            )
        if clientIp not in catalogAttempts and len(catalogAttempts) >= maxTrackedClients:
            for expired in [ip for ip, (until, _) in catalogAttempts.items() if until <= now]:
                del catalogAttempts[expired]
            if len(catalogAttempts) >= maxTrackedClients:
                raise HTTPException(status_code=503, detail="Каталог временно перегружен.", headers={"Retry-After": "60"})
        catalogAttempts[clientIp] = (deadline, count + 1)
