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

# Create non-root user and ensure writable directories
RUN groupadd --system --gid 1001 appgroup && \
    useradd --system --uid 1001 --gid appgroup appuser && \
    mkdir -p /app/data && \
    chown -R appuser:appgroup /app/data /app/static

EXPOSE 8000

USER appuser

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
    CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
