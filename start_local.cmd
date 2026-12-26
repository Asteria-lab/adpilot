@echo off
cd /d "%~dp0"
set "ADPILOT_LOCAL_MODEL=1"
".venv\Scripts\python.exe" -m uvicorn api.main:app --host 127.0.0.1 --port 8764
if errorlevel 1 pause
