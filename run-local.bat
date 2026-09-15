@echo off
setlocal
set "ROOT=%~dp0"

title ACRA Local Servers
echo Starting ACRA backend and frontend...

start "ACRA Backend" cmd /k call "%ROOT%run-backend.bat"
start "ACRA Frontend" /D "%ROOT%" cmd /k npm run dev

echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:5173
echo Close the two server windows to stop ACRA.
endlocal