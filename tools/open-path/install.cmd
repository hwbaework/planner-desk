@echo off
chcp 65001 >nul
rem Planner Desk "열기" -> 탐색기. 이 PC의 내 계정에만 등록 (관리자 권한 필요 없음). 지우기는 uninstall.cmd
set "DEST=%LOCALAPPDATA%\PlannerDesk"
if not exist "%DEST%" mkdir "%DEST%"
copy /y "%~dp0open-path.js" "%DEST%\open-path.js" >nul || goto :fail
reg add "HKCU\Software\Classes\plannerdesk-open" /ve /d "URL:Planner Desk" /f >nul || goto :fail
reg add "HKCU\Software\Classes\plannerdesk-open" /v "URL Protocol" /d "" /f >nul || goto :fail
reg add "HKCU\Software\Classes\plannerdesk-open\shell\open\command" /ve /d "\"%SystemRoot%\System32\wscript.exe\" //E:jscript //B \"%DEST%\open-path.js\" \"%%1\"" /f >nul || goto :fail
echo 설치 끝. 앱에서 경로 옆 "열기"를 누르면 탐색기가 열려. (처음 한 번은 브라우저가 열지 물어봄)
pause
exit /b 0
:fail
echo 설치 실패
pause
exit /b 1
