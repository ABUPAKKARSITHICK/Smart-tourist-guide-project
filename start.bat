@echo off
echo Starting Smart Tourist System (Node.js)...
start cmd /k "cd /d "%~dp0" && node server.js"

echo Opening Browser...
timeout /t 3 >nul
start http://localhost:3000/
