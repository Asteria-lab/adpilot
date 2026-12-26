FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 ADPILOT_DISABLE_MODEL=1 ADPILOT_DB=/data/analysis.sqlite3 ADPILOT_GRAPH_DB=/data/graph.sqlite3 LANGSMITH_TRACING=false
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --create-home adpilot && mkdir /data && chown 10001:10001 /data
COPY api ./api
COPY web ./web
COPY sample ./sample
COPY evaluation ./evaluation
COPY adpilot_mcp.py .
USER 10001:10001
EXPOSE 8764
HEALTHCHECK --interval=30s --timeout=4s --start-period=15s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8764/api/health', timeout=3)"
CMD ["python","-m","uvicorn","api.main:app","--host","0.0.0.0","--port","8764","--workers","1"]
