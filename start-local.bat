@echo off
setlocal
cd /d "%~dp0"
where pnpm >nul 2>nul
if errorlevel 1 (
  echo pnpm is not installed. Install Node.js 22.12+ and pnpm first.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Installing project dependencies (internet required for this first setup)...
  call pnpm install
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)
echo Starting GTA Times Square locally...
call pnpm dev
pause
