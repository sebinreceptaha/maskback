@echo off
setlocal
cd /d "%~dp0"
set "URL=http://localhost:5287"
set "PROFILE=%TEMP%\maskback-browser"

rem Close the server console and the app window left over from a previous run.
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'cmd.exe' -and $_.CommandLine -like '*title maskback-server*') -or ($_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*maskback-browser*') } | ForEach-Object { taskkill /PID $_.ProcessId /T /F 2>&1 | Out-Null }"

if not exist node_modules (
  call npm install || goto :fail
)

start "maskback-server" cmd /c "title maskback-server && npm run dev || pause"

powershell -NoProfile -Command "foreach ($i in 1..60) { try { if ((Invoke-WebRequest -UseBasicParsing '%URL%').Content -like '*<title>MaskBack<*') { exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 1" || goto :fail

rem A separate Edge profile lets the next run close only this window, not other tabs.
start "" msedge --app=%URL% --user-data-dir="%PROFILE%" --no-first-run
exit /b 0

:fail
echo MaskBack baslatilamadi.
pause
exit /b 1
