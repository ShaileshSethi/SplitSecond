@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Splitsecond needs Node.js 20 or newer in PATH. Double-click index.html for offline viewing.
  pause
  exit /b 2
)
node tools\start.mjs %*
if errorlevel 1 pause
