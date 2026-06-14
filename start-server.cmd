@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "if (-not (Get-NetTCPConnection -LocalPort 3101 -State Listen -ErrorAction SilentlyContinue)) { Start-Process -FilePath '%~dp0.venv\Scripts\python.exe' -ArgumentList '\"%~dp0agent_server.py\"' -WorkingDirectory '%~dp0' -WindowStyle Hidden -RedirectStandardOutput '%~dp0agent.stdout.log' -RedirectStandardError '%~dp0agent.stderr.log' }"
node server.js
pause
