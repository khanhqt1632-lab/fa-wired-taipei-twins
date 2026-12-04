@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   FA WIRED - Mo Phong He Thong Bao Chay & PCCC (Taipei Twins)
echo   Dang khoi dong may chu cuc bo tai http://localhost:8088
echo ============================================================
start "" "http://localhost:8088/?lesson=light-a-lamp"
python -m http.server 8088
pause
