@echo off
cd /d "%~dp0"
call npm.cmd run demo
if errorlevel 1 pause
