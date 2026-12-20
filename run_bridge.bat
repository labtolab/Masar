@echo off
chcp 65001 >nul
cd /d "%~dp0.."
python -m aahl_bridge.main
pause
