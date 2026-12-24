@echo off
echo Starting Holistic Interview Intelligence...

echo Installing Backend Dependencies...
cd /d "%~dp0backend"
python -m pip install -r requirements.txt

echo Starting Backend Server...
start "Backend Server" /D "%~dp0backend" cmd /k "title Backend Server && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

echo Starting Frontend Server...
cd /d "%~dp0frontend"
if not exist node_modules (
    echo Installing Frontend Dependencies...
    call npm install
)
start "Frontend Server" /D "%~dp0frontend" cmd /k "title Frontend Server && npm run dev"

timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo Application started!
echo Backend is running at http://localhost:8000
echo Frontend is running at http://localhost:5173
pause
