@echo off
title Black Pulsar RS 200 - Full-Stack Auto-Sync Garage
cd /d "%~dp0"
echo.
echo  =========================================================
echo    BLACK PULSAR RS 200 - AUTO-SYNC FULL-STACK GARAGE
echo    URL: http://localhost:5520/index.html
echo    Any new project folder you drop here auto-adds LIVE!
echo    (Keep this window open while using React & Auto-Sync)
echo  =========================================================
echo.
where node >nul 2>nul
if %ERRORLEVEL%==0 (
  start "" "http://localhost:5520/index.html"
  node "rs200-hub\server.mjs"
) else (
  echo [INFO] Node.js not found - falling back to Python static server.
  start "" "http://localhost:5520/index.html"
  python -m http.server 5520
)
