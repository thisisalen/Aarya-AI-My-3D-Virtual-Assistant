@echo off
echo ====================================
echo Starting Aarya AI Application
echo ====================================
echo.

REM Start Backend Server
echo [1/2] Starting Backend Server...
start "Backend Server" cmd /k "cd /d "%~dp0backend" && npm start"
timeout /t 3 /nobreak >nul

REM Start Frontend Server
echo [2/2] Starting Frontend Server...
start "Frontend Server" cmd /k "cd /d "%~dp0Arya Ai Test 1" && npm run dev"

echo.
echo ====================================
echo Both servers are starting!
echo ====================================
echo Backend: Running lip-sync service
echo Frontend: http://localhost:5173/
echo.
echo Close the opened terminal windows to stop the servers.
echo ====================================
pause
