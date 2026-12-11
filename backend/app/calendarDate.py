from datetime import UTC, date, datetime
from typing import Annotated

from fastapi import Depends, Header, HTTPException


def clientDate(localDate: Annotated[str | None, Header(alias="X-Local-Date")] = None) -> date:
    today = datetime.now(UTC).date()
    if localDate is None:
        return today
    try:
        requested = date.fromisoformat(localDate)
    except ValueError:
        raise HTTPException(422, detail="Укажите местную дату в формате ГГГГ-ММ-ДД.") from None
    if localDate != requested.isoformat() or abs((requested - today).days) > 1:
        raise HTTPException(422, detail="Проверьте дату и часовой пояс устройства.")
    return requested


ClientDate = Annotated[date, Depends(clientDate)]
