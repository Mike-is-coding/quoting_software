@echo off
setlocal
cd /d "%~dp0"

echo Starting the CNC quoting application...
docker compose up --pull always -d
if errorlevel 1 (
    echo Failed to start the Docker Compose project.
    pause
    exit /b 1
)

echo Application started. Frontend: http://localhost:3001
pause
