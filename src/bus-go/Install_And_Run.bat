@echo off
setlocal
cd /d "%~dp0"
title BusGo - Install and Run

echo ==================================================
echo    BusGo - Install Dependencies ^& Run
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 goto no_node

where npm.cmd >nul 2>&1
if errorlevel 1 goto no_npm

if not exist "src\main.jsx" goto missing_src

if not exist "node_modules" goto do_install
if not exist "node_modules\vite\bin\vite.js" goto clean_node_modules
if not exist "node_modules\react\package.json" goto clean_node_modules
goto do_install

:clean_node_modules
echo Removing incomplete node_modules folder...
rmdir /s /q "node_modules"

:do_install
echo Installing project dependencies...
call npm.cmd install
if errorlevel 1 goto install_failed

if not exist "node_modules\vite\bin\vite.js" goto install_failed
if not exist "node_modules\react\package.json" goto install_failed

echo.
echo Dependencies installed successfully!
echo.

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

:install_failed
echo.
echo [ERROR] npm install failed or dependencies are incomplete.
pause
exit /b 1

:run_failed
echo.
echo [ERROR] Failed to start BusGo. See the error message above.
pause
exit /b 1

:end
endlocal
