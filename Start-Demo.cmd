@echo off
cd /d "%~dp0"
title PROBESH - Keep this window open for demo login
where.exe node.exe >nul 2>&1
if errorlevel 1 goto offline
if not exist "node_modules\@electric-sql\pglite" goto offline
node.exe backend\demo.mts --open
if errorlevel 1 pause
exit /b
:offline
echo Node.js 26 or project packages are missing. Opening the offline catalogue.
echo For the full demo install Node.js 26 and run npm ci in this folder.
start "" "%~dp0public\index.html"
pause
