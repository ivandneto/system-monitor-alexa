@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
    .venv\Scripts\pip install -r requirements.txt
)

.venv\Scripts\pip show pyinstaller >nul 2>&1
if errorlevel 1 (
    echo Instalando PyInstaller...
    .venv\Scripts\pip install pyinstaller
)

.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python.exe tools\fetch_vendor.py
if errorlevel 1 exit /b 1

echo Gerando executavel SystemMonitorAlexa.exe...
.venv\Scripts\pyinstaller ^
  --noconfirm ^
  --clean ^
  --onefile ^
  --windowed ^
  --name "SystemMonitorAlexa" ^
  --add-data "frontend;frontend" ^
  --add-data "vendor;vendor" ^
  --collect-all pythonnet ^
  --collect-all clr_loader ^
  --hidden-import "clr" ^
  --hidden-import "uvicorn.logging" ^
  --hidden-import "uvicorn.loops" ^
  --hidden-import "uvicorn.loops.auto" ^
  --hidden-import "uvicorn.protocols" ^
  --hidden-import "uvicorn.protocols.http" ^
  --hidden-import "uvicorn.protocols.http.auto" ^
  --hidden-import "uvicorn.protocols.websockets" ^
  --hidden-import "uvicorn.protocols.websockets.auto" ^
  --hidden-import "uvicorn.lifespan" ^
  --hidden-import "uvicorn.lifespan.on" ^
  tray_app.py

echo.
echo Concluido! Executavel salvo em: dist\SystemMonitorAlexa.exe
pause
