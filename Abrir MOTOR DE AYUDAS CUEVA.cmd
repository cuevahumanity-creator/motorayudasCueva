@echo off
setlocal
cd /d "%~dp0"
for %%F in ("index.html" "app\datos.js" "app\plataforma.js" "app\plataforma.css" "app\modelo.js" "app\perte.js") do if not exist "%%~F" (
 echo Falta %%~F. Conserve junta la carpeta de la aplicacion.
 pause
 exit /b 1
)
if not exist "%~dp0trabajo\temp" mkdir "%~dp0trabajo\temp"
set "TEMP=%~dp0trabajo\temp"
set "TMP=%TEMP%"
set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" (
 echo No se encuentra Chrome o Edge. Puede abrir index.html en un navegador moderno.
 pause
 exit /b 2
)
if /I "%~1"=="--prueba" goto check
set "PROFILE=%~dp0trabajo\perfil-local"
set "FLAGS=--no-first-run --no-default-browser-check --disable-background-networking --disable-component-update --disable-sync --disable-extensions --ignore-gpu-blocklist"
start "" "%BROWSER%" %FLAGS% --user-data-dir="%PROFILE%" --start-maximized --new-window "%~dp0index.html"
exit /b %errorlevel%
:check
node "%~dp0herramientas\prueba.cjs"
exit /b %errorlevel%
