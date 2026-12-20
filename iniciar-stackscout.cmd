@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo No se ha encontrado Node.js. Instala Node 22 o superior y vuelve a intentarlo.
  pause
  exit /b 1
)
node server.mjs 4173 --open
pause
