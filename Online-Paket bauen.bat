@echo off
cd /d "%~dp0"
node tools\online-build.mjs
echo.
echo Den INHALT von "online" (nicht den Ordner selbst) ins private GitHub-Repo hochladen.
echo Anleitung: ONLINE-ANLEITUNG.txt
start "" "%~dp0online"
pause
