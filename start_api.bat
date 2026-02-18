@echo off
echo ========================================
echo Starting VetShield API Server
echo ========================================
echo.

REM Add python_libs to Python path
set PYTHONPATH=D:\Jarrar\Vet\python_libs;%PYTHONPATH%

echo Starting API server...
python api/server.py

pause
