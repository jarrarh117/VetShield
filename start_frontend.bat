@echo off
echo ========================================
echo Starting VetShield Frontend
echo ========================================
echo.

cd Website
echo Starting development server...
echo Frontend will be available at http://localhost:3000 or http://localhost:3001
echo.
call npm run dev

pause
