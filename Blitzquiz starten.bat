@echo off
cd /d "%~dp0"
start "" http://localhost:5215/
node server.mjs
pause
