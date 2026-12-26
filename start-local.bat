@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python run_local.py --open
) else (
  py -3 run_local.py --open
)
if errorlevel 1 pause
