FROM python:3.12-slim

ARG APP_VERSION=dev

LABEL org.opencontainers.image.title="refresh_accesstoken" \
      org.opencontainers.image.description="Local mailbox manager, Codex SMS viewer, and persistent secret vault" \
      org.opencontainers.image.source="https://github.com/Wodecj/refresh_accesstoken" \
      org.opencontainers.image.version="${APP_VERSION}"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TZ=Asia/Shanghai

WORKDIR /app

COPY server.py README.md pyproject.toml ./
COPY web ./web

RUN mkdir -p /app/data

EXPOSE 8765

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=10s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8765/api/health', timeout=3).read()" || exit 1

CMD ["python", "server.py", "--host", "0.0.0.0", "--port", "8765"]
