@echo off
setlocal
cd /d "%~dp0"

echo Stopping the CNC quoting application...
docker compose stop
if errorlevel 1 (
    echo Failed to stop the Docker Compose project.
    pause
    exit /b 1
)

echo Application stopped.
pause
