@echo off
title VetShield - Complete Startup
color 0A

echo ========================================
echo    VetShield AI Veterinary System
echo ========================================
echo.
echo Starting all services...
echo.

REM Start API Server in new window
echo [1/2] Starting Backend API Server...
start "VetShield API" cmd /k "cd /d %~dp0 && set PYTHONPATH=D:\Jarrar\Vet\python_libs&& python api/server.py"
timeout /t 3 /nobreak >nul

REM Start Frontend in new window
echo [2/2] Starting Frontend Website...
start "VetShield Frontend" cmd /k "cd /d %~dp0Website && npm run dev"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo    All Services Started!
echo ========================================
echo.
echo Backend API:  http://localhost:8000
echo Frontend:     http://localhost:3000
echo.
echo Press any key to open the website...
pause >nul

start http://localhost:3000

echo.
echo VetShield is running!
echo Close this window to keep services running.
echo.
pause
