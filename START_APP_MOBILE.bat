@echo off
echo ====================================
echo  Aarya AI - Mobile Testing Mode
echo ====================================
echo.

REM Get the local IP address automatically
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4" ^| findstr /v "169.254"') do (
    set IP=%%a
    goto :found
)
:found
set IP=%IP: =%

REM Start Backend Server
echo [1/2] Starting Backend Server...
start "Backend Server" cmd /k "cd /d "%~dp0backend" && npm start"
timeout /t 3 /nobreak >nul

REM Start Frontend Server (with host flag to allow mobile access)
echo [2/2] Starting Frontend Server...
start "Frontend Server" cmd /k "cd /d "%~dp0Arya Ai Test 1" && npm run dev -- --host"

echo.
echo ====================================
echo  Both servers are starting!
echo ====================================
echo.
echo  On your PC (browser):
echo    http://localhost:5174/
echo.
echo  On your MOBILE (same Wi-Fi):
echo    http://%IP%:5174/
echo.
echo.
echo  Scan this URL on your phone:
echo  http://%IP%:5174/
echo.
echo  Close the opened terminal windows
echo  to stop the servers.
echo ====================================
pause
