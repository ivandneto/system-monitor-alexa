@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo [1/2] Criando ambiente virtual Python...
    python -m venv .venv
    echo [2/2] Instalando dependencias...
    .venv\Scripts\pip install -r requirements.txt
)

REM Ambientes criados antes dos sensores embutidos ainda nao tem o pythonnet
.venv\Scripts\python.exe -c "import clr" >nul 2>&1
if errorlevel 1 .venv\Scripts\pip install -r requirements.txt

REM Baixa os componentes de sensores (LibreHardwareMonitor, PresentMon, PawnIO)
if not exist "vendor\PresentMon.exe" .venv\Scripts\python.exe tools\fetch_vendor.py

REM Inicia o app na bandeja do sistema (sem janela preta de console)
start "" ".venv\Scripts\pythonw.exe" "tray_app.py"
