@echo off
REM Starts the Enclave Command Terminal on this PC for testing.
REM Needs Python (free from the Microsoft Store). Close this window to stop.
cd /d "%~dp0"
start "" http://localhost:8080/
python -m http.server 8080
if errorlevel 1 (
  echo.
  echo Python was not found. Install "Python 3" from the Microsoft Store, then run this again.
  pause
)
