FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /srv/app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --system --uid 10001 sportground

COPY app ./app
COPY migrations ./migrations
COPY alembic.ini seed_restrictions.sql ./

USER sportground
