@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo [1/2] Criando ambiente virtual Python...
    python -m venv .venv
    echo [2/2] Instalando dependencias...
    .venv\Scripts\pip install -r requirements.txt
)

REM Inicia o app na bandeja do sistema (sem janela preta de console)
start "" ".venv\Scripts\pythonw.exe" "tray_app.py"
