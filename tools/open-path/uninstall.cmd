@echo off
chcp 65001 >nul
rem Planner Desk "열기" -> 탐색기 등록 지우기
reg delete "HKCU\Software\Classes\plannerdesk-open" /f >nul 2>&1
del /q "%LOCALAPPDATA%\PlannerDesk\open-path.js" >nul 2>&1
echo 지웠어.
pause
