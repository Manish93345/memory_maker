
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       gcc \
       libpq-dev \
       supervisor \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY . .



RUN useradd --system --create-home --uid 10001 app \
    && mkdir -p /var/log/supervisor \
    && chown -R app:app /app /var/log/supervisor

EXPOSE 8000

CMD ["sh", "-c", "python manage.py collectstatic --noinput && exec supervisord -n -c /app/deploy/supervisord.conf"]
