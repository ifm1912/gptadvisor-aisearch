FROM python:3.13-slim

WORKDIR /app

# System dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies (hatchling reads README.md from project metadata)
COPY pyproject.toml README.md ./
RUN pip install --no-cache-dir .

# Copy application code
COPY app/ ./app/
COPY static/ ./static/

# Copy default data/logos into paths outside volume mounts (seed on first run)
COPY data/ ./data-defaults/
COPY static/uploads/logos/ ./static-defaults/logos/

# Entrypoint seeds defaults into volumes, then starts uvicorn
COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

# Create non-root user and ensure writable directories
RUN groupadd --system --gid 1001 appgroup && \
    useradd --system --uid 1001 --gid appgroup appuser && \
    mkdir -p /app/data && \
    chown -R appuser:appgroup /app/data /app/static /app/data-defaults /app/static-defaults

EXPOSE 8000

USER appuser

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
    CMD curl -f http://localhost:8000/health || exit 1

ENTRYPOINT ["./entrypoint.sh"]
