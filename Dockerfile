FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim AS runtime

WORKDIR /app

COPY backend/pyproject.toml backend/
COPY backend/soundbar backend/soundbar
RUN pip install --no-cache-dir ./backend

COPY config/ config/
COPY scripts/ scripts/
RUN mkdir -p sounds icons && python scripts/generate_placeholders.py

COPY --from=frontend-build /app/frontend/dist frontend/dist

EXPOSE 8000

CMD ["python", "-m", "soundbar.cli", "--host", "0.0.0.0", "--port", "8000", "--config-path", "/app/config/soundboard.yaml", "--sounds-dir", "/app/sounds", "--icons-dir", "/app/icons", "--frontend-dist", "/app/frontend/dist"]
