@echo off
echo Starting Standalone Placement Prep Kit (Elite Edition)...
echo Port: 3001
echo Path: http://127.0.0.1:3001
echo.
npx -y http-server -p 3001 -o index.html -c-1
pause
