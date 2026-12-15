@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
if not exist "client\dist\index.html" (
  echo Compila la aplicacion primero con npm run build.
  pause
  exit /b 1
)
set "PUERTO="
for /f %%P in ('node --input-type=module -e "import { config } from './server/config.js'; console.log('PUERTO=' + config.port);" ^| findstr /b PUERTO=') do set "%%P"
if not defined PUERTO (
  echo Comprueba que Node, las dependencias y la configuracion estan disponibles.
  pause
  exit /b 1
)
set "URL=http://localhost:%PUERTO%"
node --input-type=module -e "try { const r = await fetch(process.env.URL + '/manifest.json', { signal: AbortSignal.timeout(1000) }); if (!r.ok || (await r.json()).name !== 'Control de combate SWADE') process.exitCode = 1; } catch { process.exitCode = 1; }"
if errorlevel 1 start "Servidor SWADE" cmd /k npm start
node --input-type=module -e "for (let i = 0; i !== 20; i++) { try { const r = await fetch(process.env.URL + '/manifest.json', { signal: AbortSignal.timeout(1000) }); if (r.ok && (await r.json()).name === 'Control de combate SWADE') process.exit(0); } catch {} await new Promise(resolve => setTimeout(resolve, 500)); } process.exitCode = 1;"
if errorlevel 1 (
  echo No se pudo abrir la aplicacion en %URL%. Revisa la ventana del servidor.
  pause
  exit /b 1
)
start "" "%URL%/"