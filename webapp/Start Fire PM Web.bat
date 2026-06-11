@echo off
rem Starts the Fire Alarm PM web application (BS 5839-1:2025).
rem Requires Node.js (https://nodejs.org) to be installed.
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
    echo Node.js is not installed. Download it free from https://nodejs.org and run this again.
    pause
    exit /b 1
)
if not exist node_modules (
    echo First run - installing server dependency...
    call npm install --omit=dev
)
start "" http://localhost:5839
node server/index.js
pause
