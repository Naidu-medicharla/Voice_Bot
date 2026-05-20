@echo off
setlocal

echo [Bablu] Setting up backend venv...
cd /d %~dp0\..\backend
if not exist .venv (
  python -m venv .venv
)
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist .env (
  copy .env.example .env
)

echo.
echo [Bablu] Setting up frontend...
cd /d %~dp0\..\frontend
call npm install

echo.
echo Done.
echo - Start backend:  cd backend ^&^& .venv\Scripts\activate ^&^& python run.py
echo - Start frontend: cd frontend ^&^& npm run dev
endlocal
