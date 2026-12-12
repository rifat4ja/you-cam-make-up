@echo off
title AuraFace Studio - Local Server
echo Menjalankan AuraFace Studio di http://localhost:8765/ ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-server.ps1" -Port 8765 -OpenBrowser
pause
