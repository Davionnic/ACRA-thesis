@echo off
title ACRA Backend
cd /d "%~dp0code"
if exist ".venv\Scripts\python.exe" (
	".venv\Scripts\python.exe" server.py
) else if exist "..\..\Python312\python.exe" (
	"..\..\Python312\python.exe" server.py
) else (
	echo ACRA backend Python environment was not found.
	echo Run start-dev.ps1 once to create code\.venv and install dependencies.
	pause
	exit /b 1
)
pause

