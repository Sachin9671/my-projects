@echo off
setlocal
cd /d "%~dp0"
title BusGo - Run

echo ==================================================
echo    BusGo - Starting Application
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 goto no_node

where npm.cmd >nul 2>&1
if errorlevel 1 goto no_npm

if not exist "src\main.jsx" goto missing_src
if not exist "node_modules\vite\bin\vite.js" goto missing_deps
if not exist "node_modules\react\package.json" goto missing_deps

netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 goto already_running

echo Starting BusGo server on http://localhost:5173 ...
echo Browser will open automatically. Keep this window open while using BusGo.
echo Press Ctrl+C to stop the server.
echo.
call npm.cmd run dev
if errorlevel 1 goto run_failed
goto end

:already_running
echo BusGo is already running on port 5173. Opening browser...
start "" "http://localhost:5173"
goto end

:no_node
echo [ERROR] Node.js is not installed or not in PATH.
echo Please install Node.js v18+ from https://nodejs.org
pause
exit /b 1

:no_npm
echo [ERROR] npm was not found in PATH.
echo Please reinstall Node.js from https://nodejs.org
pause
exit /b 1

:missing_src
echo [ERROR] Source folder "src\main.jsx" is missing.
pause
exit /b 1

:missing_deps
echo [ERROR] Dependencies are not installed or incomplete.
echo Please run "Install_And_Run.bat" first.
pause
exit /b 1

:run_failed
echo.
echo [ERROR] Failed to start BusGo. See the error message above.
pause
exit /b 1

:end
endlocal
