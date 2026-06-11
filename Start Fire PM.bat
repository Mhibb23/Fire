@echo off
rem Launches the Fire Alarm Project Manager. Requires Python 3 installed
rem with "Add python.exe to PATH" ticked (see README.md).
cd /d "%~dp0"
where pythonw >nul 2>&1
if %errorlevel%==0 (
    start "" pythonw fire_pm.py
) else (
    python fire_pm.py
    if errorlevel 1 pause
)
