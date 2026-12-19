@echo off
setlocal
cd /d "%~dp0"
title BTB SHOWROOM - Start Full Stack

echo ======================================================
echo              BTB SHOWROOM - FULL STACK
echo ======================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] May chua cai Node.js. Hay cai Node.js 22 LTS hoac 26 roi thu lai.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay npm. Hay cai lai Node.js va chon them npm.
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit((a>22||(a===22&&b>=22)||a===24||a===26)?0:1)"
if errorlevel 1 (
  echo [LOI] React Router v8 can Node.js 22.22 tro len, Node 24 hoac Node 26.
  echo Node hien tai:
  node -v
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo.
  echo Da tao file .env lan dau.
  echo Hay dien DB_PASSWORD va doi JWT_SECRET; de ADMIN_EMAIL/ADMIN_PASSWORD trong neu da co Admin.
  echo Cua so Notepad se mo de ban sua file .env.
  start /wait "" notepad "%CD%\.env"
)

if not exist "node_modules\vite\bin\vite.js" (
  echo.
  echo Dang cai cac thu vien can thiet...
  call npm install
  if errorlevel 1 (
    echo [LOI] npm install khong thanh cong. Kiem tra Internet va Node.js.
    pause
    exit /b 1
  )
)

echo.
echo Dang kiem tra ket noi va cau truc CSDL btb_showroom (chi doc, khong sua du lieu)...
call npm run db:check
if errorlevel 1 (
  echo.
  echo [DUNG] CSDL chua san sang. Kiem tra MySQL dang chay va thong tin trong .env.
  echo Chuong trinh khong tu chay schema.sql va khong tu seed lai du lieu.
  pause
  exit /b 1
)

echo.
echo CSDL hop le. Dang mo Frontend va Backend...
echo Frontend: http://localhost:5173/
echo Backend:  http://localhost:3001/api/health
echo Nhan Ctrl+C de dung ca hai tien trinh.
echo.
call npm run dev:all
pause
